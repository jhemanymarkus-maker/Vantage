import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";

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
  status: text("status").notNull().default("untested"), // connected | error | untested
  access: text("access").notNull().default("{}"), // JSON: welke gegevens leesbaar zijn
  lastTestedAt: timestamp("last_tested_at"),
  lastError: text("last_error"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
