-- ============================================
-- G.H.O.S.T. — Discord Users Table
-- Run this in: Supabase Dashboard → SQL Editor
-- ============================================

CREATE TABLE ghost_users (
    id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    discord_id       TEXT UNIQUE NOT NULL,
    discord_username TEXT NOT NULL,
    avatar_url       TEXT,
    logged_in_at     TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE ghost_users ENABLE ROW LEVEL SECURITY;
-- No policies = only service_role can access

CREATE INDEX idx_ghost_users_discord_id ON ghost_users (discord_id);
