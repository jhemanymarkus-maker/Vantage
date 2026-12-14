CREATE TABLE "product_cost" (
	"id" text PRIMARY KEY NOT NULL,
	"store_id" text NOT NULL,
	"product_woo_id" integer NOT NULL,
	"purchase_cost" numeric(12, 2) NOT NULL,
	"shipping_cost" numeric(12, 2) DEFAULT '0' NOT NULL,
	"valid_from" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN "total_tax" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN "shipping_total" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN "refund_total" numeric(12, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "store" ADD COLUMN "payment_fee_pct" numeric(6, 3);--> statement-breakpoint
ALTER TABLE "store" ADD COLUMN "payment_fee_fixed" numeric(8, 2);--> statement-breakpoint
ALTER TABLE "product_cost" ADD CONSTRAINT "product_cost_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_cost_lookup_idx" ON "product_cost" USING btree ("store_id","product_woo_id","valid_from");