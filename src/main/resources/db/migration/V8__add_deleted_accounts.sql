-- Tracks soft-deleted and permanently banned email addresses.
-- Prevents quota reset on re-registration and allows admin to manage access.
CREATE TABLE deleted_accounts (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email               VARCHAR(255) UNIQUE NOT NULL,
    deleted_at          TIMESTAMP NOT NULL DEFAULT now(),
    permanently_banned  BOOLEAN NOT NULL DEFAULT FALSE,
    ban_reason          VARCHAR(1024),
    previous_plan       VARCHAR(50),
    lifetime_task_count BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX idx_deleted_accounts_email ON deleted_accounts(email);
