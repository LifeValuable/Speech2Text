ALTER TABLE refresh_tokens
    ADD COLUMN IF NOT EXISTS session_id   UUID          NOT NULL DEFAULT gen_random_uuid(),
    ADD COLUMN IF NOT EXISTS user_agent   VARCHAR(512),
    ADD COLUMN IF NOT EXISTS ip_address   VARCHAR(64),
    ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS idx_refresh_token_session_id ON refresh_tokens(session_id);
