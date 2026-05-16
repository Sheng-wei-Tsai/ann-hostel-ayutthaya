ALTER TABLE "guest_accounts" ADD COLUMN "calendar_token" text;--> statement-breakpoint
ALTER TABLE "saved_flights" ADD COLUMN "airline_name" text;--> statement-breakpoint
ALTER TABLE "saved_flights" ADD COLUMN "departure_city" text;--> statement-breakpoint
ALTER TABLE "saved_flights" ADD COLUMN "scheduled_arrival" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "guest_accounts" ADD CONSTRAINT "guest_accounts_calendar_token_unique" UNIQUE("calendar_token");