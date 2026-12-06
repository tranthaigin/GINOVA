-- V9: Notifications, Real-time Staff-Admin Chat, Customer Feedback, Attendance & Payroll, Game & Rate Configs

CREATE TABLE notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    target_role VARCHAR(20),
    title VARCHAR(180) NOT NULL,
    body TEXT NOT NULL,
    category VARCHAR(30) NOT NULL DEFAULT 'SYSTEM',
    link_url VARCHAR(255),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_notifications_user_created ON notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_role_created ON notifications(target_role, created_at DESC);

CREATE TABLE internal_messages (
    id BIGSERIAL PRIMARY KEY,
    sender_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sender_name VARCHAR(120) NOT NULL,
    sender_role VARCHAR(20) NOT NULL,
    channel VARCHAR(40) NOT NULL DEFAULT 'OPS_ROOM',
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_internal_messages_channel_created ON internal_messages(channel, created_at DESC);

CREATE TABLE customer_feedbacks (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_name VARCHAR(120) NOT NULL,
    order_code VARCHAR(40),
    category VARCHAR(40) NOT NULL DEFAULT 'SERVICE',
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title VARCHAR(180) NOT NULL,
    content TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'NEW',
    reply TEXT,
    handled_by_name VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_feedbacks_user ON customer_feedbacks(user_id, created_at DESC);
CREATE INDEX idx_feedbacks_status ON customer_feedbacks(status, created_at DESC);

CREATE TABLE staff_attendance (
    id BIGSERIAL PRIMARY KEY,
    staff_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    staff_name VARCHAR(120) NOT NULL,
    work_date DATE NOT NULL,
    check_in TIMESTAMPTZ,
    check_out TIMESTAMPTZ,
    worked_hours NUMERIC(5, 2) NOT NULL DEFAULT 0,
    shift_name VARCHAR(40) NOT NULL DEFAULT 'CA HÀNH CHÍNH',
    status VARCHAR(30) NOT NULL DEFAULT 'WORKING',
    note VARCHAR(255),
    CONSTRAINT uq_staff_work_date UNIQUE (staff_id, work_date)
);
CREATE INDEX idx_attendance_staff_date ON staff_attendance(staff_id, work_date DESC);

CREATE TABLE staff_payrolls (
    id BIGSERIAL PRIMARY KEY,
    staff_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    staff_name VARCHAR(120) NOT NULL,
    month_key VARCHAR(7) NOT NULL,
    base_salary NUMERIC(15, 2) NOT NULL,
    worked_days INT NOT NULL DEFAULT 0,
    worked_hours NUMERIC(7, 2) NOT NULL DEFAULT 0,
    tickets_resolved INT NOT NULL DEFAULT 0,
    orders_handled INT NOT NULL DEFAULT 0,
    bonus_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    deduction_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    net_salary NUMERIC(15, 2) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_payroll_staff_month UNIQUE (staff_id, month_key)
);

CREATE TABLE system_configs (
    config_key VARCHAR(80) PRIMARY KEY,
    config_json TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE game_spin_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    spin_date DATE NOT NULL,
    reward_label VARCHAR(120) NOT NULL,
    voucher_code VARCHAR(40),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_spin_logs_user_date ON game_spin_logs(user_id, spin_date);

INSERT INTO system_configs (config_key, config_json) VALUES
('GAME_WHEEL_CONFIG', '{"dailyFreeSpins":3,"preset":"BALANCED","slots":[{"id":"vip2tr","label":"Voucher 2.000.000₫","voucherCode":"TECHVIP2TR","weight":5,"color":"#f43f5e"},{"id":"flash500","label":"Voucher 500.000₫","voucherCode":"SANGIOVANG","weight":15,"color":"#f59e0b"},{"id":"sale12","label":"Giảm 12% Siêu Sale","voucherCode":"GINOVA1212","weight":20,"color":"#0ea5e9"},{"id":"pk20","label":"Phụ kiện Giảm 20%","voucherCode":"PHUKIEN20","weight":25,"color":"#10b981"},{"id":"welcome200","label":"Tặng 200.000₫","voucherCode":"WELCOME200","weight":20,"color":"#8b5cf6"},{"id":"luck","label":"Chúc bạn may mắn","voucherCode":null,"weight":15,"color":"#52525b"}]}'),
('PAYROLL_RATE_CONFIG', '{"preset":"STANDARD","baseMonthly":9000000,"hourlyBonus":55000,"ticketBonus":35000,"orderBonus":20000,"taxPercent":5,"targetHours":160}');

-- Seed realistic attendance records for existing staff so payroll & attendance tabs have meaningful initial data
INSERT INTO staff_attendance (staff_id, staff_name, work_date, check_in, check_out, worked_hours, shift_name, status, note)
SELECT id, full_name, CURRENT_DATE - INTERVAL '2 days', (CURRENT_DATE - INTERVAL '2 days') + TIME '08:00:00', (CURRENT_DATE - INTERVAL '2 days') + TIME '17:00:00', 8.50, 'CA SÁNG-CHIỀU', 'APPROVED', 'Đủ công chuẩn'
FROM users WHERE role = 'STAFF'
ON CONFLICT DO NOTHING;

INSERT INTO staff_attendance (staff_id, staff_name, work_date, check_in, check_out, worked_hours, shift_name, status, note)
SELECT id, full_name, CURRENT_DATE - INTERVAL '1 day', (CURRENT_DATE - INTERVAL '1 day') + TIME '08:05:00', (CURRENT_DATE - INTERVAL '1 day') + TIME '17:15:00', 8.50, 'CA SÁNG-CHIỀU', 'COMPLETED', 'Hỗ trợ cao điểm'
FROM users WHERE role = 'STAFF'
ON CONFLICT DO NOTHING;

INSERT INTO internal_messages (sender_id, sender_name, sender_role, channel, content)
SELECT id, full_name, role, 'OPS_ROOM', 'Kênh điều phối nội bộ GINOVA đã sẵn sàng. Nhân viên CSKH và Quản trị viên có thể trao đổi trực tiếp tại đây!'
FROM users WHERE role = 'OWNER' LIMIT 1;
