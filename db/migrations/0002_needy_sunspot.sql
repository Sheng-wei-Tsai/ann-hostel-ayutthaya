CREATE TABLE "guest_accounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"full_name" text NOT NULL,
	"phone" text,
	"country" text,
	"gender" "gender",
	"id_document_last4" text,
	"marketing_opt_in" boolean DEFAULT false NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guest_accounts_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "saved_flights" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_id" integer NOT NULL,
	"flight_number" text NOT NULL,
	"arrival_airport" text NOT NULL,
	"arrival_date" date NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "account_id" integer;--> statement-breakpoint
ALTER TABLE "saved_flights" ADD CONSTRAINT "saved_flights_account_id_guest_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."guest_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "saved_flights_unique" ON "saved_flights" USING btree ("account_id","flight_number","arrival_date");--> statement-breakpoint
CREATE INDEX "saved_flights_account_idx" ON "saved_flights" USING btree ("account_id");--> statement-breakpoint
ALTER TABLE "guests" ADD CONSTRAINT "guests_account_id_guest_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."guest_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "guests_account_idx" ON "guests" USING btree ("account_id");