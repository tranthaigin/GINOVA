package com.ginova.realtime;

import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class RealtimeHubService {

    private record Subscriber(Long userId, String role, SseEmitter emitter) {}

    private final NotificationRepository notifRepo;
    private final List<Subscriber> subscribers = new CopyOnWriteArrayList<>();

    public RealtimeHubService(NotificationRepository notifRepo) {
        this.notifRepo = notifRepo;
    }

    public SseEmitter subscribe(Long userId, String role) {
        SseEmitter emitter = new SseEmitter(30 * 60 * 1000L);
        Subscriber sub = new Subscriber(userId, role, emitter);
        subscribers.add(sub);

        Runnable remove = () -> subscribers.remove(sub);
        emitter.onCompletion(remove);
        emitter.onTimeout(remove);
        emitter.onError(e -> remove.run());

        try {
            emitter.send(SseEmitter.event().name("connected").data(Map.of("status", "ok")));
        } catch (IOException e) {
            remove.run();
        }
        return emitter;
    }

    public void notifyUser(Long userId, String title, String body, String category, String linkUrl) {
        Notification n = new Notification();
        n.setUserId(userId);
        n.setTitle(title);
        n.setBody(body);
        n.setCategory(category);
        n.setLinkUrl(linkUrl);
        Notification saved = notifRepo.save(n);
        pushToMatching("notification", saved, sub -> sub.userId().equals(userId));
    }

    public void notifyRoles(Set<String> roles, String title, String body, String category, String linkUrl) {
        for (String role : roles) {
            Notification n = new Notification();
            n.setTargetRole(role);
            n.setTitle(title);
            n.setBody(body);
            n.setCategory(category);
            n.setLinkUrl(linkUrl);
            Notification saved = notifRepo.save(n);
            pushToMatching("notification", saved, sub -> role.equalsIgnoreCase(sub.role()));
        }
    }

    public void broadcastOpsChat(InternalMessage message) {
        pushToMatching("chat", message,
                sub -> Set.of("OWNER", "ADMIN", "STAFF").contains(sub.role().toUpperCase()));
    }

    private void pushToMatching(String eventName, Object data, java.util.function.Predicate<Subscriber> matcher) {
        for (Subscriber sub : subscribers) {
            if (!matcher.test(sub)) continue;
            try {
                sub.emitter().send(SseEmitter.event().name(eventName).data(data));
            } catch (Exception e) {
                subscribers.remove(sub);
            }
        }
    }
}
