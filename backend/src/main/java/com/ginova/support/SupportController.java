package com.ginova.support;

import com.ginova.common.ApiResponse;
import com.ginova.common.AuditService;
import com.ginova.common.BusinessException;
import com.ginova.common.PiiCryptoService;
import com.ginova.common.RateLimitFilter;
import com.ginova.order.OrderRepository;
import com.ginova.order.OrderService;
import com.ginova.user.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class SupportController {

    private final SupportTicketRepository ticketRepo;
    private final OrderRepository orderRepo;
    private final OrderService orderService;
    private final UserRepository userRepo;
    private final PiiCryptoService piiCrypto;
    private final AuditService auditService;

    public SupportController(
            SupportTicketRepository ticketRepo,
            OrderRepository orderRepo,
            OrderService orderService,
            UserRepository userRepo,
            PiiCryptoService piiCrypto,
            AuditService auditService
    ) {
        this.ticketRepo = ticketRepo;
        this.orderRepo = orderRepo;
        this.orderService = orderService;
        this.userRepo = userRepo;
        this.piiCrypto = piiCrypto;
        this.auditService = auditService;
    }

    public record CreateTicketReq(Long orderId, @NotBlank @Size(min = 4, max = 180) String subject, @NotBlank @Size(min = 8, max = 2000) String message) {}
    public record UpdateTicketReq(@NotBlank @Pattern(regexp = "^(OPEN|IN_PROGRESS|RESOLVED|CLOSED)$") String status, String staffNote) {}
    public record StaffOrderStatusReq(@NotBlank @Pattern(regexp = "^(CONFIRMED|PACKING|SHIPPING|DELIVERED)$") String status) {}
    public record MaskedCustomerLookup(Long id, String fullName, String emailMasked, String phoneMasked, String role, boolean emailVerified) {}

    // --- CUSTOMER ENDPOINTS ---
    @PostMapping("/support/tickets")
    public ResponseEntity<ApiResponse<SupportTicket>> createTicket(@Valid @RequestBody CreateTicketReq req, Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        SupportTicket t = new SupportTicket();
        t.setTicketCode("TK-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        t.setUserId(userId);
        t.setOrderId(req.orderId());
        t.setSubject(req.subject().trim());
        t.setMessage(req.message().trim());
        return ResponseEntity.ok(ApiResponse.ok("Đã gửi yêu cầu hỗ trợ.", ticketRepo.save(t)));
    }

    @GetMapping("/support/tickets")
    public ResponseEntity<ApiResponse<List<SupportTicket>>> myTickets(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(ApiResponse.ok(ticketRepo.findByUserIdOrderByCreatedAtDesc(userId)));
    }

    // --- STAFF & ADMIN SUPPORT CONSOLE ---
    @GetMapping("/staff/tickets")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<List<SupportTicket>>> allTickets() {
        return ResponseEntity.ok(ApiResponse.ok(ticketRepo.findAllByOrderByCreatedAtDesc()));
    }

    @PatchMapping("/staff/tickets/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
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
        auditService.log(staffId, "STAFF", "TICKET_UPDATED", "TICKET", t.getTicketCode(),
                "status=" + req.status(), RateLimitFilter.extractIp(httpReq));
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật ticket.", ticketRepo.save(t)));
    }

    @GetMapping("/staff/orders")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<List<OrderService.OrderView>>> lookupOrders(@RequestParam(required = false) String code) {
        if (code != null && !code.isBlank()) {
            return ResponseEntity.ok(ApiResponse.ok(
                    orderRepo.findByOrderCodeIgnoreCase(code.trim())
                            .map(o -> List.of(orderService.toView(o, false)))
                            .orElse(List.of())
            ));
        }
        return ResponseEntity.ok(ApiResponse.ok(
                orderRepo.findAllByOrderByCreatedAtDesc().stream()
                        .limit(50)
                        .map(o -> orderService.toView(o, false))
                        .toList()
        ));
    }

    @PatchMapping("/staff/orders/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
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
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật trạng thái đơn.", orderService.toView(saved, false)));
    }

    @GetMapping("/staff/customers")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<List<MaskedCustomerLookup>>> lookupCustomers(@RequestParam(defaultValue = "") String q) {
        var users = q.isBlank()
                ? userRepo.findAll().stream().limit(30).toList()
                : userRepo.findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(q.trim(), q.trim());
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
}
