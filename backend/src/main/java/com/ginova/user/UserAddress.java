package com.ginova.user;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "user_addresses")
public class UserAddress {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 50)
    private String label = "Nhà riêng";

    @Column(nullable = false, length = 120)
    private String receiverName;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String receiverPhoneEncrypted;

    @Column(nullable = false, length = 30)
    private String receiverPhoneMasked;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String addressEncrypted;

    @Column(name = "is_default", nullable = false)
    private boolean defaultAddress = false;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }
    public String getReceiverName() { return receiverName; }
    public void setReceiverName(String receiverName) { this.receiverName = receiverName; }
    public String getReceiverPhoneEncrypted() { return receiverPhoneEncrypted; }
    public void setReceiverPhoneEncrypted(String receiverPhoneEncrypted) { this.receiverPhoneEncrypted = receiverPhoneEncrypted; }
    public String getReceiverPhoneMasked() { return receiverPhoneMasked; }
    public void setReceiverPhoneMasked(String receiverPhoneMasked) { this.receiverPhoneMasked = receiverPhoneMasked; }
    public String getAddressEncrypted() { return addressEncrypted; }
    public void setAddressEncrypted(String addressEncrypted) { this.addressEncrypted = addressEncrypted; }
    public boolean isDefaultAddress() { return defaultAddress; }
    public void setDefaultAddress(boolean defaultAddress) { this.defaultAddress = defaultAddress; }
    public Instant getCreatedAt() { return createdAt; }
}
