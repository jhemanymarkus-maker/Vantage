import { boolean, integer, numeric, pgTable, text, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";

// Tabellen voor Better Auth + eigen profielvelden (CLAUDE.md §5, stap 1).
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  firstName: text("first_name").notNull().default(""),
  lastName: text("last_name").notNull().default(""),
  timezone: text("timezone").notNull().default("Europe/Amsterdam"),
  language: text("language").notNull().default("nl"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"), // gehasht door Better Auth, nooit leesbaar
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Fase 3: webshopgegevens (CLAUDE.md §5, stap 2). store_id overal = ruimte voor meerdere shops later.
export const store = pgTable("store", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  url: text("url").notNull(),
  platform: text("platform").notNull().default("woocommerce"),
  email: text("email").notNull(),
  currency: text("currency").notNull().default("EUR"),
  country: text("country").notNull().default("NL"),
  paymentFeePct: numeric("payment_fee_pct", { precision: 6, scale: 3 }), // bv. 1.500 = 1,5%
  paymentFeeFixed: numeric("payment_fee_fixed", { precision: 8, scale: 2 }), // bv. 0.25 per bestelling
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Fase 4: WooCommerce-koppeling. Sleutels staan alleen versleuteld (AES-256-GCM) in de database.
export const wooConnection = pgTable("woo_connection", {
  id: text("id").primaryKey(),
  storeId: text("store_id").notNull().unique().references(() => store.id, { onDelete: "cascade" }),
  consumerKeyEnc: text("consumer_key_enc").notNull(),
  consumerSecretEnc: text("consumer_secret_enc").notNull(),
  keyHint: text("key_hint").notNull(), // laatste 4 tekens, om te herkennen welke sleutel het is
  webhookSecretEnc: text("webhook_secret_enc"), // geheim waarmee WooCommerce webhooks ondertekent
  status: text("status").notNull().default("untested"), // connected | error | untested
  access: text("access").notNull().default("{}"), // JSON: welke gegevens leesbaar zijn
  lastTestedAt: timestamp("last_tested_at"),
  lastError: text("last_error"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Fase 5: gesynchroniseerde WooCommerce-gegevens. Uniek per (store, woo-id): zo ontstaan nooit dubbele rijen.
export const product = pgTable("product", {
  id: text("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => store.id, { onDelete: "cascade" }),
  wooId: integer("woo_id").notNull(),
  name: text("name").notNull(),
  sku: text("sku").notNull().default(""),
  type: text("type").notNull().default("simple"),
  status: text("status").notNull(), // publish | draft | pending | private
  price: numeric("price", { precision: 12, scale: 2 }),
  stockStatus: text("stock_status"),
  stockQuantity: integer("stock_quantity"),
  imageUrl: text("image_url"),
  permalink: text("permalink"),
  variationCount: integer("variation_count").notNull().default(0),
  wooCreatedAt: timestamp("woo_created_at"),
  wooModifiedAt: timestamp("woo_modified_at"),
  syncedAt: timestamp("synced_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("product_store_woo_uq").on(t.storeId, t.wooId)]);

export const order = pgTable("order", {
  id: text("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => store.id, { onDelete: "cascade" }),
  wooId: integer("woo_id").notNull(),
  number: text("number").notNull(),
  status: text("status").notNull(), // WooCommerce-status; fulfillment-status komt apart (CLAUDE.md §2)
  currency: text("currency").notNull(),
  total: numeric("total", { precision: 12, scale: 2 }).notNull(),
  totalTax: numeric("total_tax", { precision: 12, scale: 2 }),
  shippingTotal: numeric("shipping_total", { precision: 12, scale: 2 }),
  refundTotal: numeric("refund_total", { precision: 12, scale: 2 }).notNull().default("0"),
  paymentMethod: text("payment_method"),
  customerName: text("customer_name"),
  customerEmail: text("customer_email"),
  country: text("country"),
  wooCreatedAt: timestamp("woo_created_at").notNull(),
  syncedAt: timestamp("synced_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("order_store_woo_uq").on(t.storeId, t.wooId), index("order_created_idx").on(t.storeId, t.wooCreatedAt)]);

export const orderItem = pgTable("order_item", {
  id: text("id").primaryKey(), // `${storeId}:${orderWooId}:${itemWooId}`
  storeId: text("store_id").notNull().references(() => store.id, { onDelete: "cascade" }),
  orderWooId: integer("order_woo_id").notNull(),
  productWooId: integer("product_woo_id").notNull(),
  variationWooId: integer("variation_woo_id").notNull().default(0),
  name: text("name").notNull(),
  sku: text("sku").notNull().default(""),
  quantity: integer("quantity").notNull(),
  total: numeric("total", { precision: 12, scale: 2 }).notNull(),
}, (t) => [index("order_item_product_idx").on(t.storeId, t.productWooId), index("order_item_order_idx").on(t.storeId, t.orderWooId)]);

export const syncRun = pgTable("sync_run", {
  id: text("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => store.id, { onDelete: "cascade" }),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  finishedAt: timestamp("finished_at"),
  status: text("status").notNull().default("running"), // running | success | partial | failed
  products: integer("products"),
  orders: integer("orders"),
  error: text("error"),
});

// Fase 5b: webhooks. Elke levering wordt één keer verwerkt (uniek delivery-id per store).
export const webhookEvent = pgTable("webhook_event", {
  id: text("id").primaryKey(), // `${storeId}:${deliveryId}`
  storeId: text("store_id").notNull().references(() => store.id, { onDelete: "cascade" }),
  topic: text("topic").notNull(),
  resourceId: integer("resource_id"),
  status: text("status").notNull(), // processed | ignored | failed
  error: text("error"),
  receivedAt: timestamp("received_at").notNull().defaultNow(),
}, (t) => [index("webhook_event_store_idx").on(t.storeId, t.receivedAt)]);

// Kosten per product, met geschiedenis. Een bestelling gebruikt de kosten die golden op de besteldatum;
// de eerste invoer geldt ook voor eerdere bestellingen (valid_from = 1970).
export const productCost = pgTable("product_cost", {
  id: text("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => store.id, { onDelete: "cascade" }),
  productWooId: integer("product_woo_id").notNull(),
  purchaseCost: numeric("purchase_cost", { precision: 12, scale: 2 }).notNull(),
  shippingCost: numeric("shipping_cost", { precision: 12, scale: 2 }).notNull().default("0"),
  validFrom: timestamp("valid_from").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("product_cost_lookup_idx").on(t.storeId, t.productWooId, t.validFrom)]);
