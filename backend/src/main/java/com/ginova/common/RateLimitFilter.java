package com.ginova.common;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private final Map<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        int limit = 0;
        if (path.startsWith("/api/auth/")) {
            limit = 20; // max 20 auth calls per minute per IP
        } else if (path.startsWith("/api/chat")) {
            limit = 30;
        }

        if (limit > 0) {
            String key = extractIp(request) + ":" + (path.startsWith("/api/auth/") ? "auth" : "chat");
            long now = Instant.now().toEpochMilli();
            long windowStart = now - 60_000L;
            Deque<Long> q = buckets.computeIfAbsent(key, k -> new ArrayDeque<>());
            synchronized (q) {
                while (!q.isEmpty() && q.peekFirst() < windowStart) {
                    q.pollFirst();
                }
                if (q.size() >= limit) {
                    response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                    response.setContentType("application/json;charset=UTF-8");
                    response.getWriter().write("{\"success\":false,\"message\":\"Bạn thao tác quá nhanh. Vui lòng thử lại sau 1 phút.\"}");
                    return;
                }
                q.addLast(now);
            }
        }
        chain.doFilter(request, response);
    }

    public static String extractIp(HttpServletRequest req) {
        String forwarded = req.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }
}
