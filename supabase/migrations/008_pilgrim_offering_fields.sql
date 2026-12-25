-- Extend pilgrim_profiles for 10-tier progression by prayer count + consecrated offering

ALTER TABLE pilgrim_profiles
  ADD COLUMN IF NOT EXISTS total_offering INTEGER NOT NULL DEFAULT 0;

ALTER TABLE pilgrim_profiles
  ADD COLUMN IF NOT EXISTS total_consecrations INTEGER NOT NULL DEFAULT 0;
