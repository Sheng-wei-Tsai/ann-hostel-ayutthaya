CREATE TABLE "cached_attractions" (
	"id" serial PRIMARY KEY NOT NULL,
	"external_id" text NOT NULL,
	"name" text NOT NULL,
	"introduction" text,
	"category" text DEFAULT 'Attraction' NOT NULL,
	"latitude" real NOT NULL,
	"longitude" real NOT NULL,
	"distance_km" real NOT NULL,
	"image_url" text,
	"address" text,
	"province" text DEFAULT 'Phra Nakhon Si Ayutthaya' NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cached_attractions_external_id_unique" UNIQUE("external_id")
);
--> statement-breakpoint
CREATE INDEX "cached_attractions_distance_idx" ON "cached_attractions" USING btree ("distance_km");
