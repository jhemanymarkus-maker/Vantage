CREATE TABLE "order" (
	"id" text PRIMARY KEY NOT NULL,
	"store_id" text NOT NULL,
	"woo_id" integer NOT NULL,
	"number" text NOT NULL,
	"status" text NOT NULL,
	"currency" text NOT NULL,
	"total" numeric(12, 2) NOT NULL,
	"payment_method" text,
	"woo_created_at" timestamp NOT NULL,
	"synced_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "order_item" (
	"id" text PRIMARY KEY NOT NULL,
	"store_id" text NOT NULL,
	"order_woo_id" integer NOT NULL,
	"product_woo_id" integer NOT NULL,
	"variation_woo_id" integer DEFAULT 0 NOT NULL,
	"name" text NOT NULL,
	"sku" text DEFAULT '' NOT NULL,
	"quantity" integer NOT NULL,
	"total" numeric(12, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product" (
	"id" text PRIMARY KEY NOT NULL,
	"store_id" text NOT NULL,
	"woo_id" integer NOT NULL,
	"name" text NOT NULL,
	"sku" text DEFAULT '' NOT NULL,
	"type" text DEFAULT 'simple' NOT NULL,
	"status" text NOT NULL,
	"price" numeric(12, 2),
	"stock_status" text,
	"stock_quantity" integer,
	"image_url" text,
	"permalink" text,
	"variation_count" integer DEFAULT 0 NOT NULL,
	"woo_created_at" timestamp,
	"woo_modified_at" timestamp,
	"synced_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sync_run" (
	"id" text PRIMARY KEY NOT NULL,
	"store_id" text NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"finished_at" timestamp,
	"status" text DEFAULT 'running' NOT NULL,
	"products" integer,
	"orders" integer,
	"error" text
);
--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product" ADD CONSTRAINT "product_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sync_run" ADD CONSTRAINT "sync_run_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "order_store_woo_uq" ON "order" USING btree ("store_id","woo_id");--> statement-breakpoint
CREATE INDEX "order_created_idx" ON "order" USING btree ("store_id","woo_created_at");--> statement-breakpoint
CREATE INDEX "order_item_product_idx" ON "order_item" USING btree ("store_id","product_woo_id");--> statement-breakpoint
CREATE INDEX "order_item_order_idx" ON "order_item" USING btree ("store_id","order_woo_id");--> statement-breakpoint
CREATE UNIQUE INDEX "product_store_woo_uq" ON "product" USING btree ("store_id","woo_id");