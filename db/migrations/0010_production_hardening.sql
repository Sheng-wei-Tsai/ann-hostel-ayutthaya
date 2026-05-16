-- Production hardening: owner_email_status column, indexes, availability notify trigger, gender invariant trigger

-- ─── owner_email_status column (B6) ──────────────────────────────────────────
ALTER TABLE "reservations" ADD COLUMN IF NOT EXISTS "owner_email_status" "email_status" NOT NULL DEFAULT 'pending';

-- ─── Index for cron expiry query — avoids full-table scan (S13) ───────────────
CREATE INDEX IF NOT EXISTS "reservations_pending_expires_idx"
  ON "reservations" ("pending_expires_at");

--> statement-breakpoint

-- ─── pg_notify trigger — fires on any reservation_beds mutation (B1) ─────────
-- SSE route LISTENs on 'availability'; this NOTIFY wakes all connected clients.
CREATE OR REPLACE FUNCTION notify_availability_change()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM pg_notify(
    'availability',
    json_build_object('type', 'invalidate', 'ts', EXTRACT(EPOCH FROM NOW()) * 1000)::text
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS reservation_beds_notify ON reservation_beds;
CREATE TRIGGER reservation_beds_notify
  AFTER INSERT OR UPDATE OR DELETE ON reservation_beds
  FOR EACH STATEMENT EXECUTE FUNCTION notify_availability_change();

--> statement-breakpoint

-- ─── Gender invariant trigger — DB-level enforcement (B2) ────────────────────
-- Raises if the guest's gender doesn't match the room's gender for the bed booked.
CREATE OR REPLACE FUNCTION check_reservation_bed_gender()
RETURNS TRIGGER AS $$
DECLARE
  v_guest_gender gender;
  v_room_gender  gender;
BEGIN
  SELECT g.gender INTO v_guest_gender
  FROM guests g
  JOIN reservations r ON r.guest_id = g.id
  WHERE r.id = NEW.reservation_id;

  SELECT rm.gender INTO v_room_gender
  FROM rooms rm
  JOIN beds b ON b.room_id = rm.id
  WHERE b.id = NEW.bed_id;

  IF v_guest_gender IS DISTINCT FROM v_room_gender THEN
    RAISE EXCEPTION 'gender_invariant_violation: guest is % but bed is in % dormitory',
      v_guest_gender, v_room_gender;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS reservation_beds_gender_check ON reservation_beds;
CREATE TRIGGER reservation_beds_gender_check
  BEFORE INSERT ON reservation_beds
  FOR EACH ROW EXECUTE FUNCTION check_reservation_bed_gender();
