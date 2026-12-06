package com.ginova.user;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PointTransactionRepository extends JpaRepository<PointTransaction, Long> {
    List<PointTransaction> findTop20ByUserIdOrderByCreatedAtDesc(Long userId);
}
