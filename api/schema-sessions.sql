-- Run in Supabase Dashboard -> SQL Editor after schema-users.sql.
-- Session rows allow logout to revoke a single browser session server-side.

CREATE TABLE IF NOT EXISTS ghost_sessions (
    session_id TEXT PRIMARY KEY,
    discord_id TEXT NOT NULL REFERENCES ghost_users(discord_id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    CONSTRAINT ghost_sessions_expiry_after_creation CHECK (expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS idx_ghost_sessions_discord_id ON ghost_sessions (discord_id);
CREATE INDEX IF NOT EXISTS idx_ghost_sessions_expires_at ON ghost_sessions (expires_at);

ALTER TABLE ghost_sessions ENABLE ROW LEVEL SECURITY;
