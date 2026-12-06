package com.ginova.catalog;

import com.ginova.common.ApiResponse;
import com.ginova.common.BusinessException;
import com.ginova.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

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
                ? productRepo.findByActiveTrueAndCategorySlugOrderByHotDescIdDesc(category.trim())
                : productRepo.findByActiveTrueOrderByHotDescIdDesc();
        List<String> brands = items.stream()
                .map(Product::getBrand)
                .distinct()
                .sorted()
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(brands));
    }

    @GetMapping("/products")
    public ResponseEntity<ApiResponse<List<Product>>> getProducts(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean inStock,
            @RequestParam(required = false) Boolean hot,
            @RequestParam(required = false, defaultValue = "featured") String sort
    ) {
        List<Product> items;
        if (q != null && !q.isBlank()) {
            String term = q.trim();
            items = productRepo.findByActiveTrueAndNameContainingIgnoreCaseOrActiveTrueAndBrandContainingIgnoreCase(term, term);
        } else if (category != null && !category.isBlank()) {
            items = productRepo.findByActiveTrueAndCategorySlugOrderByHotDescIdDesc(category.trim());
        } else {
            items = productRepo.findByActiveTrueOrderByHotDescIdDesc();
        }

        if (brand != null && !brand.isBlank()) {
            String b = brand.trim().toLowerCase();
            items = items.stream().filter(p -> p.getBrand().toLowerCase().equals(b)).toList();
        }
        if (minPrice != null) {
            items = items.stream().filter(p -> p.getPrice().compareTo(minPrice) >= 0).toList();
        }
        if (maxPrice != null) {
            items = items.stream().filter(p -> p.getPrice().compareTo(maxPrice) <= 0).toList();
        }
        if (Boolean.TRUE.equals(inStock)) {
            items = items.stream().filter(p -> p.getStock() > 0).toList();
        }
        if (Boolean.TRUE.equals(hot)) {
            items = items.stream().filter(Product::isHot).toList();
        }

        items = switch (sort) {
            case "price-asc" -> items.stream().sorted(Comparator.comparing(Product::getPrice)).toList();
            case "price-desc" -> items.stream().sorted(Comparator.comparing(Product::getPrice).reversed()).toList();
            case "newest" -> items.stream().sorted(Comparator.comparing(Product::getId).reversed()).toList();
            default -> items;
        };

        return ResponseEntity.ok(ApiResponse.ok(items));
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
