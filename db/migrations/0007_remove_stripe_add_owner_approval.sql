-- Drop Stripe payment intent column and add owner-approval columns
-- Adds 'pending_owner_approval' to the reservation status enum

ALTER TYPE "public"."reservation_status" ADD VALUE 'pending_owner_approval';--> statement-breakpoint
ALTER TABLE "reservations" DROP COLUMN IF EXISTS "stripe_payment_intent_id";--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN IF NOT EXISTS "owner_decision_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN IF NOT EXISTS "owner_decision_note" text;--> statement-breakpoint
ALTER TABLE "reservations" ALTER COLUMN "deposit_thb" SET DEFAULT 0;
