package com.ginova.catalog;

import com.ginova.common.ApiResponse;
import com.ginova.common.BusinessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping("/api/catalog")
public class CatalogController {

    private final CategoryRepository categoryRepo;
    private final ProductRepository productRepo;

    public CatalogController(CategoryRepository categoryRepo, ProductRepository productRepo) {
        this.categoryRepo = categoryRepo;
        this.productRepo = productRepo;
    }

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
}
