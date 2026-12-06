package com.ginova.order;

import com.ginova.common.ApiResponse;
import com.ginova.common.AuditService;
import com.ginova.common.BusinessException;
import com.ginova.common.RateLimitFilter;
import com.ginova.realtime.RealtimeHubService;
import com.ginova.user.LoyaltyService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Set;

@RestController
@RequestMapping("/api/payments")
public class PaymentSandboxController {

    public record SandboxSessionView(
            String orderCode,
            String paymentMethod,
            String paymentStatus,
            String orderStatus,
            String gatewayLabel,
            long amountVnd,
            String vietQrImageUrl,
            String bankName,
            String accountNo,
            String accountName,
            String transferNote,
            OrderService.OrderView order
    ) {}

    public record ConfirmSandboxReq(@NotBlank @Pattern(regexp = "^(SUCCESS|FAILED)$") String outcome) {}

    private final OrderRepository orderRepo;
    private final OrderService orderService;
    private final RealtimeHubService hub;
    private final AuditService auditService;
    private final LoyaltyService loyaltyService;

    public PaymentSandboxController(
            OrderRepository orderRepo,
            OrderService orderService,
            RealtimeHubService hub,
            AuditService auditService,
            LoyaltyService loyaltyService
    ) {
        this.orderRepo = orderRepo;
        this.orderService = orderService;
        this.hub = hub;
        this.auditService = auditService;
        this.loyaltyService = loyaltyService;
    }

    @GetMapping("/sandbox/{orderCode}")
    public ResponseEntity<ApiResponse<SandboxSessionView>> getSandboxSession(
            @PathVariable String orderCode,
            Authentication auth
    ) {
        Long userId = (Long) auth.getPrincipal();
        Order order = orderRepo.findByOrderCodeIgnoreCase(orderCode.trim())
                .orElseThrow(() -> new BusinessException("Không tìm thấy đơn hàng.", HttpStatus.NOT_FOUND));
        if (!order.getUserId().equals(userId) && !isStaffOrAdmin(auth)) {
            throw new BusinessException("Bạn không có quyền truy cập giao dịch này.", HttpStatus.FORBIDDEN);
        }

        long amount = order.getTotalAmount().longValue();
        String addInfo = URLEncoder.encode("GINOVA " + order.getOrderCode(), StandardCharsets.UTF_8);
        String accName = URLEncoder.encode("CONG TY CO PHAN GINOVA", StandardCharsets.UTF_8);
        String qrUrl = "https://img.vietqr.io/image/MB-0988686868-compact2.png?amount=" + amount
                + "&addInfo=" + addInfo + "&accountName=" + accName;

        String gatewayLabel = switch (order.getPaymentMethod()) {
            case "VNPAY_SANDBOX" -> "VNPay QR Sandbox Gateway";
            case "MOMO_SANDBOX" -> "Ví Điện Tử MoMo Sandbox";
            case "VIETQR", "BANK_TRANSFER" -> "Chuyển khoản nhanh VietQR 24/7";
            default -> "Thanh toán trực tuyến Sandbox";
        };

        return ResponseEntity.ok(ApiResponse.ok(new SandboxSessionView(
                order.getOrderCode(),
                order.getPaymentMethod(),
                order.getPaymentStatus(),
                order.getStatus(),
                gatewayLabel,
                amount,
                qrUrl,
                "MB Bank (Ngân hàng Quân Đội)",
                "0988 686 868",
                "CONG TY CO PHAN GINOVA",
                "GINOVA " + order.getOrderCode(),
                orderService.toView(order, true)
        )));
    }

    @PostMapping("/sandbox/{orderCode}/confirm")
    @Transactional
    public ResponseEntity<ApiResponse<OrderService.OrderView>> confirmSandbox(
            @PathVariable String orderCode,
            @Valid @RequestBody ConfirmSandboxReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        Long userId = (Long) auth.getPrincipal();
        Order order = orderRepo.findByOrderCodeIgnoreCase(orderCode.trim())
                .orElseThrow(() -> new BusinessException("Không tìm thấy đơn hàng.", HttpStatus.NOT_FOUND));
        if (!order.getUserId().equals(userId) && !isStaffOrAdmin(auth)) {
            throw new BusinessException("Bạn không có quyền xác nhận giao dịch này.", HttpStatus.FORBIDDEN);
        }
        if ("CANCELLED".equals(order.getStatus())) {
            throw new BusinessException("Đơn hàng đã hủy không thể thanh toán.");
        }

        if ("SUCCESS".equals(req.outcome())) {
            order.setPaymentStatus("PAID");
            if ("PENDING".equals(order.getStatus())) {
                order.setStatus("CONFIRMED");
            }
            Order saved = orderRepo.save(order);
            loyaltyService.awardPoints(saved.getUserId(), 30, "ONLINE_PAY", "Thưởng +30 điểm thanh toán trực tuyến đơn " + saved.getOrderCode());
            auditService.log(userId, "CUSTOMER", "SANDBOX_PAYMENT_SUCCESS", "ORDER", saved.getOrderCode(),
                    "method=" + saved.getPaymentMethod(), RateLimitFilter.extractIp(httpReq));

            hub.notifyUser(saved.getUserId(),
                    "Thanh toán thành công đơn " + saved.getOrderCode(),
                    "Đơn hàng đã được xác nhận qua " + saved.getPaymentMethod(),
                    "PAYMENT", "/orders");
            hub.notifyRoles(Set.of("STAFF", "ADMIN", "OWNER"),
                    "Đơn đã thanh toán Online: " + saved.getOrderCode(),
                    "Số tiền " + saved.getTotalAmount().longValue() + "đ (" + saved.getPaymentMethod() + ")",
                    "PAYMENT", "/staff?tab=orders");
            return ResponseEntity.ok(ApiResponse.ok("Thanh toán Sandbox thành công! Đơn hàng đã được xác nhận.",
                    orderService.toView(saved, true)));
        } else {
            order.setPaymentStatus("FAILED");
            Order saved = orderRepo.save(order);
            hub.notifyUser(saved.getUserId(),
                    "Thanh toán chưa hoàn tất: " + saved.getOrderCode(),
                    "Bạn có thể thử thanh toán lại bất kỳ lúc nào.",
                    "PAYMENT", "/payment/sandbox?code=" + saved.getOrderCode());
            return ResponseEntity.ok(ApiResponse.ok("Đã ghi nhận hủy/thất bại giao dịch Sandbox.",
                    orderService.toView(saved, true)));
        }
    }

    private boolean isStaffOrAdmin(Authentication auth) {
        return auth.getAuthorities().stream()
                .anyMatch(a -> Set.of("ROLE_OWNER", "ROLE_ADMIN", "ROLE_STAFF").contains(a.getAuthority()));
    }
}
