-- V11: Automated Daily Flash Sale Schedules and Policy Config

CREATE TABLE flash_sale_campaigns (
    id BIGSERIAL PRIMARY KEY,
    sale_date DATE NOT NULL,
    slot_label VARCHAR(40) NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    discount_percent INT NOT NULL DEFAULT 15,
    voucher_code VARCHAR(40) NOT NULL,
    product_ids TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_flash_sale_date_slot UNIQUE (sale_date, slot_label)
);
CREATE INDEX idx_flash_sale_date_starts ON flash_sale_campaigns(sale_date, starts_at);

INSERT INTO system_configs (config_key, config_json) VALUES
('FLASH_SALE_POLICY', '{"enabled":true,"preset":"STANDARD","slotsPerDay":4,"discountPercent":15,"productsPerSlot":8,"autoIssueVoucher":true}')
ON CONFLICT (config_key) DO NOTHING;
