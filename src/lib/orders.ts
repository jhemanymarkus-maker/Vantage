import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

// WooCommerce-statussen in het Nederlands. Interne fulfillmentstatussen komen apart (CLAUDE.md §2).
export const ORDER_STATUS: Record<string, { label: string; tone: "neutral" | "accent" | "positive" | "negative" | "warning" }> = {
  pending: { label: "Wacht op betaling", tone: "warning" },
  "on-hold": { label: "In de wacht", tone: "warning" },
  processing: { label: "In behandeling", tone: "accent" },
  completed: { label: "Afgerond", tone: "positive" },
  cancelled: { label: "Geannuleerd", tone: "negative" },
  refunded: { label: "Terugbetaald", tone: "neutral" },
  failed: { label: "Mislukt", tone: "negative" },
};

export const FILTERS = [
  { key: "alle", label: "Alle", statuses: null },
  { key: "actie", label: "Actie vereist", statuses: ["pending", "on-hold", "failed"] },
  { key: "lopend", label: "In behandeling", statuses: ["processing"] },
  { key: "afgerond", label: "Afgerond", statuses: ["completed"] },
  { key: "gesloten", label: "Geannuleerd / terugbetaald", statuses: ["cancelled", "refunded"] },
] as const;

export const PAGE_SIZE = 25;
const SORTS = { date: "o.woo_created_at", total: "o.total", number: "o.woo_id" } as const;

export type OrderRow = {
  wooId: number; number: string; status: string; total: string; currency: string; createdAt: string;
  customerName: string | null; customerEmail: string | null; paymentMethod: string | null; items: string; itemCount: number;
};

export async function listOrders(storeId: string, o: { filter?: string; q?: string; sort?: string; dir?: string; page?: number }) {
  const f = FILTERS.find((x) => x.key === o.filter) ?? FILTERS[0];
  const col = SORTS[(o.sort as keyof typeof SORTS) in SORTS ? (o.sort as keyof typeof SORTS) : "date"];
  const dir = o.dir === "asc" ? "asc" : "desc";
  const q = o.q?.trim();
  const page = Math.max(1, o.page ?? 1);
  const where = sql`o.store_id = ${storeId}
    ${f.statuses ? sql`and o.status in (${sql.join(f.statuses.map((s) => sql`${s}`), sql`, `)})` : sql``}
    ${q ? sql`and (o.number ilike ${"%" + q + "%"} or o.customer_name ilike ${"%" + q + "%"} or o.customer_email ilike ${"%" + q + "%"}
        or exists (select 1 from order_item i where i.store_id = o.store_id and i.order_woo_id = o.woo_id and (i.name ilike ${"%" + q + "%"} or i.sku ilike ${"%" + q + "%"})))` : sql``}`;
  const rows = (await db.execute(sql`
    select o.woo_id as "wooId", o.number, o.status, o.total::text as total, o.currency, o.woo_created_at as "createdAt",
           o.customer_name as "customerName", o.customer_email as "customerEmail", o.payment_method as "paymentMethod",
           coalesce((select string_agg(i.quantity || '× ' || i.name, ', ' order by i.id) from order_item i where i.store_id = o.store_id and i.order_woo_id = o.woo_id), '') as items,
           coalesce((select sum(i.quantity) from order_item i where i.store_id = o.store_id and i.order_woo_id = o.woo_id), 0)::int as "itemCount"
    from "order" o where ${where}
    order by ${sql.raw(col)} ${sql.raw(dir)}, o.woo_id desc
    limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}
  `)).rows as OrderRow[];
  const [{ n }] = (await db.execute(sql`select count(*)::int as n from "order" o where ${where}`)).rows as { n: number }[];
  return { rows, total: n, pages: Math.max(1, Math.ceil(n / PAGE_SIZE)), page };
}

export async function countByFilter(storeId: string) {
  const rows = (await db.execute(sql`select status, count(*)::int as n from "order" where store_id = ${storeId} group by status`)).rows as { status: string; n: number }[];
  const by = Object.fromEntries(rows.map((r) => [r.status, r.n]));
  const sum = (ss: readonly string[] | null) => ss ? ss.reduce((a, s) => a + (by[s] ?? 0), 0) : rows.reduce((a, r) => a + r.n, 0);
  return Object.fromEntries(FILTERS.map((f) => [f.key, sum(f.statuses)])) as Record<string, number>;
}

export async function getOrder(storeId: string, wooId: number) {
  const [o] = (await db.execute(sql`
    select woo_id as "wooId", number, status, total::text as total, currency, woo_created_at as "createdAt",
           customer_name as "customerName", customer_email as "customerEmail", country, payment_method as "paymentMethod"
    from "order" where store_id = ${storeId} and woo_id = ${wooId}
  `)).rows as (Omit<OrderRow, "items" | "itemCount"> & { country: string | null })[];
  if (!o) return null;
  const items = (await db.execute(sql`
    select name, sku, quantity, total::text as total, product_woo_id as "productWooId", variation_woo_id as "variationWooId"
    from order_item where store_id = ${storeId} and order_woo_id = ${wooId} order by id
  `)).rows as { name: string; sku: string; quantity: number; total: string; productWooId: number; variationWooId: number }[];
  return { ...o, items };
}
