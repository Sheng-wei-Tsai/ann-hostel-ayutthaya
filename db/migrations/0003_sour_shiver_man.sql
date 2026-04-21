CREATE TABLE "curated_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"title_en" text NOT NULL,
	"title_th" text DEFAULT '' NOT NULL,
	"title_zh" text DEFAULT '' NOT NULL,
	"description_en" text DEFAULT '' NOT NULL,
	"description_th" text DEFAULT '' NOT NULL,
	"description_zh" text DEFAULT '' NOT NULL,
	"venue" text DEFAULT '' NOT NULL,
	"city" text DEFAULT 'Ayutthaya' NOT NULL,
	"event_date" timestamp with time zone NOT NULL,
	"end_date" timestamp with time zone,
	"image_url" text,
	"ticket_url" text,
	"price_min_thb" integer,
	"category" text,
	"source" text DEFAULT 'admin' NOT NULL,
	"external_id" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "curated_events_external_id_unique" UNIQUE("external_id")
);
--> statement-breakpoint
CREATE INDEX "curated_events_date_idx" ON "curated_events" USING btree ("event_date");--> statement-breakpoint
CREATE INDEX "curated_events_active_date_idx" ON "curated_events" USING btree ("active","event_date");