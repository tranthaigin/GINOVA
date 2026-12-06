package com.ginova.voucher;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserVoucherRepository extends JpaRepository<UserVoucher, Long> {
    List<UserVoucher> findByUserIdOrderByClaimedAtDesc(Long userId);
    Optional<UserVoucher> findByUserIdAndVoucherId(Long userId, Long voucherId);
    Optional<UserVoucher> findByUserIdAndVoucherCodeIgnoreCase(Long userId, String code);
}
