package com.ginova.cart;

import com.ginova.catalog.Product;
import com.ginova.catalog.ProductRepository;
import com.ginova.common.ApiResponse;
import com.ginova.common.BusinessException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/cart")
@PreAuthorize("hasRole('CUSTOMER')")
public class CartController {

    private final CartRepository cartRepo;
    private final CartItemRepository itemRepo;
    private final ProductRepository productRepo;

    public CartController(CartRepository cartRepo, CartItemRepository itemRepo, ProductRepository productRepo) {
        this.cartRepo = cartRepo;
        this.itemRepo = itemRepo;
        this.productRepo = productRepo;
    }

    public record AddCartReq(@NotNull Long productId, @Min(1) int quantity) {}
    public record UpdateQtyReq(@Min(1) int quantity, Boolean selected) {}
    public record CartItemView(Long id, Long productId, String slug, String name, String brand, String imageUrl, BigDecimal price, int stock, int quantity, boolean selected) {}
    public record CartView(List<CartItemView> items, BigDecimal totalAmount, int totalItems) {}

    @GetMapping
    public ResponseEntity<ApiResponse<CartView>> getCart(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        Cart cart = cartRepo.findByUserId(userId).orElse(null);
        if (cart == null) {
            return ResponseEntity.ok(ApiResponse.ok(new CartView(List.of(), BigDecimal.ZERO, 0)));
        }
        return ResponseEntity.ok(ApiResponse.ok(buildView(cart.getId())));
    }

    @PostMapping("/items")
    @Transactional
    public ResponseEntity<ApiResponse<CartView>> addItem(@Valid @RequestBody AddCartReq req, Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        Product product = productRepo.findById(req.productId())
                .filter(Product::isActive)
                .orElseThrow(() -> new BusinessException("Sản phẩm không tồn tại hoặc đã ngừng bán.", HttpStatus.NOT_FOUND));

        Cart cart = cartRepo.findByUserId(userId).orElseGet(() -> {
            Cart c = new Cart();
            c.setUserId(userId);
            return cartRepo.save(c);
        });

        CartItem item = itemRepo.findByCartIdAndProductId(cart.getId(), product.getId()).orElse(null);
        int nextQty = (item == null ? 0 : item.getQuantity()) + req.quantity();
        if (nextQty > product.getStock()) {
            throw new BusinessException("Số lượng vượt quá tồn kho hiện tại (" + product.getStock() + ").");
        }

        if (item == null) {
            item = new CartItem();
            item.setCart(cart);
            item.setProduct(product);
            item.setSelected(true);
        }
        item.setQuantity(nextQty);
        itemRepo.save(item);

        return ResponseEntity.ok(ApiResponse.ok("Đã thêm vào giỏ hàng.", buildView(cart.getId())));
    }

    @PatchMapping("/items/{itemId}")
    @Transactional
    public ResponseEntity<ApiResponse<CartView>> updateItem(
            @PathVariable Long itemId,
            @Valid @RequestBody UpdateQtyReq req,
            Authentication auth
    ) {
        Long userId = (Long) auth.getPrincipal();
        CartItem item = itemRepo.findById(itemId)
                .orElseThrow(() -> new BusinessException("Không tìm thấy sản phẩm trong giỏ.", HttpStatus.NOT_FOUND));
        if (!item.getCart().getUserId().equals(userId)) {
            throw new BusinessException("Bạn không có quyền sửa giỏ hàng này.", HttpStatus.FORBIDDEN);
        }
        if (req.quantity() > item.getProduct().getStock()) {
            throw new BusinessException("Số lượng vượt quá tồn kho (" + item.getProduct().getStock() + ").");
        }
        item.setQuantity(req.quantity());
        if (req.selected() != null) {
            item.setSelected(req.selected());
        }
        itemRepo.save(item);
        return ResponseEntity.ok(ApiResponse.ok(buildView(item.getCart().getId())));
    }

    @DeleteMapping("/items/{itemId}")
    @Transactional
    public ResponseEntity<ApiResponse<CartView>> removeItem(@PathVariable Long itemId, Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        CartItem item = itemRepo.findById(itemId)
                .orElseThrow(() -> new BusinessException("Không tìm thấy sản phẩm trong giỏ.", HttpStatus.NOT_FOUND));
        if (!item.getCart().getUserId().equals(userId)) {
            throw new BusinessException("Bạn không có quyền xóa mục này.", HttpStatus.FORBIDDEN);
        }
        Long cartId = item.getCart().getId();
        itemRepo.delete(item);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa khỏi giỏ hàng.", buildView(cartId)));
    }

    private CartView buildView(Long cartId) {
        List<CartItem> raw = itemRepo.findByCartIdOrderByIdAsc(cartId);
        List<CartItemView> views = raw.stream().map(ci -> new CartItemView(
                ci.getId(),
                ci.getProduct().getId(),
                ci.getProduct().getSlug(),
                ci.getProduct().getName(),
                ci.getProduct().getBrand(),
                ci.getProduct().getImageUrl(),
                ci.getProduct().getPrice(),
                ci.getProduct().getStock(),
                ci.getQuantity(),
                ci.isSelected()
        )).toList();

        BigDecimal total = views.stream()
                .filter(CartItemView::selected)
                .map(v -> v.price().multiply(BigDecimal.valueOf(v.quantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        int count = views.stream().mapToInt(CartItemView::quantity).sum();
        return new CartView(views, total, count);
    }
}
