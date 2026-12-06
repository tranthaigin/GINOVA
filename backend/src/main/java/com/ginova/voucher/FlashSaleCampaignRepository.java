package com.ginova.voucher;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FlashSaleCampaignRepository extends JpaRepository<FlashSaleCampaign, Long> {
    List<FlashSaleCampaign> findBySaleDateOrderByStartsAtAsc(LocalDate saleDate);
    List<FlashSaleCampaign> findBySaleDateBetweenOrderBySaleDateAscStartsAtAsc(LocalDate start, LocalDate end);
    Optional<FlashSaleCampaign> findBySaleDateAndSlotLabel(LocalDate saleDate, String slotLabel);
}
