package com.ginova.hr;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ginova.common.ApiResponse;
import com.ginova.common.AuditService;
import com.ginova.common.BusinessException;
import com.ginova.common.RateLimitFilter;
import com.ginova.order.OrderRepository;
import com.ginova.realtime.RealtimeHubService;
import com.ginova.support.SupportTicket;
import com.ginova.support.SupportTicketRepository;
import com.ginova.user.Role;
import com.ginova.user.User;
import com.ginova.user.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.util.*;

@RestController
@RequestMapping("/api")
public class HrAndConfigController {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    public record CheckInReq(String shiftName) {}
    public record CheckOutReq(String note) {}

    public record PayrollRateConfig(
            String preset,
            BigDecimal baseMonthly,
            BigDecimal hourlyBonus,
            BigDecimal ticketBonus,
            BigDecimal orderBonus,
            int taxPercent,
            int targetHours
    ) {}

    public record StaffProfileView(
            Long id,
            String fullName,
            String email,
            String phone,
            String role,
            StaffAttendance todayAttendance,
            long monthWorkedDays,
            BigDecimal monthWorkedHours,
            long resolvedTicketsCount,
            List<StaffAttendance> recentAttendance,
            List<StaffPayroll> payrolls
    ) {}

    public record AdminHrOverview(
            String monthKey,
            List<UserSummaryLite> staffMembers,
            List<StaffAttendance> recentAttendances,
            List<StaffPayroll> payrolls,
            PayrollRateConfig rateConfig
    ) {}

    public record UserSummaryLite(Long id, String fullName, String email, String role, boolean workingToday) {}

    private final StaffAttendanceRepository attendanceRepo;
    private final StaffPayrollRepository payrollRepo;
    private final SystemConfigRepository configRepo;
    private final SupportTicketRepository ticketRepo;
    private final OrderRepository orderRepo;
    private final UserRepository userRepo;
    private final RealtimeHubService hub;
    private final AuditService auditService;
    private final ObjectMapper mapper;

    public HrAndConfigController(
            StaffAttendanceRepository attendanceRepo,
            StaffPayrollRepository payrollRepo,
            SystemConfigRepository configRepo,
            SupportTicketRepository ticketRepo,
            OrderRepository orderRepo,
            UserRepository userRepo,
            RealtimeHubService hub,
            AuditService auditService,
            ObjectMapper mapper
    ) {
        this.attendanceRepo = attendanceRepo;
        this.payrollRepo = payrollRepo;
        this.configRepo = configRepo;
        this.ticketRepo = ticketRepo;
        this.orderRepo = orderRepo;
        this.userRepo = userRepo;
        this.hub = hub;
        this.auditService = auditService;
        this.mapper = mapper;
    }

    // --- STAFF PROFILE, ATTENDANCE & PAYROLL ---
    @GetMapping("/staff/profile")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<StaffProfileView>> staffProfile(Authentication auth) {
        Long staffId = (Long) auth.getPrincipal();
        User u = userRepo.findById(staffId).orElseThrow();
        LocalDate today = LocalDate.now(VN_ZONE);
        LocalDate monthStart = today.withDayOfMonth(1);

        StaffAttendance todayAtt = attendanceRepo.findByStaffIdAndWorkDate(staffId, today).orElse(null);
        List<StaffAttendance> recent = attendanceRepo.findByStaffIdOrderByWorkDateDesc(staffId).stream().limit(30).toList();
        List<StaffAttendance> monthAtts = attendanceRepo.findByStaffIdAndWorkDateBetween(staffId, monthStart, today);

        long days = monthAtts.stream().filter(a -> a.getCheckIn() != null).count();
        BigDecimal hours = monthAtts.stream().map(StaffAttendance::getWorkedHours).reduce(BigDecimal.ZERO, BigDecimal::add);

        long resolvedTickets = ticketRepo.findAll().stream()
                .filter(t -> staffId.equals(t.getAssignedStaffId())
                        && ("RESOLVED".equals(t.getStatus()) || "CLOSED".equals(t.getStatus())))
                .count();

        List<StaffPayroll> payrolls = payrollRepo.findByStaffIdOrderByMonthKeyDesc(staffId);
        return ResponseEntity.ok(ApiResponse.ok(new StaffProfileView(
                u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getRole().name(),
                todayAtt, days, hours, resolvedTickets, recent, payrolls
        )));
    }

    @PostMapping("/staff/attendance/check-in")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<StaffAttendance>> checkIn(
            @RequestBody(required = false) CheckInReq req,
            Authentication auth
    ) {
        Long staffId = (Long) auth.getPrincipal();
        User u = userRepo.findById(staffId).orElseThrow();
        LocalDate today = LocalDate.now(VN_ZONE);
        var existing = attendanceRepo.findByStaffIdAndWorkDate(staffId, today);
        if (existing.isPresent()) {
            throw new BusinessException("Hôm nay bạn đã check-in vào ca lúc " + existing.get().getCheckIn());
        }
        StaffAttendance att = new StaffAttendance();
        att.setStaffId(staffId);
        att.setStaffName(u.getFullName());
        att.setWorkDate(today);
        att.setCheckIn(Instant.now());
        att.setShiftName(req != null && req.shiftName() != null && !req.shiftName().isBlank()
                ? req.shiftName().trim().toUpperCase() : "CA HÀNH CHÍNH");
        att.setStatus("WORKING");
        StaffAttendance saved = attendanceRepo.save(att);

        hub.notifyRoles(Set.of("ADMIN", "OWNER"),
                "Chấm công vào ca: " + u.getFullName(),
                saved.getShiftName() + " ngày " + today,
                "PAYROLL", "/admin?tab=hr");
        return ResponseEntity.ok(ApiResponse.ok("Check-in ca làm việc thành công!", saved));
    }

    @PostMapping("/staff/attendance/check-out")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<StaffAttendance>> checkOut(
            @RequestBody(required = false) CheckOutReq req,
            Authentication auth
    ) {
        Long staffId = (Long) auth.getPrincipal();
        LocalDate today = LocalDate.now(VN_ZONE);
        StaffAttendance att = attendanceRepo.findByStaffIdAndWorkDate(staffId, today)
                .orElseThrow(() -> new BusinessException("Bạn chưa check-in hôm nay."));
        if (att.getCheckOut() != null) {
            throw new BusinessException("Bạn đã hoàn tất check-out hôm nay rồi.");
        }
        Instant out = Instant.now();
        att.setCheckOut(out);
        long minutes = Math.max(15, Duration.between(att.getCheckIn(), out).toMinutes());
        BigDecimal hrs = BigDecimal.valueOf(minutes).divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);
        att.setWorkedHours(hrs);
        att.setStatus("COMPLETED");
        if (req != null && req.note() != null) att.setNote(req.note().trim());
        StaffAttendance saved = attendanceRepo.save(att);

        hub.notifyRoles(Set.of("ADMIN", "OWNER"),
                "Hoàn tất ca trực: " + att.getStaffName(),
                "Tổng thời gian: " + hrs + " giờ",
                "PAYROLL", "/admin?tab=hr");
        return ResponseEntity.ok(ApiResponse.ok("Đã check-out và ghi nhận " + hrs + " giờ công.", saved));
    }

    // --- ADMIN HR, AUTO PAYROLL & AUTOMATION ---
    @GetMapping("/admin/hr/overview")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN')")
    public ResponseEntity<ApiResponse<AdminHrOverview>> hrOverview(@RequestParam(required = false) String monthKey) {
        LocalDate today = LocalDate.now(VN_ZONE);
        String targetMonth = (monthKey != null && !monthKey.isBlank()) ? monthKey : today.toString().substring(0, 7);

        List<User> staffList = userRepo.findAll().stream()
                .filter(u -> u.getRole() == Role.STAFF)
                .toList();
        Set<Long> workingIds = new HashSet<>();
        for (StaffAttendance a : attendanceRepo.findByWorkDateOrderByCheckInDesc(today)) {
            if ("WORKING".equals(a.getStatus())) workingIds.add(a.getStaffId());
        }
        List<UserSummaryLite> staffViews = staffList.stream()
                .map(u -> new UserSummaryLite(u.getId(), u.getFullName(), u.getEmail(), u.getRole().name(), workingIds.contains(u.getId())))
                .toList();

        List<StaffAttendance> recentAtt = attendanceRepo.findAllByOrderByWorkDateDescCheckInDesc().stream().limit(60).toList();
        List<StaffPayroll> payrolls = payrollRepo.findByMonthKeyOrderByNetSalaryDesc(targetMonth);
        return ResponseEntity.ok(ApiResponse.ok(new AdminHrOverview(
                targetMonth, staffViews, recentAtt, payrolls, loadPayrollConfig()
        )));
    }

    @PostMapping("/admin/hr/attendance/auto-approve-all")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> autoApproveAttendance(Authentication auth, HttpServletRequest req) {
        List<StaffAttendance> all = attendanceRepo.findAll();
        int approved = 0;
        for (StaffAttendance a : all) {
            if ("COMPLETED".equals(a.getStatus())) {
                a.setStatus("APPROVED");
                attendanceRepo.save(a);
                approved++;
            }
        }
        auditService.log((Long) auth.getPrincipal(), "ADMIN", "AUTO_APPROVE_ATTENDANCE", "ATTENDANCE", "BATCH",
                "approved=" + approved, RateLimitFilter.extractIp(req));
        return ResponseEntity.ok(ApiResponse.ok("Đã tự động duyệt " + approved + " bản ghi chấm công.", Map.of("approved", approved)));
    }

    @PutMapping("/admin/hr/payroll-config")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN')")
    public ResponseEntity<ApiResponse<PayrollRateConfig>> updatePayrollConfig(
            @RequestBody PayrollRateConfig cfg,
            Authentication auth,
            HttpServletRequest req
    ) {
        try {
            SystemConfig sc = configRepo.findById("PAYROLL_RATE_CONFIG").orElseGet(SystemConfig::new);
            sc.setConfigKey("PAYROLL_RATE_CONFIG");
            sc.setConfigJson(mapper.writeValueAsString(cfg));
            sc.setUpdatedAt(Instant.now());
            configRepo.save(sc);
            auditService.log((Long) auth.getPrincipal(), "ADMIN", "PAYROLL_CONFIG_UPDATED", "CONFIG", "PAYROLL",
                    "preset=" + cfg.preset(), RateLimitFilter.extractIp(req));
            return ResponseEntity.ok(ApiResponse.ok("Đã lưu cấu hình tỷ lệ lương & thưởng tự động.", cfg));
        } catch (Exception e) {
            throw new BusinessException("Không thể lưu cấu hình lương.");
        }
    }

    @PostMapping("/admin/hr/payrolls/auto-generate")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<List<StaffPayroll>>> autoGeneratePayroll(
            @RequestParam(required = false) String monthKey,
            Authentication auth,
            HttpServletRequest req
    ) {
        LocalDate today = LocalDate.now(VN_ZONE);
        String targetMonth = (monthKey != null && !monthKey.isBlank()) ? monthKey : today.toString().substring(0, 7);
        YearMonth ym = YearMonth.parse(targetMonth);
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        PayrollRateConfig cfg = loadPayrollConfig();
        List<User> staffList = userRepo.findAll().stream().filter(u -> u.getRole() == Role.STAFF).toList();
        List<SupportTicket> allTickets = ticketRepo.findAll();
        long shippingOrDeliveredOrders = orderRepo.findAll().stream()
                .filter(o -> !"PENDING".equals(o.getStatus()) && !"CANCELLED".equals(o.getStatus()))
                .count();
        int ordersPerStaff = staffList.isEmpty() ? 0 : (int) Math.max(1, shippingOrDeliveredOrders / staffList.size());

        List<StaffPayroll> generated = new ArrayList<>();
        for (User staff : staffList) {
            List<StaffAttendance> atts = attendanceRepo.findByStaffIdAndWorkDateBetween(staff.getId(), start, end);
            int days = (int) atts.stream().filter(a -> a.getCheckIn() != null).count();
            BigDecimal hours = atts.stream().map(StaffAttendance::getWorkedHours).reduce(BigDecimal.ZERO, BigDecimal::add);

            int resolved = (int) allTickets.stream()
                    .filter(t -> staff.getId().equals(t.getAssignedStaffId())
                            && ("RESOLVED".equals(t.getStatus()) || "CLOSED".equals(t.getStatus())))
                    .count();

            BigDecimal hourBonus = hours.multiply(cfg.hourlyBonus());
            BigDecimal ticketBonus = cfg.ticketBonus().multiply(BigDecimal.valueOf(resolved));
            BigDecimal orderBonus = cfg.orderBonus().multiply(BigDecimal.valueOf(ordersPerStaff));
            BigDecimal totalBonus = hourBonus.add(ticketBonus).add(orderBonus).setScale(0, RoundingMode.HALF_UP);

            BigDecimal gross = cfg.baseMonthly().add(totalBonus);
            BigDecimal tax = gross.multiply(BigDecimal.valueOf(cfg.taxPercent()))
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
            BigDecimal net = gross.subtract(tax).max(BigDecimal.ZERO);

            StaffPayroll pr = payrollRepo.findByStaffIdAndMonthKey(staff.getId(), targetMonth)
                    .orElseGet(StaffPayroll::new);
            pr.setStaffId(staff.getId());
            pr.setStaffName(staff.getFullName());
            pr.setMonthKey(targetMonth);
            pr.setBaseSalary(cfg.baseMonthly());
            pr.setWorkedDays(days);
            pr.setWorkedHours(hours);
            pr.setTicketsResolved(resolved);
            pr.setOrdersHandled(ordersPerStaff);
            pr.setBonusAmount(totalBonus);
            pr.setDeductionAmount(tax);
            pr.setNetSalary(net);
            pr.setStatus("CONFIRMED");
            StaffPayroll saved = payrollRepo.save(pr);
            generated.add(saved);

            hub.notifyUser(
                    staff.getId(),
                    "Bảng lương tháng " + targetMonth + " đã chốt tự động",
                    "Thực nhận: " + net.longValue() + "đ (" + days + " ngày công, " + resolved + " ticket)",
                    "PAYROLL",
                    "/staff?tab=profile"
            );
        }

        auditService.log((Long) auth.getPrincipal(), "ADMIN", "AUTO_GENERATE_PAYROLL", "PAYROLL", targetMonth,
                "count=" + generated.size(), RateLimitFilter.extractIp(req));
        return ResponseEntity.ok(ApiResponse.ok("Đã tự động tính và chốt lương cho " + generated.size() + " nhân viên.", generated));
    }

    @PostMapping("/admin/hr/payrolls/auto-pay-month")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> autoPayMonth(@RequestParam String monthKey) {
        List<StaffPayroll> list = payrollRepo.findByMonthKeyOrderByNetSalaryDesc(monthKey);
        int paid = 0;
        for (StaffPayroll pr : list) {
            if (!"PAID".equals(pr.getStatus())) {
                pr.setStatus("PAID");
                payrollRepo.save(pr);
                hub.notifyUser(pr.getStaffId(),
                        "Đã chuyển khoản lương tháng " + monthKey,
                        "Số tiền " + pr.getNetSalary().longValue() + "đ đã được thanh toán.",
                        "PAYROLL", "/staff?tab=profile");
                paid++;
            }
        }
        return ResponseEntity.ok(ApiResponse.ok("Đã chi trả lương cho " + paid + " nhân viên.", Map.of("paid", paid)));
    }

    @PostMapping("/admin/automation/auto-assign-tickets")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> autoAssignTickets(Authentication auth, HttpServletRequest req) {
        LocalDate today = LocalDate.now(VN_ZONE);
        List<Long> onlineStaffIds = attendanceRepo.findByWorkDateOrderByCheckInDesc(today).stream()
                .filter(a -> "WORKING".equals(a.getStatus()))
                .map(StaffAttendance::getStaffId)
                .toList();
        List<Long> candidateStaff = !onlineStaffIds.isEmpty()
                ? onlineStaffIds
                : userRepo.findAll().stream().filter(u -> u.getRole() == Role.STAFF).map(User::getId).toList();
        if (candidateStaff.isEmpty()) {
            throw new BusinessException("Chưa có tài khoản Staff để phân bổ ticket.");
        }

        List<SupportTicket> unassigned = ticketRepo.findAllByOrderByCreatedAtDesc().stream()
                .filter(t -> t.getAssignedStaffId() == null && ("OPEN".equals(t.getStatus()) || "IN_PROGRESS".equals(t.getStatus())))
                .toList();

        int idx = 0;
        for (SupportTicket t : unassigned) {
            Long assignee = candidateStaff.get(idx % candidateStaff.size());
            t.setAssignedStaffId(assignee);
            t.setStatus("IN_PROGRESS");
            ticketRepo.save(t);
            hub.notifyUser(assignee,
                    "Bạn được tự động giao Ticket " + t.getTicketCode(),
                    t.getSubject(),
                    "ORDER", "/staff?tab=tickets");
            idx++;
        }
        auditService.log((Long) auth.getPrincipal(), "ADMIN", "AUTO_ASSIGN_TICKETS", "TICKET", "BATCH",
                "assigned=" + idx, RateLimitFilter.extractIp(req));
        return ResponseEntity.ok(ApiResponse.ok("Đã tự động phân bổ " + idx + " ticket cho nhân viên trực ca.", Map.of("assigned", idx)));
    }

    private PayrollRateConfig loadPayrollConfig() {
        return configRepo.findById("PAYROLL_RATE_CONFIG")
                .map(sc -> {
                    try {
                        return mapper.readValue(sc.getConfigJson(), PayrollRateConfig.class);
                    } catch (Exception e) {
                        return defaultPayrollConfig();
                    }
                })
                .orElseGet(this::defaultPayrollConfig);
    }

    private PayrollRateConfig defaultPayrollConfig() {
        return new PayrollRateConfig(
                "STANDARD",
                new BigDecimal("9000000"),
                new BigDecimal("55000"),
                new BigDecimal("35000"),
                new BigDecimal("20000"),
                5,
                160
        );
    }
}
