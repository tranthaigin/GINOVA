package com.ginova.catalog;

import com.ginova.common.ApiResponse;
import com.ginova.common.BusinessException;
import com.ginova.common.PageResult;
import com.ginova.user.UserRepository;
import jakarta.persistence.criteria.Predicate;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/catalog")
public class CatalogController {

    private final CategoryRepository categoryRepo;
    private final ProductRepository productRepo;
    private final ProductReviewRepository reviewRepo;
    private final UserRepository userRepo;

    public CatalogController(
            CategoryRepository categoryRepo,
            ProductRepository productRepo,
            ProductReviewRepository reviewRepo,
            UserRepository userRepo
    ) {
        this.categoryRepo = categoryRepo;
        this.productRepo = productRepo;
        this.reviewRepo = reviewRepo;
        this.userRepo = userRepo;
    }

    public record CreateReviewReq(@Min(1) @Max(5) int rating, @NotBlank @Size(min = 4, max = 1000) String comment) {}

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<Category>>> getCategories() {
        return ResponseEntity.ok(ApiResponse.ok(categoryRepo.findAll()));
    }

    @GetMapping("/brands")
    public ResponseEntity<ApiResponse<List<String>>> getBrands(@RequestParam(required = false) String category) {
        List<Product> items = (category != null && !category.isBlank())
                ? productRepo.findByActiveTrueAndCategorySlugOrderByHotDescIdDesc(category.trim(), PageRequest.of(0, 200))
                : productRepo.findByActiveTrueOrderByHotDescIdDesc();
        List<String> brands = items.stream()
                .map(Product::getBrand)
                .distinct()
                .sorted()
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(brands));
    }

    /**
     * Lightweight endpoint for /home: fetches only the exact top N items per section via SQL LIMIT
     * instead of loading the entire products table.
     */
    @GetMapping("/home-sections")
    public ResponseEntity<ApiResponse<Map<String, List<Product>>>> getHomeSections() {
        Map<String, List<Product>> sections = new LinkedHashMap<>();
        sections.put("hot", productRepo.findByActiveTrueAndHotTrueOrderByIdDesc(PageRequest.of(0, 8)));
        sections.put("dien-thoai", productRepo.findByActiveTrueAndCategorySlugOrderByHotDescIdDesc("dien-thoai", PageRequest.of(0, 8)));
        sections.put("laptop", productRepo.findByActiveTrueAndCategorySlugOrderByHotDescIdDesc("laptop", PageRequest.of(0, 8)));
        sections.put("may-tinh-bang", productRepo.findByActiveTrueAndCategorySlugOrderByHotDescIdDesc("may-tinh-bang", PageRequest.of(0, 4)));
        sections.put("dong-ho-thong-minh", productRepo.findByActiveTrueAndCategorySlugOrderByHotDescIdDesc("dong-ho-thong-minh", PageRequest.of(0, 4)));
        sections.put("am-thanh", productRepo.findByActiveTrueAndCategorySlugOrderByHotDescIdDesc("am-thanh", PageRequest.of(0, 4)));
        sections.put("man-hinh", productRepo.findByActiveTrueAndCategorySlugOrderByHotDescIdDesc("man-hinh", PageRequest.of(0, 4)));
        sections.put("phu-kien", productRepo.findByActiveTrueAndCategorySlugOrderByHotDescIdDesc("phu-kien", PageRequest.of(0, 4)));
        return ResponseEntity.ok(ApiResponse.ok(sections));
    }

    @GetMapping("/products")
    public ResponseEntity<ApiResponse<PageResult<Product>>> getProducts(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean inStock,
            @RequestParam(required = false) Boolean hot,
            @RequestParam(required = false, defaultValue = "featured") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 48);
        int safePage = Math.max(page, 0);

        Sort sortSpec = switch (sort) {
            case "price-asc" -> Sort.by(Sort.Direction.ASC, "price");
            case "price-desc" -> Sort.by(Sort.Direction.DESC, "price");
            case "newest" -> Sort.by(Sort.Direction.DESC, "id");
            default -> Sort.by(Sort.Order.desc("hot"), Sort.Order.desc("id"));
        };
        Pageable pageable = PageRequest.of(safePage, safeSize, sortSpec);

        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            preds.add(cb.isTrue(root.get("active")));

            if (category != null && !category.isBlank()) {
                preds.add(cb.equal(root.get("category").get("slug"), category.trim()));
            }
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("brand")), pattern),
                        cb.like(cb.lower(root.get("sku")), pattern)
                ));
            }
            if (brand != null && !brand.isBlank()) {
                preds.add(cb.equal(cb.lower(root.get("brand")), brand.trim().toLowerCase()));
            }
            if (minPrice != null) {
                preds.add(cb.greaterThanOrEqualTo(root.get("price"), minPrice));
            }
            if (maxPrice != null) {
                preds.add(cb.lessThanOrEqualTo(root.get("price"), maxPrice));
            }
            if (Boolean.TRUE.equals(inStock)) {
                preds.add(cb.greaterThan(root.get("stock"), 0));
            }
            if (Boolean.TRUE.equals(hot)) {
                preds.add(cb.isTrue(root.get("hot")));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };

        Page<Product> result = productRepo.findAll(spec, pageable);
        return ResponseEntity.ok(ApiResponse.ok(new PageResult<>(
                result.getContent(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages(),
                result.hasNext()
        )));
    }

    @GetMapping("/products/{slug}")
    public ResponseEntity<ApiResponse<Product>> getProduct(@PathVariable String slug) {
        Product p = productRepo.findBySlugAndActiveTrue(slug)
                .orElseThrow(() -> new BusinessException("Không tìm thấy sản phẩm.", HttpStatus.NOT_FOUND));
        return ResponseEntity.ok(ApiResponse.ok(p));
    }

    @GetMapping("/products/{slug}/reviews")
    public ResponseEntity<ApiResponse<List<ProductReview>>> getReviews(@PathVariable String slug) {
        Product p = productRepo.findBySlugAndActiveTrue(slug)
                .orElseThrow(() -> new BusinessException("Không tìm thấy sản phẩm.", HttpStatus.NOT_FOUND));
        return ResponseEntity.ok(ApiResponse.ok(reviewRepo.findByProductIdOrderByCreatedAtDesc(p.getId())));
    }

    @PostMapping("/products/{slug}/reviews")
    public ResponseEntity<ApiResponse<ProductReview>> addReview(
            @PathVariable String slug,
            @Valid @RequestBody CreateReviewReq req,
            Authentication auth
    ) {
        Product p = productRepo.findBySlugAndActiveTrue(slug)
                .orElseThrow(() -> new BusinessException("Không tìm thấy sản phẩm.", HttpStatus.NOT_FOUND));
        Long userId = (Long) auth.getPrincipal();
        var user = userRepo.findById(userId)
                .orElseThrow(() -> new BusinessException("Tài khoản không tồn tại.", HttpStatus.UNAUTHORIZED));

        ProductReview r = new ProductReview();
        r.setProductId(p.getId());
        r.setUserId(userId);
        r.setUserName(user.getFullName());
        r.setRating(req.rating());
        r.setComment(req.comment().trim());
        return ResponseEntity.ok(ApiResponse.ok("Cảm ơn bạn đã đánh giá sản phẩm!", reviewRepo.save(r)));
    }
}
