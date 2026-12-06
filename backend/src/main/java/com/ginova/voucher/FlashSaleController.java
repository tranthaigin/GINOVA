package com.ginova.voucher;

import com.ginova.common.ApiResponse;
import com.ginova.common.AuditService;
import com.ginova.common.RateLimitFilter;
import com.ginova.voucher.FlashSaleSchedulerService.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api")
public class FlashSaleController {

    public record AdminScheduleView(FlashSalePolicy policy, List<FlashSaleCampaign> campaigns) {}

    private final FlashSaleSchedulerService scheduler;
    private final FlashSaleCampaignRepository campaignRepo;
    private final AuditService auditService;

    public FlashSaleController(
            FlashSaleSchedulerService scheduler,
            FlashSaleCampaignRepository campaignRepo,
            AuditService auditService
    ) {
        this.scheduler = scheduler;
        this.campaignRepo = campaignRepo;
        this.auditService = auditService;
    }

    @GetMapping("/flash-sales/today")
    public ResponseEntity<ApiResponse<TodayFlashSaleView>> todayStorefront() {
        return ResponseEntity.ok(ApiResponse.ok(scheduler.getTodayForStorefront()));
    }

    @GetMapping("/admin/flash-sales/schedule")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN')")
    public ResponseEntity<ApiResponse<AdminScheduleView>> adminSchedule() {
        LocalDate today = LocalDate.now(FlashSaleSchedulerService.VN_ZONE);
        List<FlashSaleCampaign> week = campaignRepo.findBySaleDateBetweenOrderBySaleDateAscStartsAtAsc(
                today, today.plusDays(6));
        if (week.isEmpty()) {
            week = scheduler.ensureRollingWeekSchedule(false);
        }
        return ResponseEntity.ok(ApiResponse.ok(new AdminScheduleView(scheduler.loadPolicy(), week)));
    }

    @PutMapping("/admin/flash-sales/policy")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN')")
    public ResponseEntity<ApiResponse<AdminScheduleView>> updatePolicy(
            @RequestBody FlashSalePolicy policy,
            Authentication auth,
            HttpServletRequest req
    ) {
        FlashSalePolicy saved = scheduler.savePolicy(policy);
        LocalDate today = LocalDate.now(FlashSaleSchedulerService.VN_ZONE);
        List<FlashSaleCampaign> week = campaignRepo.findBySaleDateBetweenOrderBySaleDateAscStartsAtAsc(
                today, today.plusDays(6));
        auditService.log((Long) auth.getPrincipal(), "ADMIN", "FLASH_SALE_POLICY_UPDATED", "FLASH_SALE", "POLICY",
                "enabled=" + saved.enabled() + ", slots=" + saved.slotsPerDay() + ", discount=" + saved.discountPercent() + "%",
                RateLimitFilter.extractIp(req));
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật lịch Flash Sale tự động theo ngày!", new AdminScheduleView(saved, week)));
    }

    @PostMapping("/admin/flash-sales/auto-schedule-week")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<FlashSaleCampaign>>> autoScheduleWeek(
            Authentication auth,
            HttpServletRequest req
    ) {
        List<FlashSaleCampaign> week = scheduler.ensureRollingWeekSchedule(true);
        auditService.log((Long) auth.getPrincipal(), "ADMIN", "FLASH_SALE_WEEK_GENERATED", "FLASH_SALE", "7DAYS",
                "count=" + week.size(), RateLimitFilter.extractIp(req));
        return ResponseEntity.ok(ApiResponse.ok("Đã tự động xếp lịch Flash Sale cho 7 ngày tới (" + week.size() + " khung giờ)!", week));
    }
}
