-- V12: VIP 1-10 Loyalty Tiers & Reward Points Ledger

ALTER TABLE users ADD COLUMN IF NOT EXISTS reward_points INT NOT NULL DEFAULT 150;

CREATE TABLE point_transactions (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    points_delta INT NOT NULL,
    source VARCHAR(40) NOT NULL,
    description VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_point_tx_user_created ON point_transactions(user_id, created_at DESC);

INSERT INTO point_transactions (user_id, points_delta, source, description)
SELECT id, 150, 'WELCOME', 'Điểm thưởng chào mừng thành viên GINOVA VIP'
FROM users WHERE role = 'CUSTOMER';
