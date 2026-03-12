-- ============================================
-- G.H.O.S.T. — Generic Data / Activity Log Table
-- Run this in: Supabase Dashboard → SQL Editor
-- ============================================

CREATE TABLE IF NOT EXISTS ghost_data (
    id                UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    discord_id        TEXT NOT NULL REFERENCES ghost_users(discord_id),
    discord_username  TEXT,
    action            TEXT NOT NULL,
    payload           JSONB DEFAULT '{}',
    created_at        TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE ghost_data ENABLE ROW LEVEL SECURITY;
-- No policies = only service_role can access (API endpoints act as proxy)

CREATE INDEX idx_ghost_data_action ON ghost_data (action);
CREATE INDEX idx_ghost_data_created_at ON ghost_data (created_at DESC);