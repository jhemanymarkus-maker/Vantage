import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { SOLD_STATUSES } from "@/lib/store/queries";

export const RANGES = [
  { key: "7d", label: "7 dagen", days: 7 },
  { key: "30d", label: "30 dagen", days: 30 },
  { key: "90d", label: "90 dagen", days: 90 },
  { key: "12m", label: "12 maanden", months: 12 },
] as const;
export type RangeKey = (typeof RANGES)[number]["key"];

export type Totals = { revenue: number; orders: number; items: number; customers: number };
export type Analytics = {
  range: RangeKey; bucket: "day" | "month";
  cur: Totals; prev: Totals;
  series: { label: string; revenue: number; orders: number; items: number }[];
  products: { wooId: number; name: string; items: number; revenue: number; share: number }[];
  weekdays: { label: string; items: number; revenue: number; orders: number }[];
  statuses: { status: string; orders: number }[];
};

const SOLD = sql`o.status in (${sql.join(SOLD_STATUSES.map((s) => sql`${s}`), sql`, `)})`;
const WEEKDAYS = ["ma", "di", "wo", "do", "vr", "za", "zo"];
const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

function safeTz(tz: string) {
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); return tz; } catch { return "Europe/Amsterdam"; }
}

/**
 * Alle cijfers in de tijdzone van de gebruiker. Bron: gesynchroniseerde WooCommerce-bestellingen.
 * "Verkocht" = in behandeling, afgerond of in de wacht (zelfde regel als dashboard en Products).
 */
/** Periodegrenzen als lokale tijd: [cs, ce) en de even lange periode ervoor [ps, pe). */
export function rangeSql(timeZone: string, rangeKey: string) {
  const tz = safeTz(timeZone);
  const r = RANGES.find((x) => x.key === rangeKey) ?? RANGES[1];
  const monthly = "months" in r;
  const bounds = monthly
    ? sql`select date_trunc('month', n) - interval '11 months' as cs, date_trunc('month', n) + interval '1 month' as ce,
                 date_trunc('month', n) - interval '23 months' as ps, date_trunc('month', n) - interval '11 months' as pe
          from (select now() at time zone ${tz} as n) x`
    : sql`select date_trunc('day', n) - make_interval(days => ${"days" in r ? r.days - 1 : 0}) as cs, date_trunc('day', n) + interval '1 day' as ce,
                 date_trunc('day', n) - make_interval(days => ${"days" in r ? 2 * r.days - 1 : 0}) as ps, date_trunc('day', n) - make_interval(days => ${"days" in r ? r.days - 1 : 0}) as pe
          from (select now() at time zone ${tz} as n) x`;
  const local = sql`((o.woo_created_at at time zone 'UTC') at time zone ${tz})`;
  return { r, monthly, bounds, local };
}

export async function getAnalytics(storeId: string, timeZone: string, rangeKey: string): Promise<Analytics> {
  const { r, monthly, bounds, local } = rangeSql(timeZone, rangeKey);
  const bucket = monthly ? "month" : "day";
  const qty = sql`coalesce((select sum(i.quantity) from order_item i where i.store_id = o.store_id and i.order_woo_id = o.woo_id), 0)`;

  const totals = (await db.execute(sql`
    with b as (${bounds})
    select (${local} >= b.cs) as is_cur,
           coalesce(sum(o.total), 0)::float as revenue, count(*)::int as orders, coalesce(sum(${qty}), 0)::int as items,
           count(distinct lower(o.customer_email))::int as customers
    from "order" o, b
    where o.store_id = ${storeId} and ${SOLD} and ${local} >= b.ps and ${local} < b.ce
    group by 1`)).rows as (Totals & { is_cur: boolean })[];
  const zero: Totals = { revenue: 0, orders: 0, items: 0, customers: 0 };
  const pick = (cur: boolean) => { const t = totals.find((x) => x.is_cur === cur); return t ? { revenue: t.revenue, orders: t.orders, items: t.items, customers: t.customers } : zero; };

  const series = (await db.execute(sql`
    with b as (${bounds}),
    s as (select generate_series(b.cs, b.ce - ${monthly ? sql`interval '1 month'` : sql`interval '1 day'`}, ${monthly ? sql`interval '1 month'` : sql`interval '1 day'`}) as t from b),
    agg as (
      select date_trunc(${bucket}, ${local}) as t, sum(o.total)::float as revenue, count(*)::int as orders, sum(${qty})::int as items
      from "order" o, b where o.store_id = ${storeId} and ${SOLD} and ${local} >= b.cs and ${local} < b.ce group by 1)
    select to_char(s.t, 'YYYY-MM-DD') as t, coalesce(agg.revenue, 0)::float as revenue, coalesce(agg.orders, 0)::int as orders, coalesce(agg.items, 0)::int as items
    from s left join agg on agg.t = s.t order by s.t`)).rows as { t: string; revenue: number; orders: number; items: number }[];

  const products = (await db.execute(sql`
    with b as (${bounds})
    select i.product_woo_id as "wooId", coalesce(max(p.name), max(i.name)) as name, sum(i.quantity)::int as items, sum(i.total)::float as revenue
    from order_item i join "order" o on o.store_id = i.store_id and o.woo_id = i.order_woo_id
    left join product p on p.store_id = i.store_id and p.woo_id = i.product_woo_id, b
    where i.store_id = ${storeId} and ${SOLD} and ${local} >= b.cs and ${local} < b.ce
    group by i.product_woo_id order by revenue desc, items desc limit 10`)).rows as { wooId: number; name: string; items: number; revenue: number }[];

  const wd = (await db.execute(sql`
    with b as (${bounds})
    select extract(isodow from ${local})::int as d, count(*)::int as orders, sum(o.total)::float as revenue, sum(${qty})::int as items
    from "order" o, b where o.store_id = ${storeId} and ${SOLD} and ${local} >= b.cs and ${local} < b.ce group by 1`)).rows as { d: number; orders: number; revenue: number; items: number }[];

  const statuses = (await db.execute(sql`
    with b as (${bounds})
    select o.status, count(*)::int as orders from "order" o, b
    where o.store_id = ${storeId} and ${local} >= b.cs and ${local} < b.ce group by 1 order by 2 desc`)).rows as { status: string; orders: number }[];

  const cur = pick(true);
  return {
    range: r.key, bucket, cur, prev: pick(false),
    series: series.map((x) => {
      const [y, m, d] = x.t.split("-").map(Number);
      return { label: monthly ? `${MONTHS[m - 1]} ${String(y).slice(2)}` : `${d} ${MONTHS[m - 1]}`, revenue: x.revenue, orders: x.orders, items: x.items };
    }),
    products: products.map((p) => ({ ...p, share: cur.revenue > 0 ? p.revenue / cur.revenue : 0 })),
    weekdays: WEEKDAYS.map((label, i) => { const w = wd.find((x) => x.d === i + 1); return { label, items: w?.items ?? 0, revenue: w?.revenue ?? 0, orders: w?.orders ?? 0 }; }),
    statuses,
  };
}
