package com.ginova.hr;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "staff_payrolls")
public class StaffPayroll {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long staffId;

    @Column(nullable = false, length = 120)
    private String staffName;

    @Column(nullable = false, length = 7)
    private String monthKey;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal baseSalary;

    @Column(nullable = false)
    private int workedDays;

    @Column(nullable = false, precision = 7, scale = 2)
    private BigDecimal workedHours;

    @Column(nullable = false)
    private int ticketsResolved;

    @Column(nullable = false)
    private int ordersHandled;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal bonusAmount;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal deductionAmount;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal netSalary;

    @Column(nullable = false, length = 30)
    private String status = "DRAFT";

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public Long getStaffId() { return staffId; }
    public void setStaffId(Long staffId) { this.staffId = staffId; }
    public String getStaffName() { return staffName; }
    public void setStaffName(String staffName) { this.staffName = staffName; }
    public String getMonthKey() { return monthKey; }
    public void setMonthKey(String monthKey) { this.monthKey = monthKey; }
    public BigDecimal getBaseSalary() { return baseSalary; }
    public void setBaseSalary(BigDecimal baseSalary) { this.baseSalary = baseSalary; }
    public int getWorkedDays() { return workedDays; }
    public void setWorkedDays(int workedDays) { this.workedDays = workedDays; }
    public BigDecimal getWorkedHours() { return workedHours; }
    public void setWorkedHours(BigDecimal workedHours) { this.workedHours = workedHours; }
    public int getTicketsResolved() { return ticketsResolved; }
    public void setTicketsResolved(int ticketsResolved) { this.ticketsResolved = ticketsResolved; }
    public int getOrdersHandled() { return ordersHandled; }
    public void setOrdersHandled(int ordersHandled) { this.ordersHandled = ordersHandled; }
    public BigDecimal getBonusAmount() { return bonusAmount; }
    public void setBonusAmount(BigDecimal bonusAmount) { this.bonusAmount = bonusAmount; }
    public BigDecimal getDeductionAmount() { return deductionAmount; }
    public void setDeductionAmount(BigDecimal deductionAmount) { this.deductionAmount = deductionAmount; }
    public BigDecimal getNetSalary() { return netSalary; }
    public void setNetSalary(BigDecimal netSalary) { this.netSalary = netSalary; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
}
