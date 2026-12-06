package com.ginova.hr;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface StaffAttendanceRepository extends JpaRepository<StaffAttendance, Long> {
    Optional<StaffAttendance> findByStaffIdAndWorkDate(Long staffId, LocalDate workDate);
    List<StaffAttendance> findByStaffIdOrderByWorkDateDesc(Long staffId);
    List<StaffAttendance> findByWorkDateOrderByCheckInDesc(LocalDate workDate);
    List<StaffAttendance> findAllByOrderByWorkDateDescCheckInDesc();
    List<StaffAttendance> findByStaffIdAndWorkDateBetween(Long staffId, LocalDate start, LocalDate end);
}
