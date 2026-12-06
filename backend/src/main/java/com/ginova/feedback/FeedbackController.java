package com.ginova.feedback;

import com.ginova.common.ApiResponse;
import com.ginova.common.AuditService;
import com.ginova.common.BusinessException;
import com.ginova.common.RateLimitFilter;
import com.ginova.realtime.RealtimeHubService;
import com.ginova.user.LoyaltyService;
import com.ginova.user.User;
import com.ginova.user.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api")
public class FeedbackController {

    private final CustomerFeedbackRepository feedbackRepo;
    private final UserRepository userRepo;
    private final RealtimeHubService hub;
    private final AuditService auditService;
    private final LoyaltyService loyaltyService;

    public FeedbackController(
            CustomerFeedbackRepository feedbackRepo,
            UserRepository userRepo,
            RealtimeHubService hub,
            AuditService auditService,
            LoyaltyService loyaltyService
    ) {
        this.feedbackRepo = feedbackRepo;
        this.userRepo = userRepo;
        this.hub = hub;
        this.auditService = auditService;
        this.loyaltyService = loyaltyService;
    }

    public record CreateFeedbackReq(
            String orderCode,
            @NotBlank @Pattern(regexp = "^(PRODUCT|DELIVERY|SUPPORT|SYSTEM|SERVICE)$") String category,
            @Min(1) @Max(5) int rating,
            @NotBlank @Size(min = 4, max = 180) String title,
            @NotBlank @Size(min = 8, max = 2000) String content
    ) {}

    public record ReplyFeedbackReq(
            @NotBlank @Pattern(regexp = "^(NEW|REVIEWED|RESOLVED)$") String status,
            @NotBlank @Size(min = 2, max = 1000) String reply
    ) {}

    @PostMapping("/feedbacks")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<CustomerFeedback>> submit(
            @Valid @RequestBody CreateFeedbackReq req,
            Authentication auth
    ) {
        Long userId = (Long) auth.getPrincipal();
        User u = userRepo.findById(userId)
                .orElseThrow(() -> new BusinessException("Không tìm thấy tài khoản.", HttpStatus.NOT_FOUND));

        CustomerFeedback fb = new CustomerFeedback();
        fb.setUserId(userId);
        fb.setUserName(u.getFullName());
        fb.setOrderCode(req.orderCode() != null && !req.orderCode().isBlank() ? req.orderCode().trim().toUpperCase() : null);
        fb.setCategory(req.category());
        fb.setRating(req.rating());
        fb.setTitle(req.title().trim());
        fb.setContent(req.content().trim());
        fb.setStatus("NEW");
        CustomerFeedback saved = feedbackRepo.save(fb);
        loyaltyService.awardPoints(userId, 50, "FEEDBACK", "Thưởng +50 điểm khi gửi góp ý dịch vụ");

        hub.notifyRoles(
                Set.of("STAFF", "ADMIN", "OWNER"),
                "Feedback mới " + req.rating() + "★ từ " + u.getFullName(),
                saved.getTitle(),
                "FEEDBACK",
                "/staff?tab=tickets"
        );
        return ResponseEntity.ok(ApiResponse.ok("Cảm ơn bạn đã gửi góp ý cho GINOVA!", saved));
    }

    @GetMapping("/feedbacks/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<List<CustomerFeedback>>> myFeedbacks(Authentication auth) {
        return ResponseEntity.ok(ApiResponse.ok(feedbackRepo.findByUserIdOrderByCreatedAtDesc((Long) auth.getPrincipal())));
    }

    @GetMapping("/staff/feedbacks")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<List<CustomerFeedback>>> allFeedbacks(
            @RequestParam(required = false) String status
    ) {
        List<CustomerFeedback> list = feedbackRepo.findAllByOrderByCreatedAtDesc();
        if (status != null && !status.isBlank()) {
            list = list.stream().filter(f -> status.equalsIgnoreCase(f.getStatus())).toList();
        }
        return ResponseEntity.ok(ApiResponse.ok(list));
    }

    @PatchMapping("/staff/feedbacks/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<CustomerFeedback>> replyFeedback(
            @PathVariable Long id,
            @Valid @RequestBody ReplyFeedbackReq req,
            Authentication auth,
            HttpServletRequest httpReq
    ) {
        Long staffId = (Long) auth.getPrincipal();
        User actor = userRepo.findById(staffId).orElseThrow();
        CustomerFeedback fb = feedbackRepo.findById(id)
                .orElseThrow(() -> new BusinessException("Không tìm thấy feedback.", HttpStatus.NOT_FOUND));
        fb.setStatus(req.status());
        fb.setReply(req.reply().trim());
        fb.setHandledByName(actor.getFullName());
        CustomerFeedback saved = feedbackRepo.save(fb);

        auditService.log(staffId, actor.getRole().name(), "FEEDBACK_REPLIED", "FEEDBACK",
                String.valueOf(saved.getId()), "status=" + req.status(), RateLimitFilter.extractIp(httpReq));

        hub.notifyUser(
                saved.getUserId(),
                "Phản hồi góp ý từ GINOVA",
                actor.getFullName() + ": " + saved.getReply(),
                "FEEDBACK",
                "/profile?tab=feedback"
        );
        return ResponseEntity.ok(ApiResponse.ok("Đã phản hồi góp ý của khách hàng.", saved));
    }
}
