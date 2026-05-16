-- Replay-protection table for magic-link and owner-approval JWTs.
-- INSERT fails with PK-conflict if the jti was already used → token replay rejected.
-- Housekeeping cron deletes rows where expires_at < NOW() to keep the table small.

CREATE TABLE IF NOT EXISTS "consumed_tokens" (
  "jti" text PRIMARY KEY NOT NULL,
  "consumed_at" timestamp with time zone NOT NULL DEFAULT now(),
  "expires_at" timestamp with time zone NOT NULL
);
