package com.ginova.realtime;

import com.ginova.common.ApiResponse;
import com.ginova.common.BusinessException;
import com.ginova.user.User;
import com.ginova.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.*;

@RestController
@RequestMapping("/api")
public class RealtimeController {

    private final RealtimeHubService hub;
    private final NotificationRepository notifRepo;
    private final InternalMessageRepository msgRepo;
    private final UserRepository userRepo;

    public RealtimeController(
            RealtimeHubService hub,
            NotificationRepository notifRepo,
            InternalMessageRepository msgRepo,
            UserRepository userRepo
    ) {
        this.hub = hub;
        this.notifRepo = notifRepo;
        this.msgRepo = msgRepo;
        this.userRepo = userRepo;
    }

    public record NotificationFeed(long unreadCount, List<Notification> items) {}
    public record SendOpsChatReq(@NotBlank @Size(min = 1, max = 1500) String content) {}

    @GetMapping(value = "/realtime/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        String role = auth.getAuthorities().stream()
                .findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", ""))
                .orElse("CUSTOMER");
        return hub.subscribe(userId, role);
    }

    @GetMapping("/notifications")
    public ResponseEntity<ApiResponse<NotificationFeed>> listNotifications(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        String role = extractRole(auth);
        List<Notification> items = notifRepo.findForUserOrRole(userId, role, PageRequest.of(0, 25));
        long unread = notifRepo.countUnreadForUserOrRole(userId, role);
        return ResponseEntity.ok(ApiResponse.ok(new NotificationFeed(unread, items)));
    }

    @PatchMapping("/notifications/{id}/read")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> markRead(@PathVariable Long id, Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        String role = extractRole(auth);
        Notification n = notifRepo.findById(id)
                .orElseThrow(() -> new BusinessException("Không tìm thấy thông báo.", HttpStatus.NOT_FOUND));
        if ((n.getUserId() != null && !n.getUserId().equals(userId))
                || (n.getUserId() == null && !role.equalsIgnoreCase(n.getTargetRole()))) {
            throw new BusinessException("Không có quyền thao tác.", HttpStatus.FORBIDDEN);
        }
        n.setRead(true);
        notifRepo.save(n);
        return ResponseEntity.ok(ApiResponse.ok("Đã đánh dấu đã đọc.", null));
    }

    @PatchMapping("/notifications/read-all")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> markAllRead(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        String role = extractRole(auth);
        List<Notification> items = notifRepo.findForUserOrRole(userId, role, PageRequest.of(0, 100));
        for (Notification n : items) {
            if (!n.isRead()) {
                n.setRead(true);
                notifRepo.save(n);
            }
        }
        return ResponseEntity.ok(ApiResponse.ok("Đã đọc toàn bộ thông báo.", null));
    }

    @GetMapping("/ops-chat/messages")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<List<InternalMessage>>> listOpsChat() {
        List<InternalMessage> desc = new ArrayList<>(
                msgRepo.findByChannelOrderByCreatedAtDesc("OPS_ROOM", PageRequest.of(0, 80)));
        Collections.reverse(desc);
        return ResponseEntity.ok(ApiResponse.ok(desc));
    }

    @PostMapping("/ops-chat/messages")
    @PreAuthorize("hasAnyRole('OWNER', 'ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<InternalMessage>> sendOpsChat(
            @Valid @RequestBody SendOpsChatReq req,
            Authentication auth
    ) {
        Long userId = (Long) auth.getPrincipal();
        User sender = userRepo.findById(userId)
                .orElseThrow(() -> new BusinessException("Không tìm thấy tài khoản.", HttpStatus.NOT_FOUND));
        InternalMessage m = new InternalMessage();
        m.setSenderId(userId);
        m.setSenderName(sender.getFullName());
        m.setSenderRole(sender.getRole().name());
        m.setChannel("OPS_ROOM");
        m.setContent(req.content().trim());
        InternalMessage saved = msgRepo.save(m);

        hub.broadcastOpsChat(saved);

        Set<String> notifyTargets = "STAFF".equals(sender.getRole().name())
                ? Set.of("OWNER", "ADMIN")
                : Set.of("STAFF");
        hub.notifyRoles(
                notifyTargets,
                "Tin nhắn nội bộ mới từ " + sender.getFullName(),
                saved.getContent(),
                "CHAT",
                "STAFF".equals(sender.getRole().name()) ? "/admin?tab=chat" : "/staff?tab=chat"
        );
        return ResponseEntity.ok(ApiResponse.ok("Đã gửi tin nhắn.", saved));
    }

    private String extractRole(Authentication auth) {
        return auth.getAuthorities().stream()
                .findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", ""))
                .orElse("CUSTOMER");
    }
}
