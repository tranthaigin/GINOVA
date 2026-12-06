package com.ginova.feedback;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CustomerFeedbackRepository extends JpaRepository<CustomerFeedback, Long> {
    List<CustomerFeedback> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<CustomerFeedback> findAllByOrderByCreatedAtDesc();
}
