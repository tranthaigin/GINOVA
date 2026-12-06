package com.ginova.admin;

import com.ginova.admin.AdminAutomationService.*;
import com.ginova.catalog.Category;
import com.ginova.catalog.Product;
import com.ginova.common.ApiResponse;
import com.ginova.common.AuditLog;
import com.ginova.common.PageResult;
import com.ginova.common.RateLimitFilter;
import com.ginova.order.OrderService;
import com.ginova.user.Role;
import com.ginova.voucher.Voucher;
import com.ginova.voucher.VoucherRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('OWNER', 'ADMIN')")
public class AdminController {

    private final AdminAutomationService adminService;
    private final VoucherRepository voucherRepo;

    public AdminController(AdminAutomationService adminService, VoucherRepository voucherRepo) {
        this.adminService = adminService;
        this.voucherRepo = voucherRepo;
    }

    public record CreateVoucherReq(
            @NotBlank String code,
            @NotBlank String title,
            String description,
            @NotBlank String eventTag,
            @NotBlank @Pattern(regexp = "^(PERCENT|FIXED)$") String discountType,
            @NotNull @DecimalMin("1") BigDecimal discountValue,
            BigDecimal maxDiscount,
            @NotNull @DecimalMin("0") BigDecimal minOrderAmount,
            @Min(1) int totalQuantity,
            @Min(1) int validDays
    ) {}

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
    public ResponseEntity<ApiResponse<PageResult<Product>>> listProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.listProductsPaged(q, categoryId, page, size)));
    }

    @GetMapping("/products/{id}")
    public ResponseEntity<ApiResponse<Product>> getProduct(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getProductById(id)));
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

    @GetMapping("/vouchers")
    public ResponseEntity<ApiResponse<List<Voucher>>> listVouchers() {
        return ResponseEntity.ok(ApiResponse.ok(voucherRepo.findAllByOrderByCreatedAtDesc()));
    }

    @PostMapping("/vouchers")
    public ResponseEntity<ApiResponse<Voucher>> createVoucher(@Valid @RequestBody CreateVoucherReq req) {
        Voucher v = new Voucher();
        v.setCode(req.code().trim().toUpperCase());
        v.setTitle(req.title().trim());
        v.setDescription(req.description());
        v.setEventTag(req.eventTag().trim().toUpperCase());
        v.setDiscountType(req.discountType());
        v.setDiscountValue(req.discountValue());
        v.setMaxDiscount(req.maxDiscount());
        v.setMinOrderAmount(req.minOrderAmount());
        v.setTotalQuantity(req.totalQuantity());
        v.setExpiresAt(Instant.now().plus(req.validDays(), ChronoUnit.DAYS));
        v.setActive(true);
        return ResponseEntity.ok(ApiResponse.ok("Đã tạo sự kiện voucher mới.", voucherRepo.save(v)));
    }

    @PatchMapping("/vouchers/{id}/toggle")
    public ResponseEntity<ApiResponse<Voucher>> toggleVoucher(@PathVariable Long id) {
        Voucher v = voucherRepo.findById(id).orElseThrow();
        v.setActive(!v.isActive());
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật trạng thái voucher.", voucherRepo.save(v)));
    }

    @PostMapping("/vouchers/auto-flash-event")
    public ResponseEntity<ApiResponse<Voucher>> autoFlashEvent() {
        String code = "FLASH" + UUID.randomUUID().toString().substring(0, 5).toUpperCase();
        Voucher v = new Voucher();
        v.setCode(code);
        v.setTitle("Flash Sale Giảm 15% tối đa 1.000.000₫");
        v.setDescription("Tự động phát hành cho sự kiện săn deal khung giờ vàng");
        v.setEventTag("FLASH HUNT 24H");
        v.setDiscountType("PERCENT");
        v.setDiscountValue(new BigDecimal("15"));
        v.setMaxDiscount(new BigDecimal("1000000"));
        v.setMinOrderAmount(new BigDecimal("3000000"));
        v.setTotalQuantity(100);
        v.setExpiresAt(Instant.now().plus(1, ChronoUnit.DAYS));
        v.setActive(true);
        return ResponseEntity.ok(ApiResponse.ok("Đã tự động phát hành sự kiện Flash Voucher " + code, voucherRepo.save(v)));
    }
}
