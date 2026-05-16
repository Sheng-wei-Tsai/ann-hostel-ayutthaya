CREATE TABLE "cached_distance" (
	"local_id" text PRIMARY KEY NOT NULL,
	"walking_meters" integer DEFAULT 0 NOT NULL,
	"walking_seconds" integer DEFAULT 0 NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cached_place_details" (
	"place_id" text PRIMARY KEY NOT NULL,
	"local_id" text,
	"display_name" text DEFAULT '' NOT NULL,
	"formatted_address" text DEFAULT '' NOT NULL,
	"lat" real,
	"lng" real,
	"rating" real,
	"user_rating_count" integer,
	"weekday_descriptions" text[],
	"google_maps_uri" text,
	"website_uri" text,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cached_place_photos" (
	"id" serial PRIMARY KEY NOT NULL,
	"place_id" text NOT NULL,
	"photo_name" text NOT NULL,
	"width_px" integer DEFAULT 0 NOT NULL,
	"height_px" integer DEFAULT 0 NOT NULL,
	"attributions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cached_place_photos_photo_name_unique" UNIQUE("photo_name")
);
--> statement-breakpoint
CREATE TABLE "cached_place_reviews" (
	"review_name" text PRIMARY KEY NOT NULL,
	"place_id" text NOT NULL,
	"author_name" text DEFAULT '' NOT NULL,
	"author_photo_uri" text,
	"rating" integer DEFAULT 5 NOT NULL,
	"text_content" text DEFAULT '' NOT NULL,
	"language_code" text DEFAULT 'en' NOT NULL,
	"publish_time" timestamp with time zone,
	"relative_time" text,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "cached_place_details_local_idx" ON "cached_place_details" USING btree ("local_id");--> statement-breakpoint
CREATE INDEX "cached_place_details_expires_idx" ON "cached_place_details" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "cached_place_photos_place_position_idx" ON "cached_place_photos" USING btree ("place_id","position");--> statement-breakpoint
CREATE INDEX "cached_place_reviews_place_idx" ON "cached_place_reviews" USING btree ("place_id");