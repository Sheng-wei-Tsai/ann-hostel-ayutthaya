CREATE TYPE "public"."email_kind" AS ENUM('request_received', 'confirmed', 'rejected', 'expired');--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "email_kind" "email_kind";