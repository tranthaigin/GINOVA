-- Shopee-style Voucher Hunting Events, User Address Book, and Product Reviews

CREATE TABLE vouchers (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(40) NOT NULL UNIQUE,
    title VARCHAR(160) NOT NULL,
    description VARCHAR(255),
    event_tag VARCHAR(60) NOT NULL DEFAULT 'SIÊU SALE',
    discount_type VARCHAR(20) NOT NULL,
    discount_value NUMERIC(15, 2) NOT NULL CHECK (discount_value > 0),
    max_discount NUMERIC(15, 2),
    min_order_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    total_quantity INT NOT NULL CHECK (total_quantity > 0),
    claimed_count INT NOT NULL DEFAULT 0,
    used_count INT NOT NULL DEFAULT 0,
    starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_voucher_type CHECK (discount_type IN ('PERCENT', 'FIXED'))
);

CREATE TABLE user_vouchers (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    voucher_id BIGINT NOT NULL REFERENCES vouchers(id) ON DELETE CASCADE,
    claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    used_at TIMESTAMPTZ,
    order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
    CONSTRAINT uq_user_voucher UNIQUE (user_id, voucher_id)
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS voucher_code VARCHAR(40);

CREATE TABLE user_addresses (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label VARCHAR(50) NOT NULL DEFAULT 'Nhà riêng',
    receiver_name VARCHAR(120) NOT NULL,
    receiver_phone_encrypted TEXT NOT NULL,
    receiver_phone_masked VARCHAR(30) NOT NULL,
    address_encrypted TEXT NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_user_addresses_user ON user_addresses(user_id);

CREATE TABLE product_reviews (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_name VARCHAR(120) NOT NULL,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_reviews_product ON product_reviews(product_id, created_at DESC);

-- Seed Shopee-style Event Vouchers
INSERT INTO vouchers (code, title, description, event_tag, discount_type, discount_value, max_discount, min_order_amount, total_quantity, claimed_count, expires_at) VALUES
('GINOVA1212', 'Giảm 12% tối đa 1.500.000₫', 'Áp dụng cho Điện thoại & Laptop từ 10 triệu', 'SIÊU SALE 12.12', 'PERCENT', 12, 1500000, 10000000, 200, 142, NOW() + INTERVAL '30 days'),
('SANGIOVANG', 'Giảm thẳng 500.000₫', 'Săn deal khung giờ vàng cho đơn từ 5 triệu', 'FLASH HUNT', 'FIXED', 500000, 500000, 5000000, 150, 118, NOW() + INTERVAL '14 days'),
('PHUKIEN20', 'Giảm 20% tối đa 250.000₫', 'Áp dụng cho Phụ kiện, Âm thanh, Đồng hồ từ 500k', 'DEAL PHỤ KIỆN', 'PERCENT', 20, 250000, 500000, 300, 185, NOW() + INTERVAL '30 days'),
('WELCOME200', 'Tặng 200.000₫ thành viên mới', 'Áp dụng cho mọi đơn hàng từ 2.000.000₫', 'THÀNH VIÊN MỚI', 'FIXED', 200000, 200000, 2000000, 500, 94, NOW() + INTERVAL '60 days'),
('TECHVIP2TR', 'Giảm 2.000.000₫ Flagship', 'Dành riêng cho đơn hàng công nghệ cao cấp từ 25 triệu', 'VIP EXCLUSIVE', 'FIXED', 2000000, 2000000, 25000000, 80, 52, NOW() + INTERVAL '20 days');
