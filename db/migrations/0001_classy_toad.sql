CREATE TABLE "cached_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"external_id" text NOT NULL,
	"title" text NOT NULL,
	"venue" text DEFAULT '' NOT NULL,
	"city" text DEFAULT 'Bangkok' NOT NULL,
	"event_date" timestamp with time zone NOT NULL,
	"image_url" text,
	"ticket_url" text,
	"price_min_thb" integer,
	"genre" text,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "cached_events_external_id_unique" UNIQUE("external_id")
);
--> statement-breakpoint
CREATE TABLE "cached_flights" (
	"id" serial PRIMARY KEY NOT NULL,
	"airport_code" text NOT NULL,
	"airport_icao" text NOT NULL,
	"callsign" text NOT NULL,
	"origin_country" text DEFAULT '' NOT NULL,
	"departure_icao" text,
	"departure_city" text,
	"scheduled_arrival" timestamp with time zone NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "cached_events_date_idx" ON "cached_events" USING btree ("event_date");--> statement-breakpoint
CREATE INDEX "cached_events_expires_idx" ON "cached_events" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "cached_flights_airport_idx" ON "cached_flights" USING btree ("airport_code");--> statement-breakpoint
CREATE INDEX "cached_flights_arrival_idx" ON "cached_flights" USING btree ("scheduled_arrival");--> statement-breakpoint
CREATE INDEX "cached_flights_expires_idx" ON "cached_flights" USING btree ("expires_at");