package com.ginova.order;

import com.ginova.common.ApiResponse;
import com.ginova.common.RateLimitFilter;
import com.ginova.order.OrderService.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@PreAuthorize("hasRole('CUSTOMER')")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<OrderView>> create(
            @Valid @RequestBody CreateOrderReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(ApiResponse.ok("Đặt hàng thành công.",
                orderService.createOrder(userId, req, RateLimitFilter.extractIp(httpReq))));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<OrderView>>> myOrders(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(ApiResponse.ok(orderService.getUserOrders(userId)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderView>> detail(@PathVariable Long id, Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(ApiResponse.ok(orderService.getUserOrder(userId, id)));
    }

    @GetMapping("/code/{orderCode}")
    public ResponseEntity<ApiResponse<OrderView>> detailByCode(@PathVariable String orderCode, Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(ApiResponse.ok(orderService.getUserOrderByCode(userId, orderCode)));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<OrderView>> cancel(
            @PathVariable Long id,
            @Valid @RequestBody CancelOrderReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(ApiResponse.ok("Đã hủy đơn hàng và hoàn tồn kho.",
                orderService.cancelUserOrder(userId, id, req, RateLimitFilter.extractIp(httpReq))));
    }

    @PatchMapping("/{id}/address")
    public ResponseEntity<ApiResponse<OrderView>> updateAddress(
            @PathVariable Long id,
            @Valid @RequestBody UpdateAddressReq req,
            Authentication auth
    ) {
        Long userId = (Long) auth.getPrincipal();
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật địa chỉ giao hàng.",
                orderService.updateUserAddress(userId, id, req)));
    }
}
