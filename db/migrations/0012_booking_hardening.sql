-- Booking hardening:
--   1. UNIQUE(guests.email)        — collapse returning-guest duplicates, enables upsert
--   2. blackout invariant trigger  — DB-level guard against booking through a blackout

--> statement-breakpoint

-- ─── 1. Dedup existing guest rows by email, keep oldest, repoint reservations ────
-- This is idempotent: re-running on already-deduped data is a no-op.
WITH dedup AS (
  SELECT id,
         FIRST_VALUE(id) OVER (PARTITION BY email ORDER BY id ASC) AS keeper_id
  FROM guests
)
UPDATE reservations r
   SET guest_id = d.keeper_id
  FROM dedup d
 WHERE r.guest_id = d.id
   AND d.id <> d.keeper_id;

-- Repoint tour_bookings FK too so the DELETE below is unblocked.
WITH dedup AS (
  SELECT id,
         FIRST_VALUE(id) OVER (PARTITION BY email ORDER BY id ASC) AS keeper_id
  FROM guests
)
UPDATE tour_bookings tb
   SET guest_id = d.keeper_id
  FROM dedup d
 WHERE tb.guest_id = d.id
   AND d.id <> d.keeper_id;

DELETE FROM guests g
 USING (
   SELECT id,
          FIRST_VALUE(id) OVER (PARTITION BY email ORDER BY id ASC) AS keeper_id
     FROM guests
 ) d
 WHERE g.id = d.id
   AND d.id <> d.keeper_id;

-- Drop the non-unique index if it exists, replace with a unique index.
DROP INDEX IF EXISTS "guests_email_idx";
CREATE UNIQUE INDEX IF NOT EXISTS "guests_email_unique" ON "guests" ("email");

--> statement-breakpoint

-- ─── 2. Blackout invariant trigger — DB-level enforcement ─────────────────────
-- Rejects any reservation_beds INSERT whose night falls inside an active blackout
-- on that bed. Server action does the same check first to return a clean error;
-- this trigger guards against direct DB writes and stale clients.
CREATE OR REPLACE FUNCTION check_reservation_bed_blackout()
RETURNS TRIGGER AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT COUNT(*) INTO v_count
    FROM blackouts b
   WHERE b.bed_id = NEW.bed_id
     AND NEW.night >= b.starts_on
     AND NEW.night <= b.ends_on;

  IF v_count > 0 THEN
    RAISE EXCEPTION 'blackout_violation: bed % is blacked out on %', NEW.bed_id, NEW.night;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS reservation_beds_blackout_check ON reservation_beds;
CREATE TRIGGER reservation_beds_blackout_check
  BEFORE INSERT ON reservation_beds
  FOR EACH ROW EXECUTE FUNCTION check_reservation_bed_blackout();
