package com.ginova.hr;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "system_configs")
public class SystemConfig {
    @Id
    @Column(length = 80)
    private String configKey;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String configJson;

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    public String getConfigKey() { return configKey; }
    public void setConfigKey(String configKey) { this.configKey = configKey; }
    public String getConfigJson() { return configJson; }
    public void setConfigJson(String configJson) { this.configJson = configJson; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
