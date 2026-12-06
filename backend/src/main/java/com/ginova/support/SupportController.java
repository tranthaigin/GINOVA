package com.ginova.support;

import com.ginova.catalog.Product;
import com.ginova.catalog.ProductRepository;
import com.ginova.common.ApiResponse;
import com.ginova.common.AuditService;
import com.ginova.common.BusinessException;
import com.ginova.common.PageResult;
import com.ginova.common.PiiCryptoService;
import com.ginova.common.RateLimitFilter;
import com.ginova.order.Order;
import com.ginova.order.OrderRepository;
import com.ginova.order.OrderService;
import com.ginova.realtime.RealtimeHubService;
import com.ginova.user.Role;
import com.ginova.user.UserRepository;
import com.ginova.voucher.Voucher;
import com.ginova.voucher.VoucherRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class SupportController {

    private final SupportTicketRepository ticketRepo;
    private final OrderRepository orderRepo;
    private final OrderService orderService;
    private final UserRepository userRepo;
    private final ProductRepository productRepo;
    private final VoucherRepository voucherRepo;
    private final PiiCryptoService piiCrypto;
    private final AuditService auditService;
    private final RealtimeHubService hub;

    public SupportController(
            SupportTicketRepository ticketRepo,
            OrderRepository orderRepo,
            OrderService orderService,
            UserRepository userRepo,
            ProductRepository productRepo,
            VoucherRepository voucherRepo,
            PiiCryptoService piiCrypto,
            AuditService auditService,
            RealtimeHubService hub
    ) {
        this.ticketRepo = ticketRepo;
        this.orderRepo = orderRepo;
        this.orderService = orderService;
        this.userRepo = userRepo;
        this.productRepo = productRepo;
        this.voucherRepo = voucherRepo;
        this.piiCrypto = piiCrypto;
        this.auditService = auditService;
        this.hub = hub;
    }

    public record CreateTicketReq(Long orderId, @NotBlank @Size(min = 4, max = 180) String subject, @NotBlank @Size(min = 8, max = 2000) String message) {}
    public record UpdateTicketReq(@NotBlank @Pattern(regexp = "^(OPEN|IN_PROGRESS|RESOLVED|CLOSED)$") String status, String staffNote) {}
    public record StaffOrderStatusReq(@NotBlank @Pattern(regexp = "^(CONFIRMED|PACKING|SHIPPING|DELIVERED)$") String status) {}
    public record StaffCancelOrderReq(@NotBlank @Size(min = 4, max = 300) String reason) {}
    public record MaskedCustomerLookup(Long id, String fullName, String emailMasked, String phoneMasked, String role, boolean emailVerified) {}
    public record StaffSummary(long openTickets, long inProgressTickets, long pendingOrders, long shippingOrders) {}

    // --- CUSTOMER ENDPOINTS ---
    @PostMapping("/support/tickets")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<SupportTicket>> createTicket(@Valid @RequestBody CreateTicketReq req, Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        SupportTicket t = new SupportTicket();
        t.setTicketCode("TK-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        t.setUserId(userId);
        t.setOrderId(req.orderId());
        t.setSubject(req.subject().trim());
        t.setMessage(req.message().trim());
        SupportTicket saved = ticketRepo.save(t);
        hub.notifyRoles(java.util.Set.of("STAFF", "ADMIN", "OWNER"),
                "Yêu cầu CSKH mới " + saved.getTicketCode(),
                saved.getSubject(),
                "ORDER", "/staff?tab=tickets");
        return ResponseEntity.ok(ApiResponse.ok("Đã gửi yêu cầu hỗ trợ.", saved));
    }

    @GetMapping("/support/tickets")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<List<SupportTicket>>> myTickets(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(ApiResponse.ok(ticketRepo.findByUserIdOrderByCreatedAtDesc(userId)));
    }

    // --- STAFF & ADMIN SUPPORT CONSOLE ---
    @GetMapping("/staff/summary")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<StaffSummary>> summary() {
        var allTickets = ticketRepo.findAll();
        var allOrders = orderRepo.findAll();
        long open = allTickets.stream().filter(t -> "OPEN".equals(t.getStatus())).count();
        long inProg = allTickets.stream().filter(t -> "IN_PROGRESS".equals(t.getStatus())).count();
        long pending = allOrders.stream().filter(o -> "PENDING".equals(o.getStatus())).count();
        long shipping = allOrders.stream().filter(o -> "SHIPPING".equals(o.getStatus())).count();
        return ResponseEntity.ok(ApiResponse.ok(new StaffSummary(open, inProg, pending, shipping)));
    }

    @GetMapping("/staff/tickets")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<List<SupportTicket>>> allTickets(@RequestParam(required = false) String status) {
        List<SupportTicket> list = ticketRepo.findAllByOrderByCreatedAtDesc();
        if (status != null && !status.isBlank()) {
            list = list.stream().filter(t -> status.equalsIgnoreCase(t.getStatus())).toList();
        }
        return ResponseEntity.ok(ApiResponse.ok(list));
    }

    @PatchMapping("/staff/tickets/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<SupportTicket>> updateTicket(
            @PathVariable Long id,
            @Valid @RequestBody UpdateTicketReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        Long staffId = (Long) auth.getPrincipal();
        SupportTicket t = ticketRepo.findById(id)
                .orElseThrow(() -> new BusinessException("Không tìm thấy ticket.", HttpStatus.NOT_FOUND));
        t.setStatus(req.status());
        t.setAssignedStaffId(staffId);
        if (req.staffNote() != null) t.setStaffNote(req.staffNote().trim());
        SupportTicket saved = ticketRepo.save(t);
        auditService.log(staffId, "STAFF", "TICKET_UPDATED", "TICKET", saved.getTicketCode(),
                "status=" + req.status(), RateLimitFilter.extractIp(httpReq));
        hub.notifyUser(saved.getUserId(),
                "CSKH đã cập nhật yêu cầu " + saved.getTicketCode(),
                "Trạng thái: " + saved.getStatus() + (saved.getStaffNote() != null ? " · " + saved.getStaffNote() : ""),
                "ORDER", "/orders");
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật ticket.", saved));
    }

    @GetMapping("/staff/orders")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<List<OrderService.OrderView>>> lookupOrders(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String status
    ) {
        if (code != null && !code.isBlank()) {
            return ResponseEntity.ok(ApiResponse.ok(
                    orderRepo.findByOrderCodeIgnoreCase(code.trim())
                            .map(o -> List.of(orderService.toView(o, false)))
                            .orElse(List.of())
            ));
        }
        List<Order> list = orderRepo.findAllByOrderByCreatedAtDesc();
        if (status != null && !status.isBlank()) {
            list = list.stream().filter(o -> status.equalsIgnoreCase(o.getStatus())).toList();
        }
        return ResponseEntity.ok(ApiResponse.ok(
                list.stream().limit(60).map(o -> orderService.toView(o, false)).toList()
        ));
    }

    @PatchMapping("/staff/orders/{id}/status")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<OrderService.OrderView>> staffAdvanceOrder(
            @PathVariable Long id,
            @Valid @RequestBody StaffOrderStatusReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        Long staffId = (Long) auth.getPrincipal();
        var order = orderRepo.findById(id)
                .orElseThrow(() -> new BusinessException("Không tìm thấy đơn hàng.", HttpStatus.NOT_FOUND));
        if ("CANCELLED".equals(order.getStatus()) || "REFUNDED".equals(order.getStatus())) {
            throw new BusinessException("Đơn đã hủy/hoàn tiền không thể cập nhật tiến trình.");
        }
        order.setStatus(req.status());
        if ("DELIVERED".equals(req.status())) {
            order.setPaymentStatus("PAID");
        }
        var saved = orderRepo.save(order);
        auditService.log(staffId, "STAFF", "ORDER_STATUS_UPDATED", "ORDER", saved.getOrderCode(),
                "status=" + req.status(), RateLimitFilter.extractIp(httpReq));
        hub.notifyUser(saved.getUserId(),
                "Đơn " + saved.getOrderCode() + " chuyển trạng thái: " + saved.getStatus(),
                "Bộ phận vận hành vừa cập nhật tiến trình giao hàng.",
                "ORDER", "/orders/" + saved.getOrderCode());
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật trạng thái đơn.", orderService.toView(saved, false)));
    }

    @PostMapping("/staff/orders/{id}/cancel")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    @Transactional
    public ResponseEntity<ApiResponse<OrderService.OrderView>> staffAssistCancel(
            @PathVariable Long id,
            @Valid @RequestBody StaffCancelOrderReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        Long staffId = (Long) auth.getPrincipal();
        Order order = orderRepo.findById(id)
                .orElseThrow(() -> new BusinessException("Không tìm thấy đơn hàng.", HttpStatus.NOT_FOUND));
        if (!"PENDING".equals(order.getStatus()) && !"CONFIRMED".equals(order.getStatus())) {
            throw new BusinessException("Staff chỉ hỗ trợ hủy đơn khi đang Chờ xác nhận hoặc Đã xác nhận.");
        }
        orderService.restoreStock(order);
        order.setStatus("CANCELLED");
        order.setCancelReason(req.reason().trim());
        order.setCancelledBy("STAFF");
        Order saved = orderRepo.save(order);
        auditService.log(staffId, "STAFF", "STAFF_CANCELLED_ORDER", "ORDER", saved.getOrderCode(),
                req.reason(), RateLimitFilter.extractIp(httpReq));
        return ResponseEntity.ok(ApiResponse.ok("Đã hỗ trợ hủy đơn và hoàn tồn kho.", orderService.toView(saved, false)));
    }

    @GetMapping("/staff/products")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<PageResult<Product>>> lookupProducts(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 40);
        var pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by(Sort.Direction.DESC, "hot", "id"));
        Page<Product> res = q.isBlank()
                ? productRepo.findAll(pageable)
                : productRepo.findByActiveTrueAndNameContainingIgnoreCaseOrActiveTrueAndBrandContainingIgnoreCase(q.trim(), q.trim(), pageable);
        return ResponseEntity.ok(ApiResponse.ok(new PageResult<>(
                res.getContent(), res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages(), res.hasNext())));
    }

    @GetMapping("/staff/customers")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<List<MaskedCustomerLookup>>> lookupCustomers(@RequestParam(defaultValue = "") String q) {
        var users = (q.isBlank()
                ? userRepo.findAll()
                : userRepo.findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(q.trim(), q.trim()))
                .stream()
                .filter(u -> u.getRole() == Role.CUSTOMER)
                .limit(40)
                .toList();
        List<MaskedCustomerLookup> masked = users.stream().map(u -> new MaskedCustomerLookup(
                u.getId(),
                u.getFullName(),
                piiCrypto.maskEmail(u.getEmail()),
                u.getPhone() != null ? piiCrypto.maskPhone(u.getPhone()) : null,
                u.getRole().name(),
                u.isEmailVerified()
        )).toList();
        return ResponseEntity.ok(ApiResponse.ok(masked));
    }

    @GetMapping("/staff/vouchers")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<List<Voucher>>> lookupVouchers() {
        return ResponseEntity.ok(ApiResponse.ok(
                voucherRepo.findByActiveTrueAndExpiresAtAfterOrderByCreatedAtDesc(Instant.now())));
    }
}
