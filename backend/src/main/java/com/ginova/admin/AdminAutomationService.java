package com.ginova.admin;

import com.ginova.catalog.Category;
import com.ginova.catalog.CategoryRepository;
import com.ginova.catalog.Product;
import com.ginova.catalog.ProductRepository;
import com.ginova.common.AuditLog;
import com.ginova.common.AuditLogRepository;
import com.ginova.common.AuditService;
import com.ginova.common.BusinessException;
import com.ginova.common.PageResult;
import com.ginova.order.Order;
import com.ginova.order.OrderItem;
import com.ginova.order.OrderRepository;
import com.ginova.order.OrderService;
import com.ginova.user.Role;
import com.ginova.user.User;
import com.ginova.user.UserRepository;
import jakarta.persistence.criteria.Predicate;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
public class AdminAutomationService {

    public record DashboardSummary(
            BigDecimal totalRevenue,
            BigDecimal estimatedProfit,
            long totalOrders,
            long pendingOrders,
            long highRiskOrders,
            long lowStockProducts,
            long totalProducts,
            long totalCustomers
    ) {}

    public record CategoryStat(Long categoryId, String name, String slug, long productCount, long totalStock, BigDecimal inventoryValue) {}

    public record RestockAdvice(
            Long productId,
            String sku,
            String name,
            String brand,
            int currentStock,
            int reorderPoint,
            int unitsSold,
            String urgency,
            int suggestedRestockQty
    ) {}

    public record PricingAdvice(
            Long productId,
            String name,
            BigDecimal currentPrice,
            BigDecimal costPrice,
            double marginPercent,
            int stock,
            BigDecimal suggestedPromoPrice,
            String reason
    ) {}

    public record AutomationResult(String action, int affectedCount, String summary) {}

    public record UpsertProductReq(
            @NotBlank String name,
            @NotBlank String sku,
            @NotBlank String brand,
            @NotNull Long categoryId,
            @NotNull @DecimalMin("0") BigDecimal price,
            @NotNull @DecimalMin("0") BigDecimal costPrice,
            @Min(0) int stock,
            @Min(0) int reorderPoint,
            String description,
            String specsJson,
            String imageUrl,
            boolean hot,
            Boolean active
    ) {}

    public record UpsertCategoryReq(@NotBlank String name, @NotBlank String slug, String description) {}

    public record AdminUserView(Long id, String fullName, String email, String role, boolean emailVerified, int failedLoginAttempts, boolean locked) {}

    private final ProductRepository productRepo;
    private final CategoryRepository categoryRepo;
    private final OrderRepository orderRepo;
    private final OrderService orderService;
    private final UserRepository userRepo;
    private final AuditLogRepository auditLogRepo;
    private final AuditService auditService;

    public AdminAutomationService(
            ProductRepository productRepo,
            CategoryRepository categoryRepo,
            OrderRepository orderRepo,
            OrderService orderService,
            UserRepository userRepo,
            AuditLogRepository auditLogRepo,
            AuditService auditService
    ) {
        this.productRepo = productRepo;
        this.categoryRepo = categoryRepo;
        this.orderRepo = orderRepo;
        this.orderService = orderService;
        this.userRepo = userRepo;
        this.auditLogRepo = auditLogRepo;
        this.auditService = auditService;
    }

    public DashboardSummary getDashboardSummary() {
        List<Order> orders = orderRepo.findAll();
        List<Product> products = productRepo.findAll();
        Map<Long, BigDecimal> costMap = new HashMap<>();
        for (Product p : products) {
            costMap.put(p.getId(), p.getCostPrice());
        }

        BigDecimal revenue = BigDecimal.ZERO;
        BigDecimal profit = BigDecimal.ZERO;
        long pending = 0;
        long highRisk = 0;

        for (Order o : orders) {
            if (!"CANCELLED".equals(o.getStatus()) && !"REFUNDED".equals(o.getStatus())) {
                revenue = revenue.add(o.getTotalAmount());
                for (OrderItem item : o.getItems()) {
                    BigDecimal cost = costMap.getOrDefault(item.getProductId(), BigDecimal.ZERO);
                    BigDecimal itemProfit = item.getUnitPrice().subtract(cost).multiply(BigDecimal.valueOf(item.getQuantity()));
                    profit = profit.add(itemProfit);
                }
            }
            if ("PENDING".equals(o.getStatus())) pending++;
            if (o.getRiskScore() >= 35) highRisk++;
        }

        long lowStock = products.stream().filter(p -> p.isActive() && p.getStock() <= p.getReorderPoint()).count();
        long customers = userRepo.findAll().stream().filter(u -> u.getRole() == Role.CUSTOMER).count();

        return new DashboardSummary(revenue, profit, orders.size(), pending, highRisk, lowStock, products.size(), customers);
    }

    public List<CategoryStat> getCategoryStats() {
        List<Category> cats = categoryRepo.findAll();
        List<Product> products = productRepo.findAll();
        List<CategoryStat> stats = new ArrayList<>();
        for (Category c : cats) {
            List<Product> catProds = products.stream()
                    .filter(p -> p.getCategory() != null && p.getCategory().getId().equals(c.getId()))
                    .toList();
            long totalStock = catProds.stream().mapToLong(Product::getStock).sum();
            BigDecimal val = catProds.stream()
                    .map(p -> p.getPrice().multiply(BigDecimal.valueOf(p.getStock())))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            stats.add(new CategoryStat(c.getId(), c.getName(), c.getSlug(), catProds.size(), totalStock, val));
        }
        return stats;
    }

    public PageResult<Product> listProductsPaged(String q, Long categoryId, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 50);
        int safePage = Math.max(page, 0);
        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (categoryId != null) {
                preds.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("brand")), pattern),
                        cb.like(cb.lower(root.get("sku")), pattern)
                ));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
        Page<Product> res = productRepo.findAll(spec, PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "id")));
        return new PageResult<>(res.getContent(), res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages(), res.hasNext());
    }

    public Product getProductById(Long id) {
        return productRepo.findById(id)
                .orElseThrow(() -> new BusinessException("Không tìm thấy sản phẩm.", HttpStatus.NOT_FOUND));
    }

    public List<RestockAdvice> getRestockAdvisor() {
        Map<Long, Integer> soldMap = new HashMap<>();
        for (Order o : orderRepo.findAll()) {
            if (!"CANCELLED".equals(o.getStatus())) {
                for (OrderItem item : o.getItems()) {
                    soldMap.merge(item.getProductId(), item.getQuantity(), Integer::sum);
                }
            }
        }

        return productRepo.findAll().stream()
                .filter(Product::isActive)
                .map(p -> {
                    int sold = soldMap.getOrDefault(p.getId(), 0);
                    int rp = p.getReorderPoint();
                    String urgency = p.getStock() == 0 || p.getStock() <= Math.max(1, rp / 2)
                            ? "CRITICAL"
                            : (p.getStock() <= rp ? "LOW" : "HEALTHY");
                    int target = Math.max(rp * 3, rp + sold);
                    int suggested = Math.max(0, target - p.getStock());
                    return new RestockAdvice(p.getId(), p.getSku(), p.getName(), p.getBrand(),
                            p.getStock(), rp, sold, urgency, "HEALTHY".equals(urgency) ? 0 : suggested);
                })
                .sorted(Comparator.comparingInt(r -> "CRITICAL".equals(r.urgency()) ? 0 : ("LOW".equals(r.urgency()) ? 1 : 2)))
                .toList();
    }

    @Transactional
    public AutomationResult autoRestockLowItems(Long adminId, String ip) {
        List<RestockAdvice> advices = getRestockAdvisor();
        int count = 0;
        int totalAdded = 0;
        for (RestockAdvice adv : advices) {
            if (!"HEALTHY".equals(adv.urgency()) && adv.suggestedRestockQty() > 0) {
                Product p = productRepo.findByIdForUpdate(adv.productId()).orElse(null);
                if (p != null) {
                    p.setStock(p.getStock() + adv.suggestedRestockQty());
                    productRepo.save(p);
                    count++;
                    totalAdded += adv.suggestedRestockQty();
                }
            }
        }
        auditService.log(adminId, "ADMIN", "AUTO_RESTOCK", "PRODUCT", "BATCH",
                "Restocked " + count + " SKUs (+" + totalAdded + " units)", ip);
        return new AutomationResult("AUTO_RESTOCK", count,
                "Đã tự động nhập thêm " + totalAdded + " sản phẩm cho " + count + " mã hàng sắp hết.");
    }

    @Transactional
    public AutomationResult autoTriageSafeOrders(Long adminId, String ip) {
        List<Order> pending = orderRepo.findByStatusOrderByCreatedAtAsc("PENDING");
        int confirmed = 0;
        for (Order o : pending) {
            if (o.getRiskScore() < 30) {
                o.setStatus("CONFIRMED");
                orderRepo.save(o);
                confirmed++;
            }
        }
        auditService.log(adminId, "ADMIN", "AUTO_TRIAGE_ORDERS", "ORDER", "BATCH",
                "Auto-confirmed " + confirmed + " low-risk orders", ip);
        return new AutomationResult("AUTO_TRIAGE", confirmed,
                "Đã tự động duyệt " + confirmed + " đơn hàng an toàn (Risk Score < 30).");
    }

    public List<PricingAdvice> getPricingOptimizer() {
        List<PricingAdvice> list = new ArrayList<>();
        for (Product p : productRepo.findAll()) {
            if (!p.isActive() || p.getPrice().compareTo(BigDecimal.ZERO) <= 0) continue;
            BigDecimal margin = p.getPrice().subtract(p.getCostPrice());
            double marginPct = margin.divide(p.getPrice(), 4, RoundingMode.HALF_UP).doubleValue() * 100.0;
            if (p.getStock() >= p.getReorderPoint() * 3 && marginPct >= 14.0) {
                BigDecimal promo = p.getPrice().multiply(new BigDecimal("0.92"))
                        .setScale(-4, RoundingMode.HALF_UP);
                BigDecimal minAllowed = p.getCostPrice().multiply(new BigDecimal("1.08"));
                if (promo.compareTo(minAllowed) >= 0) {
                    list.add(new PricingAdvice(
                            p.getId(), p.getName(), p.getPrice(), p.getCostPrice(),
                            Math.round(marginPct * 10.0) / 10.0, p.getStock(), promo,
                            "Tồn kho cao (" + p.getStock() + "), biên lợi nhuận tốt (" + Math.round(marginPct) + "%) -> Gợi ý giảm 8% kích cầu"
                    ));
                }
            }
        }
        return list;
    }

    @Transactional
    public AutomationResult applySmartClearance(Long adminId, String ip) {
        List<PricingAdvice> advices = getPricingOptimizer();
        int updated = 0;
        for (PricingAdvice adv : advices) {
            Product p = productRepo.findById(adv.productId()).orElse(null);
            if (p != null) {
                p.setPrice(adv.suggestedPromoPrice());
                p.setHot(true);
                productRepo.save(p);
                updated++;
            }
        }
        auditService.log(adminId, "ADMIN", "AUTO_SMART_PRICING", "PRODUCT", "BATCH",
                "Applied smart promo to " + updated + " items", ip);
        return new AutomationResult("SMART_PRICING", updated,
                "Đã tối ưu giá bán kích cầu cho " + updated + " sản phẩm tồn kho cao.");
    }

    @Transactional
    public Product createProduct(UpsertProductReq req, Long adminId, String ip) {
        var cat = categoryRepo.findById(req.categoryId())
                .orElseThrow(() -> new BusinessException("Danh mục không tồn tại.", HttpStatus.NOT_FOUND));
        Product p = new Product();
        applyProductFields(p, req, cat);
        p.setSlug(toSlug(req.name()) + "-" + UUID.randomUUID().toString().substring(0, 4));
        p.setActive(req.active() == null || req.active());
        Product saved = productRepo.save(p);
        auditService.log(adminId, "ADMIN", "PRODUCT_CREATED", "PRODUCT", saved.getSku(), saved.getName(), ip);
        return saved;
    }

    @Transactional
    public Product updateProduct(Long id, UpsertProductReq req, Long adminId, String ip) {
        Product p = productRepo.findById(id)
                .orElseThrow(() -> new BusinessException("Không tìm thấy sản phẩm.", HttpStatus.NOT_FOUND));
        var cat = categoryRepo.findById(req.categoryId())
                .orElseThrow(() -> new BusinessException("Danh mục không tồn tại.", HttpStatus.NOT_FOUND));
        applyProductFields(p, req, cat);
        if (req.active() != null) p.setActive(req.active());
        Product saved = productRepo.save(p);
        auditService.log(adminId, "ADMIN", "PRODUCT_UPDATED", "PRODUCT", saved.getSku(), saved.getName(), ip);
        return saved;
    }

    @Transactional
    public Product toggleProductActive(Long id, Long adminId, String ip) {
        Product p = productRepo.findById(id)
                .orElseThrow(() -> new BusinessException("Không tìm thấy sản phẩm.", HttpStatus.NOT_FOUND));
        p.setActive(!p.isActive());
        Product saved = productRepo.save(p);
        auditService.log(adminId, "ADMIN", p.isActive() ? "PRODUCT_ACTIVATED" : "PRODUCT_DEACTIVATED",
                "PRODUCT", saved.getSku(), saved.getName(), ip);
        return saved;
    }

    @Transactional
    public Category createCategory(UpsertCategoryReq req, Long adminId, String ip) {
        Category c = new Category();
        c.setName(req.name().trim());
        c.setSlug(toSlug(req.slug()));
        c.setDescription(req.description());
        Category saved = categoryRepo.save(c);
        auditService.log(adminId, "ADMIN", "CATEGORY_CREATED", "CATEGORY", saved.getSlug(), saved.getName(), ip);
        return saved;
    }

    @Transactional
    public Category updateCategory(Long id, UpsertCategoryReq req, Long adminId, String ip) {
        Category c = categoryRepo.findById(id)
                .orElseThrow(() -> new BusinessException("Danh mục không tồn tại.", HttpStatus.NOT_FOUND));
        c.setName(req.name().trim());
        c.setSlug(toSlug(req.slug()));
        c.setDescription(req.description());
        Category saved = categoryRepo.save(c);
        auditService.log(adminId, "ADMIN", "CATEGORY_UPDATED", "CATEGORY", saved.getSlug(), saved.getName(), ip);
        return saved;
    }

    public List<OrderService.OrderView> getAllOrdersFullPii() {
        return orderRepo.findAllByOrderByCreatedAtDesc().stream()
                .map(o -> orderService.toView(o, true))
                .toList();
    }

    @Transactional
    public OrderService.OrderView updateOrderStatus(Long orderId, String status, String reason, Long adminId, String ip) {
        Order o = orderRepo.findById(orderId)
                .orElseThrow(() -> new BusinessException("Không tìm thấy đơn hàng.", HttpStatus.NOT_FOUND));
        if (("CANCELLED".equals(status) || "REFUNDED".equals(status))
                && !"CANCELLED".equals(o.getStatus()) && !"REFUNDED".equals(o.getStatus())) {
            orderService.restoreStock(o);
            o.setCancelReason(reason != null ? reason.trim() : "Admin cập nhật");
            o.setCancelledBy("ADMIN");
        }
        o.setStatus(status);
        if ("DELIVERED".equals(status)) o.setPaymentStatus("PAID");
        if ("REFUNDED".equals(status)) o.setPaymentStatus("REFUNDED");
        Order saved = orderRepo.save(o);
        auditService.log(adminId, "ADMIN", "ADMIN_ORDER_STATUS", "ORDER", saved.getOrderCode(), status, ip);
        return orderService.toView(saved, true);
    }

    public List<AdminUserView> listUsers() {
        return userRepo.findAll().stream()
                .map(u -> new AdminUserView(
                        u.getId(), u.getFullName(), u.getEmail(), u.getRole().name(),
                        u.isEmailVerified(), u.getFailedLoginAttempts(),
                        u.getLockedUntil() != null && u.getLockedUntil().isAfter(java.time.Instant.now())
                )).toList();
    }

    @Transactional
    public AdminUserView updateUserRoleOrUnlock(Long targetUserId, Role newRole, boolean unlock, Long actorId, String ip) {
        User actor = userRepo.findById(actorId)
                .orElseThrow(() -> new BusinessException("Tài khoản thao tác không tồn tại.", HttpStatus.UNAUTHORIZED));
        User u = userRepo.findById(targetUserId)
                .orElseThrow(() -> new BusinessException("User không tồn tại.", HttpStatus.NOT_FOUND));

        if (newRole != null && newRole != u.getRole()) {
            if (actor.getRole() != Role.OWNER) {
                if (u.getRole() == Role.OWNER || u.getRole() == Role.ADMIN || newRole == Role.OWNER || newRole == Role.ADMIN) {
                    throw new BusinessException("Chỉ tài khoản OWNER mới có quyền cấp hoặc thay đổi vai trò ADMIN/OWNER.", HttpStatus.FORBIDDEN);
                }
            } else if (u.getId().equals(actor.getId()) && newRole != Role.OWNER) {
                throw new BusinessException("Không thể tự hạ quyền tài khoản OWNER đang đăng nhập.");
            }
            u.setRole(newRole);
        }
        if (unlock) {
            u.setFailedLoginAttempts(0);
            u.setLockedUntil(null);
        }
        User saved = userRepo.save(u);
        auditService.log(actorId, actor.getRole().name(), "USER_UPDATED", "USER", String.valueOf(saved.getId()),
                "role=" + saved.getRole() + ", unlock=" + unlock, ip);
        return new AdminUserView(saved.getId(), saved.getFullName(), saved.getEmail(), saved.getRole().name(),
                saved.isEmailVerified(), saved.getFailedLoginAttempts(), false);
    }

    public List<AuditLog> recentAuditLogs() {
        return auditLogRepo.findTop50ByOrderByCreatedAtDesc();
    }

    private void applyProductFields(Product p, UpsertProductReq req, Category cat) {
        p.setName(req.name().trim());
        p.setSku(req.sku().trim().toUpperCase());
        p.setBrand(req.brand().trim());
        p.setCategory(cat);
        p.setPrice(req.price());
        p.setCostPrice(req.costPrice());
        p.setStock(req.stock());
        p.setReorderPoint(req.reorderPoint());
        p.setDescription(req.description());
        p.setSpecsJson(req.specsJson());
        p.setImageUrl(req.imageUrl());
        p.setHot(req.hot());
    }

    private String toSlug(String input) {
        return input.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
    }
}
