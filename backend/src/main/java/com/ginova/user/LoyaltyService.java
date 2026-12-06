package com.ginova.user;

import com.ginova.common.BusinessException;
import com.ginova.realtime.RealtimeHubService;
import com.ginova.voucher.UserVoucher;
import com.ginova.voucher.UserVoucherRepository;
import com.ginova.voucher.Voucher;
import com.ginova.voucher.VoucherRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class LoyaltyService {

    public record VipTierSpec(int level, String name, long minLoyaltyScore, String perkSummary) {}

    public record VipStatus(
            int vipLevel,
            String vipName,
            int rewardPoints,
            long loyaltyScore,
            int nextVipLevel,
            long nextVipScoreRequired,
            int progressPercent,
            String currentPerks,
            List<VipTierSpec> allTiers
    ) {}

    public record RedeemResult(int remainingPoints, String voucherCode, String voucherTitle) {}

    public static final List<VipTierSpec> VIP_TIERS = List.of(
            new VipTierSpec(1, "VIP 1 · Khởi Đầu", 0, "Tích 1 điểm mỗi 100.000₫ chi tiêu & quà chào mừng"),
            new VipTierSpec(2, "VIP 2 · Đồng", 200, "Miễn phí vận chuyển đơn từ 500.000₫"),
            new VipTierSpec(3, "VIP 3 · Bạc", 500, "Ưu tiên CSKH phản hồi nhanh & quà sinh nhật"),
            new VipTierSpec(4, "VIP 4 · Vàng", 1_200, "Tặng mã giảm 200K định kỳ & tích điểm x1.2"),
            new VipTierSpec(5, "VIP 5 · Bạch Kim", 2_500, "Đổi trả 1-1 mở rộng 45 ngày & trợ giá thu cũ +500K"),
            new VipTierSpec(6, "VIP 6 · Ngọc Bích", 4_500, "Bảo hành tận nơi khu vực nội thành"),
            new VipTierSpec(7, "VIP 7 · Ruby", 7_500, "Tích điểm x1.5 & giao hỏa tốc 1H miễn phí"),
            new VipTierSpec(8, "VIP 8 · Sapphire", 11_000, "Chuyên viên hỗ trợ riêng & quà tặng lễ Tết"),
            new VipTierSpec(9, "VIP 9 · Kim Cương", 16_000, "Tích điểm x2.0 & đặc quyền đặt trước Flagship"),
            new VipTierSpec(10, "VIP 10 · Thượng Lưu", 25_000, "Giảm trực tiếp 5% mọi đơn & trợ lý công nghệ 24/7")
    );

    private final UserRepository userRepo;
    private final PointTransactionRepository pointTxRepo;
    private final VoucherRepository voucherRepo;
    private final UserVoucherRepository userVoucherRepo;
    private final RealtimeHubService hub;

    public LoyaltyService(
            UserRepository userRepo,
            PointTransactionRepository pointTxRepo,
            VoucherRepository voucherRepo,
            UserVoucherRepository userVoucherRepo,
            RealtimeHubService hub
    ) {
        this.userRepo = userRepo;
        this.pointTxRepo = pointTxRepo;
        this.voucherRepo = voucherRepo;
        this.userVoucherRepo = userVoucherRepo;
        this.hub = hub;
    }

    @Transactional
    public void awardPoints(Long userId, int basePoints, String source, String description) {
        if (basePoints <= 0) return;
        userRepo.findById(userId).ifPresent(u -> {
            u.setRewardPoints(u.getRewardPoints() + basePoints);
            userRepo.save(u);
            PointTransaction tx = new PointTransaction();
            tx.setUserId(userId);
            tx.setPointsDelta(basePoints);
            tx.setSource(source);
            tx.setDescription(description);
            pointTxRepo.save(tx);
        });
    }

    public VipStatus computeVipStatus(int rewardPoints, BigDecimal totalSpent) {
        long spendPoints = totalSpent != null ? totalSpent.longValue() / 10_000L : 0L;
        long score = Math.max(0L, spendPoints + rewardPoints);

        VipTierSpec current = VIP_TIERS.get(0);
        VipTierSpec next = VIP_TIERS.get(1);
        for (int i = 0; i < VIP_TIERS.size(); i++) {
            if (score >= VIP_TIERS.get(i).minLoyaltyScore()) {
                current = VIP_TIERS.get(i);
                next = (i + 1 < VIP_TIERS.size()) ? VIP_TIERS.get(i + 1) : VIP_TIERS.get(i);
            }
        }

        int pct = 100;
        if (next.level() > current.level()) {
            long span = Math.max(1L, next.minLoyaltyScore() - current.minLoyaltyScore());
            pct = (int) Math.min(100, Math.max(0, ((score - current.minLoyaltyScore()) * 100) / span));
        }
        return new VipStatus(
                current.level(),
                current.name(),
                rewardPoints,
                score,
                next.level(),
                next.minLoyaltyScore(),
                pct,
                current.perkSummary(),
                VIP_TIERS
        );
    }

    @Transactional
    public RedeemResult redeemPoints(Long userId, String rewardKey) {
        int cost;
        long discountAmount;
        long minOrder;
        String title;

        switch (rewardKey) {
            case "VOUCHER_100K" -> {
                cost = 300;
                discountAmount = 100_000;
                minOrder = 1_000_000;
                title = "Đổi điểm VIP · Giảm 100.000₫";
            }
            case "VOUCHER_300K" -> {
                cost = 800;
                discountAmount = 300_000;
                minOrder = 3_000_000;
                title = "Đổi điểm VIP · Giảm 300.000₫";
            }
            case "VOUCHER_1TR" -> {
                cost = 2_200;
                discountAmount = 1_000_000;
                minOrder = 10_000_000;
                title = "Đổi điểm VIP · Giảm 1.000.000₫";
            }
            default -> throw new BusinessException("Gói quà đổi điểm không hợp lệ.");
        }

        User u = userRepo.findById(userId)
                .orElseThrow(() -> new BusinessException("Tài khoản không tồn tại.", HttpStatus.NOT_FOUND));
        if (u.getRewardPoints() < cost) {
            throw new BusinessException("Bạn cần " + cost + " điểm để đổi gói này (hiện có " + u.getRewardPoints() + " điểm).");
        }

        u.setRewardPoints(u.getRewardPoints() - cost);
        userRepo.save(u);

        PointTransaction tx = new PointTransaction();
        tx.setUserId(userId);
        tx.setPointsDelta(-cost);
        tx.setSource("REDEEM");
        tx.setDescription("Đổi " + title);
        pointTxRepo.save(tx);

        String code = "VIP" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        Voucher v = new Voucher();
        v.setCode(code);
        v.setTitle(title);
        v.setDescription("Voucher đổi từ điểm thưởng VIP GINOVA");
        v.setEventTag("ĐỔI ĐIỂM VIP");
        v.setDiscountType("FIXED");
        v.setDiscountValue(BigDecimal.valueOf(discountAmount));
        v.setMaxDiscount(BigDecimal.valueOf(discountAmount));
        v.setMinOrderAmount(BigDecimal.valueOf(minOrder));
        v.setTotalQuantity(1);
        v.setClaimedCount(1);
        v.setExpiresAt(Instant.now().plus(30, ChronoUnit.DAYS));
        v.setActive(true);
        Voucher savedV = voucherRepo.save(v);

        UserVoucher uv = new UserVoucher();
        uv.setUserId(userId);
        uv.setVoucher(savedV);
        userVoucherRepo.save(uv);

        hub.notifyUser(userId, "Đổi điểm thành công: " + code, title + " đã vào ví voucher.", "VOUCHER", "/cart");
        return new RedeemResult(u.getRewardPoints(), code, title);
    }
}
