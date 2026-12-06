package com.ginova.voucher;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface GameSpinLogRepository extends JpaRepository<GameSpinLog, Long> {
    long countByUserIdAndSpinDate(Long userId, LocalDate spinDate);
    List<GameSpinLog> findTop10ByUserIdOrderByCreatedAtDesc(Long userId);
}
