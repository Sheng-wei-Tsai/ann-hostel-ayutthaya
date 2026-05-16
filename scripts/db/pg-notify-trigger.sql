-- pg_notify trigger for real-time availability updates.
-- Run this once against the production (and dev) Neon database.
-- Drizzle Kit cannot generate this — it's a custom PL/pgSQL function.
--
-- Apply via Neon SQL editor or:
--   psql $DATABASE_URL -f scripts/db/pg-notify-trigger.sql

-- ─── Trigger function ─────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION notify_availability_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  payload json;
BEGIN
  -- Fire on status changes that affect bed availability
  IF (TG_OP = 'UPDATE') THEN
    IF (OLD.status IS DISTINCT FROM NEW.status) THEN
      payload := json_build_object(
        'event',      'reservation.status_changed',
        'code',       NEW.code,
        'oldStatus',  OLD.status,
        'newStatus',  NEW.status,
        'checkIn',    NEW.check_in,
        'checkOut',   NEW.check_out
      );
      PERFORM pg_notify('availability', payload::text);
    END IF;
  END IF;

  IF (TG_OP = 'INSERT') THEN
    payload := json_build_object(
      'event',    'reservation.created',
      'code',     NEW.code,
      'status',   NEW.status,
      'checkIn',  NEW.check_in,
      'checkOut', NEW.check_out
    );
    PERFORM pg_notify('availability', payload::text);
  END IF;

  RETURN NEW;
END;
$$;

-- ─── Trigger ──────────────────────────────────────────────────────────────────

DROP TRIGGER IF EXISTS trg_availability_notify ON reservations;

CREATE TRIGGER trg_availability_notify
  AFTER INSERT OR UPDATE OF status
  ON reservations
  FOR EACH ROW
  EXECUTE FUNCTION notify_availability_change();
