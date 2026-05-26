ALTER TABLE users
    ADD COLUMN IF NOT EXISTS blocked BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS monthly_limit_override INT,
    ADD COLUMN IF NOT EXISTS email_notifications_enabled BOOLEAN DEFAULT TRUE;

ALTER TABLE tasks
    ADD COLUMN IF NOT EXISTS share_token VARCHAR(64),
    ADD COLUMN IF NOT EXISTS display_name VARCHAR(512);

CREATE UNIQUE INDEX IF NOT EXISTS idx_tasks_share_token ON tasks(share_token) WHERE share_token IS NOT NULL;

ALTER TABLE subscriptions
    ADD COLUMN IF NOT EXISTS stripe_customer_id VARCHAR(255);
