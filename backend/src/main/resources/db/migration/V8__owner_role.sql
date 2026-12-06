-- Add OWNER role above ADMIN
ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_user_role;
ALTER TABLE users ADD CONSTRAINT chk_user_role CHECK (role IN ('OWNER', 'ADMIN', 'STAFF', 'CUSTOMER'));
