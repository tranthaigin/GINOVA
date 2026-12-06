package com.ginova.admin;

import com.ginova.admin.AdminAutomationService.*;
import com.ginova.catalog.Category;
import com.ginova.catalog.Product;
import com.ginova.common.ApiResponse;
import com.ginova.common.AuditLog;
import com.ginova.common.RateLimitFilter;
import com.ginova.order.OrderService;
import com.ginova.user.Role;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminAutomationService adminService;

    public AdminController(AdminAutomationService adminService) {
        this.adminService = adminService;
    }

    public record AdminOrderStatusReq(
            @NotBlank @Pattern(regexp = "^(PENDING|CONFIRMED|PACKING|SHIPPING|DELIVERED|CANCELLED|REFUNDED)$") String status,
            String reason
    ) {}

    public record UpdateUserReq(Role role, boolean unlock) {}

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<DashboardSummary>> dashboard() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getDashboardSummary()));
    }

    @GetMapping("/analytics/categories")
    public ResponseEntity<ApiResponse<List<CategoryStat>>> categoryStats() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getCategoryStats()));
    }

    @GetMapping("/automation/restock-advisor")
    public ResponseEntity<ApiResponse<List<RestockAdvice>>> restockAdvisor() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getRestockAdvisor()));
    }

    @PostMapping("/automation/auto-restock")
    public ResponseEntity<ApiResponse<AutomationResult>> autoRestock(Authentication auth, HttpServletRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.autoRestockLowItems((Long) auth.getPrincipal(), RateLimitFilter.extractIp(req))));
    }

    @PostMapping("/automation/auto-triage-orders")
    public ResponseEntity<ApiResponse<AutomationResult>> autoTriage(Authentication auth, HttpServletRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.autoTriageSafeOrders((Long) auth.getPrincipal(), RateLimitFilter.extractIp(req))));
    }

    @GetMapping("/automation/pricing-optimizer")
    public ResponseEntity<ApiResponse<List<PricingAdvice>>> pricingOptimizer() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getPricingOptimizer()));
    }

    @PostMapping("/automation/apply-smart-clearance")
    public ResponseEntity<ApiResponse<AutomationResult>> applyClearance(Authentication auth, HttpServletRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.applySmartClearance((Long) auth.getPrincipal(), RateLimitFilter.extractIp(req))));
    }

    @GetMapping("/products")
    public ResponseEntity<ApiResponse<List<Product>>> listProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoryId
    ) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.listAllProducts(q, categoryId)));
    }

    @PostMapping("/products")
    public ResponseEntity<ApiResponse<Product>> createProduct(
            @Valid @RequestBody UpsertProductReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã thêm sản phẩm.",
                adminService.createProduct(req, (Long) auth.getPrincipal(), RateLimitFilter.extractIp(httpReq))));
    }

    @PutMapping("/products/{id}")
    public ResponseEntity<ApiResponse<Product>> updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody UpsertProductReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật sản phẩm.",
                adminService.updateProduct(id, req, (Long) auth.getPrincipal(), RateLimitFilter.extractIp(httpReq))));
    }

    @PatchMapping("/products/{id}/toggle")
    public ResponseEntity<ApiResponse<Product>> toggleProduct(
            @PathVariable Long id,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật trạng thái hiển thị.",
                adminService.toggleProductActive(id, (Long) auth.getPrincipal(), RateLimitFilter.extractIp(httpReq))));
    }

    @PostMapping("/categories")
    public ResponseEntity<ApiResponse<Category>> createCategory(
            @Valid @RequestBody UpsertCategoryReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã thêm danh mục.",
                adminService.createCategory(req, (Long) auth.getPrincipal(), RateLimitFilter.extractIp(httpReq))));
    }

    @PutMapping("/categories/{id}")
    public ResponseEntity<ApiResponse<Category>> updateCategory(
            @PathVariable Long id,
            @Valid @RequestBody UpsertCategoryReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật danh mục.",
                adminService.updateCategory(id, req, (Long) auth.getPrincipal(), RateLimitFilter.extractIp(httpReq))));
    }

    @GetMapping("/orders")
    public ResponseEntity<ApiResponse<List<OrderService.OrderView>>> allOrders() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getAllOrdersFullPii()));
    }

    @PatchMapping("/orders/{id}/status")
    public ResponseEntity<ApiResponse<OrderService.OrderView>> updateOrderStatus(
            @PathVariable Long id,
            @Valid @RequestBody AdminOrderStatusReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật đơn hàng.",
                adminService.updateOrderStatus(id, req.status(), req.reason(),
                        (Long) auth.getPrincipal(), RateLimitFilter.extractIp(httpReq))));
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<AdminUserView>>> listUsers() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.listUsers()));
    }

    @PatchMapping("/users/{id}")
    public ResponseEntity<ApiResponse<AdminUserView>> updateUser(
            @PathVariable Long id,
            @RequestBody UpdateUserReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật tài khoản.",
                adminService.updateUserRoleOrUnlock(id, req.role(), req.unlock(),
                        (Long) auth.getPrincipal(), RateLimitFilter.extractIp(httpReq))));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<ApiResponse<List<AuditLog>>> auditLogs() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.recentAuditLogs()));
    }
}
