package com.ginova.voucher;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ginova.common.ApiResponse;
import com.ginova.common.AuditService;
import com.ginova.common.BusinessException;
import com.ginova.common.RateLimitFilter;
import com.ginova.hr.SystemConfig;
import com.ginova.hr.SystemConfigRepository;
import com.ginova.realtime.RealtimeHubService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api")
public class VoucherGameController {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final SecureRandom RNG = new SecureRandom();

    public record WheelSlot(String id, String label, String voucherCode, int weight, String color) {}
    public record GameWheelConfig(int dailyFreeSpins, String preset, List<WheelSlot> slots) {}
    public record GameStatusView(GameWheelConfig config, int remainingSpins, int usedToday, List<GameSpinLog> history) {}
    public record SpinOutcome(int slotIndex, WheelSlot slot, boolean wonVoucher, String awardedCode, int remainingSpins, String message) {}

    private final SystemConfigRepository configRepo;
    private final GameSpinLogRepository spinRepo;
    private final VoucherRepository voucherRepo;
    private final UserVoucherRepository userVoucherRepo;
    private final RealtimeHubService hub;
    private final AuditService auditService;
    private final ObjectMapper mapper;

    public VoucherGameController(
            SystemConfigRepository configRepo,
            GameSpinLogRepository spinRepo,
            VoucherRepository voucherRepo,
            UserVoucherRepository userVoucherRepo,
            RealtimeHubService hub,
            AuditService auditService,
            ObjectMapper mapper
    ) {
        this.configRepo = configRepo;
        this.spinRepo = spinRepo;
        this.voucherRepo = voucherRepo;
        this.userVoucherRepo = userVoucherRepo;
        this.hub = hub;
        this.auditService = auditService;
        this.mapper = mapper;
    }

    @GetMapping("/vouchers/game/config")
    public ResponseEntity<ApiResponse<GameStatusView>> status(Authentication auth) {
        GameWheelConfig cfg = loadConfig();
        if (auth != null && auth.getPrincipal() instanceof Long userId) {
            LocalDate today = LocalDate.now(VN_ZONE);
            int used = (int) spinRepo.countByUserIdAndSpinDate(userId, today);
            int remaining = Math.max(0, cfg.dailyFreeSpins() - used);
            return ResponseEntity.ok(ApiResponse.ok(new GameStatusView(
                    cfg, remaining, used, spinRepo.findTop10ByUserIdOrderByCreatedAtDesc(userId))));
        }
        return ResponseEntity.ok(ApiResponse.ok(new GameStatusView(cfg, cfg.dailyFreeSpins(), 0, List.of())));
    }

    @PostMapping("/vouchers/game/spin")
    @PreAuthorize("hasRole('CUSTOMER')")
    @Transactional
    public ResponseEntity<ApiResponse<SpinOutcome>> spin(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        GameWheelConfig cfg = loadConfig();
        LocalDate today = LocalDate.now(VN_ZONE);
        int used = (int) spinRepo.countByUserIdAndSpinDate(userId, today);
        if (used >= cfg.dailyFreeSpins()) {
            throw new BusinessException("Bạn đã dùng hết " + cfg.dailyFreeSpins() + " lượt quay miễn phí hôm nay. Quay lại ngày mai nhé!");
        }

        List<WheelSlot> slots = cfg.slots();
        int totalWeight = slots.stream().mapToInt(s -> Math.max(0, s.weight())).sum();
        if (totalWeight <= 0) {
            throw new BusinessException("Sự kiện vòng quay đang bảo trì cấu hình tỷ lệ.");
        }

        int roll = RNG.nextInt(totalWeight);
        int acc = 0;
        int chosenIdx = 0;
        for (int i = 0; i < slots.size(); i++) {
            acc += Math.max(0, slots.get(i).weight());
            if (roll < acc) {
                chosenIdx = i;
                break;
            }
        }
        WheelSlot chosen = slots.get(chosenIdx);

        String awardedCode = null;
        boolean wonVoucher = false;
        String msg = "Chúc bạn may mắn lần sau nhé!";

        if (chosen.voucherCode() != null && !chosen.voucherCode().isBlank()) {
            Voucher target = voucherRepo.findByCodeIgnoreCase(chosen.voucherCode()).orElse(null);
            if (target != null && target.isActive() && target.getExpiresAt().isAfter(Instant.now())) {
                boolean alreadyHas = userVoucherRepo.findByUserIdAndVoucherId(userId, target.getId()).isPresent();
                if (!alreadyHas && target.getClaimedCount() < target.getTotalQuantity()) {
                    target.setClaimedCount(target.getClaimedCount() + 1);
                    voucherRepo.save(target);
                    UserVoucher uv = new UserVoucher();
                    uv.setUserId(userId);
                    uv.setVoucher(target);
                    userVoucherRepo.save(uv);
                    awardedCode = target.getCode();
                    wonVoucher = true;
                    msg = "Chúc mừng! Bạn trúng " + chosen.label() + " (Mã: " + awardedCode + ") đã tự động thêm vào ví!";
                } else {
                    // Already owns that event code -> mint a personal bonus spin voucher so win never feels wasted
                    Voucher personal = new Voucher();
                    String code = "SPIN" + UUID.randomUUID().toString().substring(0, 5).toUpperCase();
                    personal.setCode(code);
                    personal.setTitle("Quà Vòng Quay Giảm 100.000₫");
                    personal.setDescription("Mã thưởng trực tiếp từ Vòng Quay Săn Voucher GINOVA");
                    personal.setEventTag("VÒNG QUAY MAY MẮN");
                    personal.setDiscountType("FIXED");
                    personal.setDiscountValue(new BigDecimal("100000"));
                    personal.setMaxDiscount(new BigDecimal("100000"));
                    personal.setMinOrderAmount(new BigDecimal("1000000"));
                    personal.setTotalQuantity(1);
                    personal.setClaimedCount(1);
                    personal.setExpiresAt(Instant.now().plus(7, ChronoUnit.DAYS));
                    personal.setActive(true);
                    Voucher savedVoucher = voucherRepo.save(personal);

                    UserVoucher uv = new UserVoucher();
                    uv.setUserId(userId);
                    uv.setVoucher(savedVoucher);
                    userVoucherRepo.save(uv);
                    awardedCode = code;
                    wonVoucher = true;
                    msg = "Bạn đã có mã gốc nên GINOVA tặng thêm mã riêng " + code + " giảm 100.000₫ vào ví!";
                }
            }
        }

        GameSpinLog log = new GameSpinLog();
        log.setUserId(userId);
        log.setSpinDate(today);
        log.setRewardLabel(chosen.label());
        log.setVoucherCode(awardedCode);
        spinRepo.save(log);

        if (wonVoucher) {
            hub.notifyUser(userId, "Trúng thưởng Săn Voucher!", msg, "VOUCHER", "/cart");
        }

        int remaining = Math.max(0, cfg.dailyFreeSpins() - (used + 1));
        return ResponseEntity.ok(ApiResponse.ok(msg, new SpinOutcome(chosenIdx, chosen, wonVoucher, awardedCode, remaining, msg)));
    }

    @GetMapping("/admin/game/config")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN')")
    public ResponseEntity<ApiResponse<GameWheelConfig>> getAdminConfig() {
        return ResponseEntity.ok(ApiResponse.ok(loadConfig()));
    }

    @PutMapping("/admin/game/config")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN')")
    public ResponseEntity<ApiResponse<GameWheelConfig>> saveAdminConfig(
            @RequestBody GameWheelConfig cfg,
            Authentication auth,
            HttpServletRequest req
    ) {
        int sum = cfg.slots().stream().mapToInt(s -> Math.max(0, s.weight())).sum();
        if (sum != 100) {
            throw new BusinessException("Tổng tỷ lệ các ô phải bằng 100% (hiện tại: " + sum + "%).");
        }
        try {
            SystemConfig sc = configRepo.findById("GAME_WHEEL_CONFIG").orElseGet(SystemConfig::new);
            sc.setConfigKey("GAME_WHEEL_CONFIG");
            sc.setConfigJson(mapper.writeValueAsString(cfg));
            sc.setUpdatedAt(Instant.now());
            configRepo.save(sc);

            auditService.log((Long) auth.getPrincipal(), "ADMIN", "GAME_RATE_UPDATED", "CONFIG", "GAME_WHEEL",
                    "preset=" + cfg.preset() + ", dailySpins=" + cfg.dailyFreeSpins(), RateLimitFilter.extractIp(req));
            return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật tỷ lệ Vòng Quay Săn Voucher!", cfg));
        } catch (Exception e) {
            throw new BusinessException("Không thể lưu cấu hình vòng quay.");
        }
    }

    private GameWheelConfig loadConfig() {
        return configRepo.findById("GAME_WHEEL_CONFIG")
                .map(sc -> {
                    try {
                        return mapper.readValue(sc.getConfigJson(), GameWheelConfig.class);
                    } catch (Exception e) {
                        return defaultConfig();
                    }
                })
                .orElseGet(this::defaultConfig);
    }

    private GameWheelConfig defaultConfig() {
        return new GameWheelConfig(3, "BALANCED", List.of(
                new WheelSlot("vip2tr", "Voucher 2.000.000₫", "TECHVIP2TR", 5, "#f43f5e"),
                new WheelSlot("flash500", "Voucher 500.000₫", "SANGIOVANG", 15, "#f59e0b"),
                new WheelSlot("sale12", "Giảm 12% Siêu Sale", "GINOVA1212", 20, "#0ea5e9"),
                new WheelSlot("pk20", "Phụ kiện Giảm 20%", "PHUKIEN20", 25, "#10b981"),
                new WheelSlot("welcome200", "Tặng 200.000₫", "WELCOME200", 20, "#8b5cf6"),
                new WheelSlot("luck", "Chúc bạn may mắn", null, 15, "#52525b")
        ));
    }
}
