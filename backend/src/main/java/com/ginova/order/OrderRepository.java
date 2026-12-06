package com.ginova.order;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Order> findAllByOrderByCreatedAtDesc();
    Optional<Order> findByOrderCodeIgnoreCase(String orderCode);
    long countByUserIdAndStatus(Long userId, String status);
    List<Order> findByStatusOrderByCreatedAtAsc(String status);
}
