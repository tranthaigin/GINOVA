package com.ginova.voucher;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ginova.catalog.Product;
import com.ginova.catalog.ProductRepository;
import com.ginova.hr.SystemConfig;
import com.ginova.hr.SystemConfigRepository;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class FlashSaleSchedulerService {

    public static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    public record FlashSalePolicy(
            boolean enabled,
            String preset,
            int slotsPerDay,
            int discountPercent,
            int productsPerSlot,
            boolean autoIssueVoucher
    ) {}

    public record FlashSlotView(
            Long id,
            LocalDate saleDate,
            String slotLabel,
            Instant startsAt,
            Instant endsAt,
            int discountPercent,
            String voucherCode,
            String status,
            long secondsLeft,
            List<Product> products
    ) {}

    public record TodayFlashSaleView(
            boolean autoEnabled,
            int discountPercent,
            FlashSlotView liveSlot,
            List<FlashSlotView> todaySlots
    ) {}

    private record TimeWindow(String label, int startHour, int endHour) {}

    private static final List<TimeWindow> WINDOWS_4 = List.of(
            new TimeWindow("00:00 - 09:00", 0, 9),
            new TimeWindow("09:00 - 12:00", 9, 12),
            new TimeWindow("12:00 - 18:00", 12, 18),
            new TimeWindow("18:00 - 24:00", 18, 24)
    );

    private static final List<TimeWindow> WINDOWS_2 = List.of(
            new TimeWindow("00:00 - 12:00", 0, 12),
            new TimeWindow("12:00 - 24:00", 12, 24)
    );

    private final FlashSaleCampaignRepository campaignRepo;
    private final SystemConfigRepository configRepo;
    private final ProductRepository productRepo;
    private final VoucherRepository voucherRepo;
    private final ObjectMapper mapper;

    public FlashSaleSchedulerService(
            FlashSaleCampaignRepository campaignRepo,
            SystemConfigRepository configRepo,
            ProductRepository productRepo,
            VoucherRepository voucherRepo,
            ObjectMapper mapper
    ) {
        this.campaignRepo = campaignRepo;
        this.configRepo = configRepo;
        this.productRepo = productRepo;
        this.voucherRepo = voucherRepo;
        this.mapper = mapper;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void onStartup() {
        ensureRollingWeekSchedule(false);
        syncLiveStatuses();
    }

    // Automatically schedules Flash Sale daily at 00:02 AM Asia/Ho_Chi_Minh
    @Scheduled(cron = "0 2 0 * * *", zone = "Asia/Ho_Chi_Minh")
    @Transactional
    public void nightlyAutoSchedule() {
        ensureRollingWeekSchedule(false);
        syncLiveStatuses();
    }

    // Automatically transitions SCHEDULED -> LIVE -> ENDED every minute
    @Scheduled(fixedRate = 60_000)
    @Transactional
    public void syncLiveStatuses() {
        LocalDate today = LocalDate.now(VN_ZONE);
        List<FlashSaleCampaign> campaigns = campaignRepo.findBySaleDateBetweenOrderBySaleDateAscStartsAtAsc(
                today.minusDays(1), today.plusDays(1));
        Instant now = Instant.now();
        for (FlashSaleCampaign c : campaigns) {
            String nextStatus;
            if (!now.isBefore(c.getEndsAt())) {
                nextStatus = "ENDED";
            } else if (!now.isBefore(c.getStartsAt()) && now.isBefore(c.getEndsAt())) {
                nextStatus = "LIVE";
            } else {
                nextStatus = "SCHEDULED";
            }
            if (!nextStatus.equals(c.getStatus())) {
                c.setStatus(nextStatus);
                campaignRepo.save(c);
            }
        }
    }

    @Transactional
    public List<FlashSaleCampaign> ensureRollingWeekSchedule(boolean regenerateFutureSlots) {
        FlashSalePolicy policy = loadPolicy();
        LocalDate today = LocalDate.now(VN_ZONE);
        if (!policy.enabled()) {
            return campaignRepo.findBySaleDateBetweenOrderBySaleDateAscStartsAtAsc(today, today.plusDays(6));
        }

        List<Product> pool = productRepo.findAll(PageRequest.of(0, 120, Sort.by(Sort.Direction.DESC, "stock", "id")))
                .getContent().stream()
                .filter(p -> p.isActive() && p.getStock() > 0)
                .toList();
        if (pool.isEmpty()) return List.of();

        List<TimeWindow> windows = policy.slotsPerDay() <= 2 ? WINDOWS_2 : WINDOWS_4;
        Instant now = Instant.now();

        for (int dayOffset = 0; dayOffset < 7; dayOffset++) {
            LocalDate date = today.plusDays(dayOffset);
            List<FlashSaleCampaign> existingDay = campaignRepo.findBySaleDateOrderByStartsAtAsc(date);

            if (regenerateFutureSlots) {
                for (FlashSaleCampaign old : existingDay) {
                    if (old.getEndsAt().isAfter(now)) {
                        // keep ended slots intact, replace upcoming/active window config cleanly
                        if (!windows.stream().anyMatch(w -> w.label().equals(old.getSlotLabel()))) {
                            campaignRepo.delete(old);
                        }
                    }
                }
            }

            for (int slotIdx = 0; slotIdx < windows.size(); slotIdx++) {
                TimeWindow w = windows.get(slotIdx);
                var opt = campaignRepo.findBySaleDateAndSlotLabel(date, w.label());
                if (opt.isPresent() && !regenerateFutureSlots) continue;
                if (opt.isPresent() && opt.get().getEndsAt().isBefore(now)) continue;

                ZonedDateTime zStart = date.atTime(w.startHour(), 0).atZone(VN_ZONE);
                ZonedDateTime zEnd = w.endHour() == 24
                        ? date.plusDays(1).atStartOfDay(VN_ZONE)
                        : date.atTime(w.endHour(), 0).atZone(VN_ZONE);

                String ids = pickRotatedProductIds(pool, date.getDayOfYear(), slotIdx, policy.productsPerSlot());
                String dateTag = date.format(DateTimeFormatter.ofPattern("ddMM"));
                String voucherCode = "FS" + dateTag + "S" + (slotIdx + 1);

                FlashSaleCampaign c = opt.orElseGet(FlashSaleCampaign::new);
                c.setSaleDate(date);
                c.setSlotLabel(w.label());
                c.setStartsAt(zStart.toInstant());
                c.setEndsAt(zEnd.toInstant());
                c.setDiscountPercent(policy.discountPercent());
                c.setVoucherCode(voucherCode);
                c.setProductIds(ids);
                if (!now.isBefore(c.getStartsAt()) && now.isBefore(c.getEndsAt())) {
                    c.setStatus("LIVE");
                } else if (!now.isBefore(c.getEndsAt())) {
                    c.setStatus("ENDED");
                } else {
                    c.setStatus("SCHEDULED");
                }
                campaignRepo.save(c);

                if (policy.autoIssueVoucher()) {
                    upsertSlotVoucher(voucherCode, w.label(), policy.discountPercent(), zStart.toInstant(), zEnd.toInstant());
                }
            }
        }
        return campaignRepo.findBySaleDateBetweenOrderBySaleDateAscStartsAtAsc(today, today.plusDays(6));
    }

    public TodayFlashSaleView getTodayForStorefront() {
        FlashSalePolicy policy = loadPolicy();
        LocalDate today = LocalDate.now(VN_ZONE);
        List<FlashSaleCampaign> raw = campaignRepo.findBySaleDateOrderByStartsAtAsc(today);
        if (raw.isEmpty() && policy.enabled()) {
            ensureRollingWeekSchedule(false);
            raw = campaignRepo.findBySaleDateOrderByStartsAtAsc(today);
        }

        Instant now = Instant.now();
        List<FlashSlotView> views = new ArrayList<>();
        FlashSlotView liveSlot = null;

        for (FlashSaleCampaign c : raw) {
            String computedStatus = !now.isBefore(c.getEndsAt()) ? "ENDED"
                    : (!now.isBefore(c.getStartsAt()) ? "LIVE" : "SCHEDULED");
            long secondsLeft = "LIVE".equals(computedStatus)
                    ? Math.max(0, Duration.between(now, c.getEndsAt()).getSeconds())
                    : ("SCHEDULED".equals(computedStatus)
                    ? Math.max(0, Duration.between(now, c.getStartsAt()).getSeconds()) : 0);

            List<Product> prods = loadProductsByIds(c.getProductIds());
            FlashSlotView v = new FlashSlotView(
                    c.getId(), c.getSaleDate(), c.getSlotLabel(), c.getStartsAt(), c.getEndsAt(),
                    c.getDiscountPercent(), c.getVoucherCode(), computedStatus, secondsLeft, prods);
            views.add(v);
            if ("LIVE".equals(computedStatus)) liveSlot = v;
        }
        if (liveSlot == null && !views.isEmpty()) {
            liveSlot = views.stream().filter(v -> "SCHEDULED".equals(v.status())).findFirst().orElse(views.get(0));
        }
        return new TodayFlashSaleView(policy.enabled(), policy.discountPercent(), liveSlot, views);
    }

    public FlashSalePolicy loadPolicy() {
        return configRepo.findById("FLASH_SALE_POLICY")
                .map(sc -> {
                    try {
                        return mapper.readValue(sc.getConfigJson(), FlashSalePolicy.class);
                    } catch (Exception e) {
                        return defaultPolicy();
                    }
                })
                .orElseGet(this::defaultPolicy);
    }

    @Transactional
    public FlashSalePolicy savePolicy(FlashSalePolicy policy) {
        try {
            SystemConfig sc = configRepo.findById("FLASH_SALE_POLICY").orElseGet(SystemConfig::new);
            sc.setConfigKey("FLASH_SALE_POLICY");
            sc.setConfigJson(mapper.writeValueAsString(policy));
            sc.setUpdatedAt(Instant.now());
            configRepo.save(sc);
            ensureRollingWeekSchedule(true);
            syncLiveStatuses();
            return policy;
        } catch (Exception e) {
            throw new IllegalStateException("Cannot save flash sale policy", e);
        }
    }

    private void upsertSlotVoucher(String code, String slotLabel, int discountPct, Instant startsAt, Instant endsAt) {
        Voucher v = voucherRepo.findByCodeIgnoreCase(code).orElseGet(Voucher::new);
        v.setCode(code);
        v.setTitle("Flash Sale Tự Động " + slotLabel + " · Giảm " + discountPct + "%");
        v.setDescription("Áp dụng tự động cho khung giờ vàng " + slotLabel);
        v.setEventTag("FLASH " + slotLabel);
        v.setDiscountType("PERCENT");
        v.setDiscountValue(BigDecimal.valueOf(discountPct));
        v.setMaxDiscount(new BigDecimal("1500000"));
        v.setMinOrderAmount(new BigDecimal("1500000"));
        v.setTotalQuantity(200);
        v.setStartsAt(startsAt);
        v.setExpiresAt(endsAt.plusSeconds(3600));
        v.setActive(true);
        voucherRepo.save(v);
    }

    private String pickRotatedProductIds(List<Product> pool, int dayOfYear, int slotIdx, int count) {
        int n = pool.size();
        int step = Math.max(1, count);
        int start = ((dayOfYear * 7) + (slotIdx * step)) % n;
        List<String> ids = new ArrayList<>();
        for (int i = 0; i < Math.min(count, n); i++) {
            ids.add(String.valueOf(pool.get((start + i) % n).getId()));
        }
        return String.join(",", ids);
    }

    private List<Product> loadProductsByIds(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        List<Long> ids = Arrays.stream(csv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(Long::valueOf)
                .toList();
        if (ids.isEmpty()) return List.of();
        Map<Long, Product> byId = new HashMap<>();
        productRepo.findAllById(ids).forEach(p -> byId.put(p.getId(), p));
        return ids.stream().map(byId::get).filter(Objects::nonNull).toList();
    }

    private FlashSalePolicy defaultPolicy() {
        return new FlashSalePolicy(true, "STANDARD", 4, 15, 8, true);
    }
}
