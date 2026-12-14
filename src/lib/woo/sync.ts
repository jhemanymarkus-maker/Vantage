import "server-only";
import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { order, orderItem, product, store, syncRun, wooConnection } from "@/db/schema";
import { decrypt } from "@/lib/crypto";

const PAGE = 100;
const MAX_PAGES = 50; // veiligheidsgrens: 5000 items per soort per run

export type WooProduct = {
  id: number; name: string; sku: string; type: string; status: string; price: string;
  stock_status?: string; stock_quantity?: number | null; images?: { src: string }[];
  permalink?: string; variations?: number[]; date_created_gmt?: string; date_modified_gmt?: string;
};
export type WooOrder = {
  id: number; number: string; status: string; currency: string; total: string; payment_method?: string;
  total_tax?: string; shipping_total?: string; refunds?: { total: string }[];
  date_created_gmt: string;
  billing?: { first_name?: string; last_name?: string; email?: string; country?: string };
  line_items: { id: number; product_id: number; variation_id: number; name: string; sku?: string; quantity: number; total: string }[];
};

async function getAll<T>(base: string, auth: string, path: string): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const sep = path.includes("?") ? "&" : "?";
    const res = await fetch(`${base}/wp-json/wc/v3/${path}${sep}per_page=${PAGE}&page=${page}`, {
      headers: { Authorization: `Basic ${auth}`, Accept: "application/json" },
      signal: AbortSignal.timeout(20_000), redirect: "error", cache: "no-store",
    });
    if (!res.ok) throw new Error(`WooCommerce gaf fout ${res.status} bij ${path.split("?")[0]}`);
    const rows = (await res.json()) as T[];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

const date = (s?: string) => (s ? new Date(s.endsWith("Z") ? s : `${s}Z`) : null);
const money = (s?: string) => (s && s !== "" && !Number.isNaN(Number(s)) ? s : null);

/** Haalt producten en bestellingen op (alleen lezen) en schrijft ze idempotent weg. */
export async function syncStore(storeId: string) {
  const [s] = await db.select().from(store).where(eq(store.id, storeId));
  const [conn] = await db.select().from(wooConnection).where(eq(wooConnection.storeId, storeId));
  if (!s || !conn) throw new Error("Geen WooCommerce-koppeling");

  const runId = randomUUID();
  await db.insert(syncRun).values({ id: runId, storeId });
  const auth = Buffer.from(`${decrypt(conn.consumerKeyEnc)}:${decrypt(conn.consumerSecretEnc)}`).toString("base64");

  try {
    const prods = await getAll<WooProduct>(s.url, auth, "products?status=any");
    await upsertProducts(storeId, prods);
    // Producten die in WooCommerce verdwenen zijn, verdwijnen hier ook.
    const keep = new Set(prods.map((p) => p.id));
    const existing = await db.select({ wooId: product.wooId }).from(product).where(eq(product.storeId, storeId));
    for (const e of existing) if (!keep.has(e.wooId)) await deleteProduct(storeId, e.wooId);

    const orders = await getAll<WooOrder>(s.url, auth, "orders?status=any");
    await upsertOrders(storeId, orders);

    await db.update(syncRun).set({ status: "success", finishedAt: new Date(), products: prods.length, orders: orders.length }).where(eq(syncRun.id, runId));
    await db.update(wooConnection).set({ status: "connected", lastError: null, updatedAt: new Date() }).where(eq(wooConnection.id, conn.id));
    return { ok: true as const, products: prods.length, orders: orders.length };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Onbekende fout";
    await db.update(syncRun).set({ status: "failed", finishedAt: new Date(), error: msg }).where(eq(syncRun.id, runId));
    return { ok: false as const, error: msg };
  }
}

export async function upsertProducts(storeId: string, prods: WooProduct[]) {
  for (let i = 0; i < prods.length; i += 50) {
    const chunk = prods.slice(i, i + 50).map((p) => ({
      id: `${storeId}:${p.id}`, storeId, wooId: p.id, name: p.name || "(zonder naam)", sku: p.sku ?? "", type: p.type, status: p.status,
      price: money(p.price), stockStatus: p.stock_status ?? null, stockQuantity: p.stock_quantity ?? null,
      imageUrl: p.images?.[0]?.src ?? null, permalink: p.permalink ?? null, variationCount: p.variations?.length ?? 0,
      wooCreatedAt: date(p.date_created_gmt), wooModifiedAt: date(p.date_modified_gmt), syncedAt: new Date(),
    }));
    if (chunk.length) await db.insert(product).values(chunk).onConflictDoUpdate({
      target: [product.storeId, product.wooId],
      set: {
        name: sql`excluded.name`, sku: sql`excluded.sku`, type: sql`excluded.type`, status: sql`excluded.status`, price: sql`excluded.price`,
        stockStatus: sql`excluded.stock_status`, stockQuantity: sql`excluded.stock_quantity`, imageUrl: sql`excluded.image_url`,
        permalink: sql`excluded.permalink`, variationCount: sql`excluded.variation_count`, wooModifiedAt: sql`excluded.woo_modified_at`, syncedAt: sql`excluded.synced_at`,
      },
    });
  }
}

export async function deleteProduct(storeId: string, wooId: number) {
  await db.delete(product).where(and(eq(product.storeId, storeId), eq(product.wooId, wooId)));
}

export async function upsertOrders(storeId: string, orders: WooOrder[]) {
  for (let i = 0; i < orders.length; i += 50) {
    const chunk = orders.slice(i, i + 50);
    await db.insert(order).values(chunk.map((o) => ({
      id: `${storeId}:${o.id}`, storeId, wooId: o.id, number: String(o.number), status: o.status, currency: o.currency, total: o.total || "0",
      totalTax: money(o.total_tax), shippingTotal: money(o.shipping_total),
      refundTotal: Math.abs((o.refunds ?? []).reduce((a, r) => a + Number(r.total || 0), 0)).toFixed(2),
      paymentMethod: o.payment_method ?? null,
      customerName: [o.billing?.first_name, o.billing?.last_name].filter(Boolean).join(" ") || null,
      customerEmail: o.billing?.email || null, country: o.billing?.country || null,
      wooCreatedAt: date(o.date_created_gmt)!, syncedAt: new Date(),
    }))).onConflictDoUpdate({
      target: [order.storeId, order.wooId],
      set: { status: sql`excluded.status`, total: sql`excluded.total`, paymentMethod: sql`excluded.payment_method`,
        totalTax: sql`excluded.total_tax`, shippingTotal: sql`excluded.shipping_total`, refundTotal: sql`excluded.refund_total`,
        customerName: sql`excluded.customer_name`, customerEmail: sql`excluded.customer_email`, country: sql`excluded.country`, syncedAt: sql`excluded.synced_at` },
    });
    for (const o of chunk) await db.delete(orderItem).where(and(eq(orderItem.storeId, storeId), eq(orderItem.orderWooId, o.id)));
    const items = chunk.flatMap((o) => (o.line_items ?? []).map((li) => ({
      id: `${storeId}:${o.id}:${li.id}`, storeId, orderWooId: o.id, productWooId: li.product_id, variationWooId: li.variation_id ?? 0,
      name: li.name, sku: li.sku ?? "", quantity: li.quantity, total: li.total || "0",
    })));
    if (items.length) await db.insert(orderItem).values(items);
  }
}

export async function deleteOrder(storeId: string, wooId: number) {
  await db.delete(orderItem).where(and(eq(orderItem.storeId, storeId), eq(orderItem.orderWooId, wooId)));
  await db.delete(order).where(and(eq(order.storeId, storeId), eq(order.wooId, wooId)));
}
