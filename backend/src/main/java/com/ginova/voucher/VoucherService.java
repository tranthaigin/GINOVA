package com.ginova.voucher;

import com.ginova.common.BusinessException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class VoucherService {

    public record VoucherView(
            Long id,
            String code,
            String title,
            String description,
            String eventTag,
            String discountType,
            BigDecimal discountValue,
            BigDecimal maxDiscount,
            BigDecimal minOrderAmount,
            int totalQuantity,
            int claimedCount,
            int usedCount,
            Instant expiresAt,
            boolean active,
            boolean claimedByMe,
            boolean usedByMe
    ) {}

    public record VoucherPreview(String code, String title, BigDecimal discountAmount, BigDecimal finalTotal) {}

    private final VoucherRepository voucherRepo;
    private final UserVoucherRepository userVoucherRepo;

    public VoucherService(VoucherRepository voucherRepo, UserVoucherRepository userVoucherRepo) {
        this.voucherRepo = voucherRepo;
        this.userVoucherRepo = userVoucherRepo;
    }

    public List<VoucherView> listEventVouchers(Long currentUserId) {
        List<Voucher> active = voucherRepo.findByActiveTrueAndExpiresAtAfterOrderByCreatedAtDesc(Instant.now());
        Map<Long, UserVoucher> mine = new HashMap<>();
        if (currentUserId != null) {
            for (UserVoucher uv : userVoucherRepo.findByUserIdOrderByClaimedAtDesc(currentUserId)) {
                mine.put(uv.getVoucher().getId(), uv);
            }
        }
        return active.stream().map(v -> {
            UserVoucher uv = mine.get(v.getId());
            return toView(v, uv != null, uv != null && uv.getUsedAt() != null);
        }).toList();
    }

    public List<VoucherView> myWallet(Long userId) {
        return userVoucherRepo.findByUserIdOrderByClaimedAtDesc(userId).stream()
                .map(uv -> toView(uv.getVoucher(), true, uv.getUsedAt() != null))
                .toList();
    }

    @Transactional
    public VoucherView claimVoucher(Long userId, Long voucherId) {
        Voucher v = voucherRepo.findByIdForUpdate(voucherId)
                .orElseThrow(() -> new BusinessException("Voucher không tồn tại.", HttpStatus.NOT_FOUND));
        Instant now = Instant.now();
        if (!v.isActive() || v.getExpiresAt().isBefore(now)) {
            throw new BusinessException("Voucher đã hết hạn hoặc tạm ngưng.");
        }
        if (v.getClaimedCount() >= v.getTotalQuantity()) {
            throw new BusinessException("Rất tiếc, voucher này đã được săn hết!");
        }
        if (userVoucherRepo.findByUserIdAndVoucherId(userId, voucherId).isPresent()) {
            throw new BusinessException("Bạn đã lưu voucher này vào kho rồi.");
        }

        v.setClaimedCount(v.getClaimedCount() + 1);
        voucherRepo.save(v);

        UserVoucher uv = new UserVoucher();
        uv.setUserId(userId);
        uv.setVoucher(v);
        userVoucherRepo.save(uv);

        return toView(v, true, false);
    }

    public VoucherPreview previewDiscount(Long userId, String code, BigDecimal subtotal) {
        if (code == null || code.isBlank()) {
            return new VoucherPreview(null, null, BigDecimal.ZERO, subtotal);
        }
        Voucher v = validateForCheckout(userId, code.trim(), subtotal);
        BigDecimal discount = calculateDiscount(v, subtotal);
        return new VoucherPreview(v.getCode(), v.getTitle(), discount, subtotal.subtract(discount).max(BigDecimal.ZERO));
    }

    public Voucher validateForCheckout(Long userId, String code, BigDecimal subtotal) {
        Voucher v = voucherRepo.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new BusinessException("Mã voucher không tồn tại."));
        Instant now = Instant.now();
        if (!v.isActive() || v.getExpiresAt().isBefore(now)) {
            throw new BusinessException("Voucher " + v.getCode() + " đã hết hạn.");
        }
        if (subtotal.compareTo(v.getMinOrderAmount()) < 0) {
            throw new BusinessException("Đơn hàng chưa đạt mức tối thiểu để dùng mã " + v.getCode() + ".");
        }
        UserVoucher uv = userVoucherRepo.findByUserIdAndVoucherId(userId, v.getId()).orElse(null);
        if (uv != null && uv.getUsedAt() != null) {
            throw new BusinessException("Bạn đã sử dụng voucher " + v.getCode() + " rồi.");
        }
        if (uv == null && v.getClaimedCount() >= v.getTotalQuantity()) {
            throw new BusinessException("Voucher " + v.getCode() + " đã hết lượt sử dụng.");
        }
        return v;
    }

    public BigDecimal calculateDiscount(Voucher v, BigDecimal subtotal) {
        BigDecimal discount;
        if ("PERCENT".equals(v.getDiscountType())) {
            discount = subtotal.multiply(v.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.DOWN);
            if (v.getMaxDiscount() != null && v.getMaxDiscount().compareTo(BigDecimal.ZERO) > 0) {
                discount = discount.min(v.getMaxDiscount());
            }
        } else {
            discount = v.getDiscountValue();
        }
        return discount.min(subtotal);
    }

    @Transactional
    public void markUsed(Long userId, Voucher v, Long orderId) {
        UserVoucher uv = userVoucherRepo.findByUserIdAndVoucherId(userId, v.getId()).orElseGet(() -> {
            v.setClaimedCount(v.getClaimedCount() + 1);
            UserVoucher created = new UserVoucher();
            created.setUserId(userId);
            created.setVoucher(v);
            return created;
        });
        uv.setUsedAt(Instant.now());
        uv.setOrderId(orderId);
        userVoucherRepo.save(uv);

        v.setUsedCount(v.getUsedCount() + 1);
        voucherRepo.save(v);
    }

    public VoucherView toView(Voucher v, boolean claimed, boolean used) {
        return new VoucherView(
                v.getId(), v.getCode(), v.getTitle(), v.getDescription(), v.getEventTag(),
                v.getDiscountType(), v.getDiscountValue(), v.getMaxDiscount(), v.getMinOrderAmount(),
                v.getTotalQuantity(), v.getClaimedCount(), v.getUsedCount(), v.getExpiresAt(),
                v.isActive(), claimed, used
        );
    }
}
