-- Snapshot the per-night rate at booking time so pricing history is preserved
-- even if rooms.price_thb changes later.
ALTER TABLE "reservations" ADD COLUMN IF NOT EXISTS "nightly_rate_thb" INTEGER NOT NULL DEFAULT 350;
