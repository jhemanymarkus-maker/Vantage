import "server-only";
import { and, desc, eq, sql as dsql } from "drizzle-orm";
import { db } from "@/db";
import { store, syncRun, wooConnection } from "@/db/schema";

export async function getStoreForUser(userId: string) {
  const [row] = await db.select().from(store).where(eq(store.userId, userId)).limit(1);
  return row ?? null;
}

export async function getWooForStore(storeId: string) {
  const [row] = await db.select().from(wooConnection).where(eq(wooConnection.storeId, storeId)).limit(1);
  return row ?? null;
}

export async function getLastSync(storeId: string) {
  const [ok] = await db.select().from(syncRun).where(and(eq(syncRun.storeId, storeId), eq(syncRun.status, "success"))).orderBy(desc(syncRun.finishedAt)).limit(1);
  const [last] = await db.select().from(syncRun).where(eq(syncRun.storeId, storeId)).orderBy(desc(syncRun.startedAt)).limit(1);
  return { lastSuccess: ok ?? null, last: last ?? null };
}

// "Verkocht" = bestellingen die betaald/lopend/afgerond zijn. Geannuleerd, terugbetaald, mislukt en
// nog niet betaald tellen niet mee.
export const SOLD_STATUSES = ["processing", "completed", "on-hold"];

export async function getProductsWithSales(storeId: string, q?: string) {
  const search = q?.trim();
  const rows = await db.execute(dsql`
    select p.woo_id as "wooId", p.name, p.sku, p.status, p.type, p.price, p.image_url as "imageUrl",
           p.stock_status as "stockStatus", p.variation_count as "variationCount",
           coalesce(s.qty, 0)::int as sold, coalesce(s.revenue, 0)::float as revenue, s.last_sold as "lastSold"
    from product p
    left join (
      select oi.product_woo_id, sum(oi.quantity) as qty, sum(oi.total) as revenue, max(o.woo_created_at) as last_sold
      from order_item oi join "order" o on o.store_id = oi.store_id and o.woo_id = oi.order_woo_id
      where oi.store_id = ${storeId} and o.status in (${dsql.join(SOLD_STATUSES.map((x) => dsql`${x}`), dsql`, `)})
      group by oi.product_woo_id
    ) s on s.product_woo_id = p.woo_id
    where p.store_id = ${storeId}
      ${search ? dsql`and (p.name ilike ${"%" + search + "%"} or p.sku ilike ${"%" + search + "%"})` : dsql``}
    order by sold desc, p.name asc
  `);
  return rows.rows as {
    wooId: number; name: string; sku: string; status: string; type: string; price: string | null; imageUrl: string | null;
    stockStatus: string | null; variationCount: number; sold: number; revenue: number; lastSold: string | null;
  }[];
}

export function webhookUrl(storeId: string) {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : process.env.BETTER_AUTH_URL ?? "";
  return `${host}/api/webhooks/woocommerce/${storeId}`;
}

export async function getWebhookStats(storeId: string) {
  const rows = (await db.execute(dsql`
    select count(*) filter (where status = 'processed')::int as processed,
           count(*) filter (where status = 'failed')::int as failed,
           max(received_at) filter (where status = 'processed') as "lastOk",
           (select error from webhook_event where store_id = ${storeId} and status = 'failed' order by received_at desc limit 1) as "lastError",
           (select max(received_at) from webhook_event where store_id = ${storeId} and status = 'failed') as "lastFail",
           (select received_at from webhook_event where id = ${storeId + ":ping-last"}) as "lastPing",
           (select received_at from webhook_event where id = ${storeId + ":rejected-last"}) as "lastRejected",
           (select error from webhook_event where id = ${storeId + ":rejected-last"}) as "rejectedError"
    from webhook_event where store_id = ${storeId} and status in ('processed','failed')
  `)).rows[0] as { processed: number; failed: number; lastOk: string | null; lastError: string | null; lastFail: string | null; lastPing: string | null; lastRejected: string | null; rejectedError: string | null };
  return rows;
}
