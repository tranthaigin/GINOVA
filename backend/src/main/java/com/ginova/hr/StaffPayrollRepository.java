package com.ginova.hr;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface StaffPayrollRepository extends JpaRepository<StaffPayroll, Long> {
    List<StaffPayroll> findByStaffIdOrderByMonthKeyDesc(Long staffId);
    List<StaffPayroll> findByMonthKeyOrderByNetSalaryDesc(String monthKey);
    Optional<StaffPayroll> findByStaffIdAndMonthKey(Long staffId, String monthKey);
}
