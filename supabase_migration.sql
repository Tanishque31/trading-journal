-- ─── Trading Journal: Supabase Migration ────────────────────────────────────
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor → New Query)
-- 
-- Adds new columns to support Psychology, Notes fields.
-- The 'strategy' column may already exist — IF NOT EXISTS handles that safely.
-- The 'created_at' (timestamp) column already exists in the original schema.

ALTER TABLE trades
  ADD COLUMN IF NOT EXISTS strategy   text,
  ADD COLUMN IF NOT EXISTS psychology text,
  ADD COLUMN IF NOT EXISTS notes      text;

-- Verify columns were added:
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'trades'
  AND column_name IN ('strategy', 'psychology', 'notes', 'created_at');
