package com.ginova.realtime;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    @Query("SELECT n FROM Notification n WHERE n.userId = :userId OR (n.userId IS NULL AND n.targetRole = :role) ORDER BY n.createdAt DESC")
    List<Notification> findForUserOrRole(@Param("userId") Long userId, @Param("role") String role, Pageable pageable);

    @Query("SELECT COUNT(n) FROM Notification n WHERE n.isRead = false AND (n.userId = :userId OR (n.userId IS NULL AND n.targetRole = :role))")
    long countUnreadForUserOrRole(@Param("userId") Long userId, @Param("role") String role);
}
