CREATE TABLE "scheduled_flights" (
	"id" serial PRIMARY KEY NOT NULL,
	"flight_number" text NOT NULL,
	"airport_code" text NOT NULL,
	"airline_iata" text,
	"airline_name" text,
	"departure_iata" text,
	"departure_city" text,
	"scheduled_arrival" timestamp with time zone NOT NULL,
	"status" text,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "scheduled_flights_unique" ON "scheduled_flights" USING btree ("flight_number","scheduled_arrival");--> statement-breakpoint
CREATE INDEX "scheduled_flights_airport_idx" ON "scheduled_flights" USING btree ("airport_code");--> statement-breakpoint
CREATE INDEX "scheduled_flights_arrival_idx" ON "scheduled_flights" USING btree ("scheduled_arrival");--> statement-breakpoint
CREATE INDEX "scheduled_flights_expires_idx" ON "scheduled_flights" USING btree ("expires_at");