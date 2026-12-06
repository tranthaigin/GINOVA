package com.ginova.order;

import com.ginova.cart.Cart;
import com.ginova.cart.CartItem;
import com.ginova.cart.CartItemRepository;
import com.ginova.cart.CartRepository;
import com.ginova.catalog.Product;
import com.ginova.catalog.ProductRepository;
import com.ginova.common.AuditService;
import com.ginova.common.BusinessException;
import com.ginova.common.PiiCryptoService;
import com.ginova.realtime.RealtimeHubService;
import com.ginova.user.LoyaltyService;
import com.ginova.voucher.Voucher;
import com.ginova.voucher.VoucherService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class OrderService {

    public record CreateOrderReq(
            @NotBlank(message = "Tên người nhận không được để trống") @Size(min = 2, max = 120) String receiverName,
            @NotBlank(message = "Số điện thoại không được để trống") @Pattern(regexp = "^(0|\\+84)[0-9]{9,10}$", message = "Số điện thoại không hợp lệ") String receiverPhone,
            @NotBlank(message = "Địa chỉ giao hàng không được để trống") @Size(min = 8, max = 255) String shippingAddress,
            @NotBlank(message = "Vui lòng chọn phương thức thanh toán") @Pattern(regexp = "^(COD|BANK_TRANSFER|VNPAY_SANDBOX|MOMO_SANDBOX|VIETQR)$") String paymentMethod,
            String voucherCode
    ) {}

    public record CancelOrderReq(@NotBlank(message = "Vui lòng nhập lý do hủy đơn") @Size(min = 4, max = 300) String reason) {}
    public record UpdateAddressReq(
            @NotBlank @Size(min = 2, max = 120) String receiverName,
            @NotBlank @Pattern(regexp = "^(0|\\+84)[0-9]{9,10}$") String receiverPhone,
            @NotBlank @Size(min = 8, max = 255) String shippingAddress
    ) {}

    public record OrderItemView(Long productId, String productName, BigDecimal unitPrice, int quantity, BigDecimal lineTotal) {}

    public record OrderView(
            Long id,
            String orderCode,
            Long userId,
            String status,
            String paymentMethod,
            String paymentStatus,
            BigDecimal subtotal,
            BigDecimal discountAmount,
            BigDecimal totalAmount,
            String receiverName,
            String receiverPhone,
            String shippingAddress,
            int riskScore,
            String riskFlags,
            String cancelReason,
            String cancelledBy,
            Instant createdAt,
            List<OrderItemView> items
    ) {}

    private final OrderRepository orderRepo;
    private final CartRepository cartRepo;
    private final CartItemRepository cartItemRepo;
    private final ProductRepository productRepo;
    private final PiiCryptoService piiCrypto;
    private final AuditService auditService;
    private final VoucherService voucherService;
    private final RealtimeHubService hub;
    private final LoyaltyService loyaltyService;

    public OrderService(
            OrderRepository orderRepo,
            CartRepository cartRepo,
            CartItemRepository cartItemRepo,
            ProductRepository productRepo,
            PiiCryptoService piiCrypto,
            AuditService auditService,
            VoucherService voucherService,
            RealtimeHubService hub,
            LoyaltyService loyaltyService
    ) {
        this.orderRepo = orderRepo;
        this.cartRepo = cartRepo;
        this.cartItemRepo = cartItemRepo;
        this.productRepo = productRepo;
        this.piiCrypto = piiCrypto;
        this.auditService = auditService;
        this.voucherService = voucherService;
        this.hub = hub;
        this.loyaltyService = loyaltyService;
    }

    @Transactional
    public OrderView createOrder(Long userId, CreateOrderReq req, String ip) {
        Cart cart = cartRepo.findByUserId(userId)
                .orElseThrow(() -> new BusinessException("Giỏ hàng trống."));
        List<CartItem> selected = cartItemRepo.findByCartIdOrderByIdAsc(cart.getId())
                .stream().filter(CartItem::isSelected).toList();
        if (selected.isEmpty()) {
            throw new BusinessException("Vui lòng chọn ít nhất 1 sản phẩm để đặt hàng.");
        }

        Order order = new Order();
        order.setOrderCode(generateOrderCode());
        order.setUserId(userId);
        order.setPaymentMethod(req.paymentMethod());
        order.setPaymentStatus("COD".equals(req.paymentMethod()) ? "UNPAID" : "AWAITING_TRANSFER");
        order.setStatus("PENDING");
        order.setReceiverName(req.receiverName().trim());
        order.setReceiverPhoneEncrypted(piiCrypto.encrypt(req.receiverPhone().trim()));
        order.setReceiverPhoneMasked(piiCrypto.maskPhone(req.receiverPhone().trim()));
        order.setShippingAddressEncrypted(piiCrypto.encrypt(req.shippingAddress().trim()));

        BigDecimal subtotal = BigDecimal.ZERO;
        int maxQty = 0;

        for (CartItem ci : selected) {
            Product product = productRepo.findByIdForUpdate(ci.getProduct().getId())
                    .orElseThrow(() -> new BusinessException("Sản phẩm không tồn tại.", HttpStatus.NOT_FOUND));
            if (!product.isActive()) {
                throw new BusinessException("Sản phẩm " + product.getName() + " đã ngừng kinh doanh.");
            }
            if (product.getStock() < ci.getQuantity()) {
                throw new BusinessException("Sản phẩm " + product.getName() + " chỉ còn " + product.getStock() + " chiếc.");
            }

            product.setStock(product.getStock() - ci.getQuantity());
            productRepo.save(product);

            BigDecimal lineTotal = product.getPrice().multiply(BigDecimal.valueOf(ci.getQuantity()));
            subtotal = subtotal.add(lineTotal);
            maxQty = Math.max(maxQty, ci.getQuantity());

            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setProductId(product.getId());
            oi.setProductName(product.getName());
            oi.setUnitPrice(product.getPrice());
            oi.setQuantity(ci.getQuantity());
            oi.setLineTotal(lineTotal);
            order.getItems().add(oi);
        }

        order.setSubtotal(subtotal);
        BigDecimal discount = BigDecimal.ZERO;
        Voucher appliedVoucher = null;
        if (req.voucherCode() != null && !req.voucherCode().isBlank()) {
            appliedVoucher = voucherService.validateForCheckout(userId, req.voucherCode(), subtotal);
            discount = voucherService.calculateDiscount(appliedVoucher, subtotal);
            order.setVoucherCode(appliedVoucher.getCode());
        }
        order.setDiscountAmount(discount);
        order.setTotalAmount(subtotal.subtract(discount).max(BigDecimal.ZERO));

        evaluateRisk(order, userId, maxQty);
        Order saved = orderRepo.save(order);
        if (appliedVoucher != null) {
            voucherService.markUsed(userId, appliedVoucher, saved.getId());
        }

        cartItemRepo.deleteAll(selected);
        int earnedPts = (int) Math.max(10L, saved.getTotalAmount().longValue() / 100_000L);
        loyaltyService.awardPoints(userId, earnedPts, "ORDER", "Tích +" + earnedPts + " điểm từ đơn hàng " + saved.getOrderCode());
        auditService.log(userId, "CUSTOMER", "ORDER_CREATED", "ORDER", saved.getOrderCode(),
                "Total=" + saved.getTotalAmount() + ", risk=" + saved.getRiskScore(), ip);
        hub.notifyUser(userId,
                "Đặt hàng thành công " + saved.getOrderCode(),
                "Tổng tiền " + saved.getTotalAmount().longValue() + "đ (" + saved.getPaymentMethod() + ")",
                "ORDER", "/orders/" + saved.getOrderCode());
        hub.notifyRoles(java.util.Set.of("OWNER", "ADMIN", "STAFF"),
                "Đơn hàng mới: " + saved.getOrderCode(),
                saved.getReceiverName() + " · " + saved.getTotalAmount().longValue() + "đ",
                "ORDER", "/staff?tab=orders");
        return toView(saved, true);
    }

    public List<OrderView> getUserOrders(Long userId) {
        return orderRepo.findByUserIdOrderByCreatedAtDesc(userId)
                .stream().map(o -> toView(o, true)).toList();
    }

    public OrderView getUserOrder(Long userId, Long orderId) {
        Order order = orderRepo.findById(orderId)
                .orElseThrow(() -> new BusinessException("Không tìm thấy đơn hàng.", HttpStatus.NOT_FOUND));
        if (!order.getUserId().equals(userId)) {
            throw new BusinessException("Bạn không có quyền xem đơn hàng này.", HttpStatus.FORBIDDEN);
        }
        return toView(order, true);
    }

    public OrderView getUserOrderByCode(Long userId, String orderCode) {
        Order order = orderRepo.findByOrderCodeIgnoreCase(orderCode.trim())
                .orElseThrow(() -> new BusinessException("Không tìm thấy đơn hàng.", HttpStatus.NOT_FOUND));
        if (!order.getUserId().equals(userId)) {
            throw new BusinessException("Bạn không có quyền xem đơn hàng này.", HttpStatus.FORBIDDEN);
        }
        return toView(order, true);
    }

    @Transactional
    public OrderView cancelUserOrder(Long userId, Long orderId, CancelOrderReq req, String ip) {
        Order order = orderRepo.findById(orderId)
                .orElseThrow(() -> new BusinessException("Không tìm thấy đơn hàng.", HttpStatus.NOT_FOUND));
        if (!order.getUserId().equals(userId)) {
            throw new BusinessException("Bạn không có quyền hủy đơn hàng này.", HttpStatus.FORBIDDEN);
        }
        if (!"PENDING".equals(order.getStatus()) && !"CONFIRMED".equals(order.getStatus())) {
            throw new BusinessException("Chỉ có thể hủy đơn hàng ở trạng thái Chờ xác nhận hoặc Đã xác nhận.");
        }

        restoreStock(order);
        order.setStatus("CANCELLED");
        order.setCancelReason(req.reason().trim());
        order.setCancelledBy("CUSTOMER");
        Order saved = orderRepo.save(order);

        auditService.log(userId, "CUSTOMER", "ORDER_CANCELLED", "ORDER", saved.getOrderCode(), req.reason(), ip);
        return toView(saved, true);
    }

    @Transactional
    public OrderView updateUserAddress(Long userId, Long orderId, UpdateAddressReq req) {
        Order order = orderRepo.findById(orderId)
                .orElseThrow(() -> new BusinessException("Không tìm thấy đơn hàng.", HttpStatus.NOT_FOUND));
        if (!order.getUserId().equals(userId)) {
            throw new BusinessException("Bạn không có quyền cập nhật đơn hàng này.", HttpStatus.FORBIDDEN);
        }
        if (!"PENDING".equals(order.getStatus())) {
            throw new BusinessException("Chỉ có thể đổi địa chỉ khi đơn đang Chờ xác nhận.");
        }

        order.setReceiverName(req.receiverName().trim());
        order.setReceiverPhoneEncrypted(piiCrypto.encrypt(req.receiverPhone().trim()));
        order.setReceiverPhoneMasked(piiCrypto.maskPhone(req.receiverPhone().trim()));
        order.setShippingAddressEncrypted(piiCrypto.encrypt(req.shippingAddress().trim()));
        return toView(orderRepo.save(order), true);
    }

    public void restoreStock(Order order) {
        for (OrderItem oi : order.getItems()) {
            productRepo.findByIdForUpdate(oi.getProductId()).ifPresent(p -> {
                p.setStock(p.getStock() + oi.getQuantity());
                productRepo.save(p);
            });
        }
    }

    public OrderView toView(Order o, boolean includeFullPii) {
        List<OrderItemView> itemViews = o.getItems().stream()
                .map(i -> new OrderItemView(i.getProductId(), i.getProductName(), i.getUnitPrice(), i.getQuantity(), i.getLineTotal()))
                .toList();
        String phone = includeFullPii ? piiCrypto.decrypt(o.getReceiverPhoneEncrypted()) : o.getReceiverPhoneMasked();
        String address = includeFullPii ? piiCrypto.decrypt(o.getShippingAddressEncrypted()) : "Được mã hóa (chỉ Admin/Chủ đơn xem)";
        return new OrderView(
                o.getId(), o.getOrderCode(), o.getUserId(), o.getStatus(),
                o.getPaymentMethod(), o.getPaymentStatus(),
                o.getSubtotal(), o.getDiscountAmount(), o.getTotalAmount(),
                o.getReceiverName(), phone, address,
                o.getRiskScore(), o.getRiskFlags(), o.getCancelReason(), o.getCancelledBy(),
                o.getCreatedAt(), itemViews
        );
    }

    private void evaluateRisk(Order order, Long userId, int maxQty) {
        int score = 0;
        List<String> flags = new ArrayList<>();
        if ("COD".equals(order.getPaymentMethod()) && order.getTotalAmount().compareTo(new BigDecimal("25000000")) > 0) {
            score += 35;
            flags.add("HIGH_VALUE_COD");
        }
        long priorCancels = orderRepo.countByUserIdAndStatus(userId, "CANCELLED");
        if (priorCancels >= 2) {
            score += 40;
            flags.add("REPEAT_CANCELLATIONS");
        }
        if (maxQty >= 5) {
            score += 20;
            flags.add("BULK_QUANTITY");
        }
        order.setRiskScore(Math.min(100, score));
        order.setRiskFlags(flags.isEmpty() ? null : String.join(",", flags));
    }

    private String generateOrderCode() {
        String date = DateTimeFormatter.ofPattern("yyyyMMdd").withZone(ZoneOffset.UTC).format(Instant.now());
        String rand = UUID.randomUUID().toString().substring(0, 5).toUpperCase();
        return "GNV-" + date + "-" + rand;
    }
}
