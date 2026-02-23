-- ============================================
-- G.H.O.S.T. — Supabase Schema
-- Run this in: Supabase Dashboard → SQL Editor
-- ============================================

-- 1. Create the table
CREATE TABLE ghost_data (
    id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    discord_id       TEXT,
    discord_username TEXT,
    action           TEXT NOT NULL,
    payload          JSONB DEFAULT '{}',
    created_at       TIMESTAMPTZ DEFAULT now()
);

-- 2. Enable Row Level Security
ALTER TABLE ghost_data ENABLE ROW LEVEL SECURITY;

-- 3. NO POLICIES = anon and authenticated keys have ZERO access.
--    Only the service_role key (used by our API) bypasses RLS.
--
--    This means even if someone discovers your Supabase project URL
--    and anon key, they cannot read or write a single row.

-- (Optional) Create an index for faster queries by discord_id
CREATE INDEX idx_ghost_data_discord_id ON ghost_data (discord_id);

-- (Optional) Create an index for faster queries by action
CREATE INDEX idx_ghost_data_action ON ghost_data (action);
