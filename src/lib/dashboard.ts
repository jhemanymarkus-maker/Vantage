import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { SOLD_STATUSES } from "@/lib/store/queries";
import type { Period } from "@/lib/periods";

export type Point = { label: string; value: number };
export type PeriodStats = {
  revenue: number; orders: number; itemsSold: number; avgOrderValue: number | null;
  prev: { revenue: number; orders: number; itemsSold: number; avgOrderValue: number | null };
  itemsSeries: Point[]; revenueSeries: Point[];
};
export type DashboardData = {
  hasSync: boolean;
  periods: Record<Period, PeriodStats>;
  needsAction: number; inProgress: number;
  recent: { kind: "order" | "sync"; at: string; title: string; detail: string; tone: "positive" | "negative" | "neutral" }[];
};

type Row = { created: string; total: string; qty: string };
type Local = { y: number; m: number; d: number; h: number; ord: number };

function local(date: Date, tz: string): Local {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: tz, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23" })
    .formatToParts(date).filter((x) => x.type !== "literal").map((x) => [x.type, Number(x.value)]));
  return { y: p.year, m: p.month, d: p.day, h: p.hour, ord: Math.floor(Date.UTC(p.year, p.month - 1, p.day) / 86400000) };
}

const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const WEEKDAYS = ["zo", "ma", "di", "wo", "do", "vr", "za"];

export async function getDashboardData(storeId: string, tz: string): Promise<DashboardData> {
  const now = local(new Date(), tz);
  const since = new Date(Date.UTC(now.y - 1, 0, 1) - 2 * 86400000); // begin vorig jaar, met marge voor tijdzone

  const [{ n: syncs }] = (await db.execute(sql`select count(*)::int as n from sync_run where store_id = ${storeId} and status = 'success'`)).rows as { n: number }[];
  const sold = (await db.execute(sql`
    select o.woo_created_at as created, o.total::text as total,
           coalesce((select sum(quantity) from order_item i where i.store_id = o.store_id and i.order_woo_id = o.woo_id), 0)::text as qty
    from "order" o
    where o.store_id = ${storeId} and o.woo_created_at >= ${since.toISOString()}
      and o.status in (${sql.join(SOLD_STATUSES.map((x) => sql`${x}`), sql`, `)})
  `)).rows as Row[];
  const [counts] = (await db.execute(sql`
    select count(*) filter (where status in ('on-hold','pending','failed'))::int as action,
           count(*) filter (where status = 'processing')::int as progress
    from "order" where store_id = ${storeId}
  `)).rows as { action: number; progress: number }[];

  const items = sold.map((r) => ({ at: local(new Date(r.created.endsWith("Z") || r.created.includes("+") ? r.created : r.created + "Z"), tz), total: Number(r.total), qty: Number(r.qty) }));
  const dim = new Date(Date.UTC(now.y, now.m, 0)).getUTCDate();

  const inCur: Record<Period, (l: Local) => boolean> = {
    day: (l) => l.ord === now.ord,
    week: (l) => l.ord >= now.ord - 6 && l.ord <= now.ord,
    month: (l) => l.y === now.y && l.m === now.m,
    year: (l) => l.y === now.y,
  };
  const pm = now.m === 1 ? { y: now.y - 1, m: 12 } : { y: now.y, m: now.m - 1 };
  const inPrev: Record<Period, (l: Local) => boolean> = {
    day: (l) => l.ord === now.ord - 1 && l.h <= now.h,
    week: (l) => l.ord >= now.ord - 13 && l.ord <= now.ord - 7,
    month: (l) => l.y === pm.y && l.m === pm.m && l.d <= now.d,
    year: (l) => l.y === now.y - 1 && (l.m < now.m || (l.m === now.m && l.d <= now.d)),
  };

  const sum = (f: (l: Local) => boolean) => {
    const sel = items.filter((i) => f(i.at));
    const revenue = sel.reduce((a, i) => a + i.total, 0), qty = sel.reduce((a, i) => a + i.qty, 0);
    return { revenue, orders: sel.length, itemsSold: qty, avgOrderValue: sel.length ? revenue / sel.length : null };
  };

  const series = (p: Period): { items: Point[]; revenue: Point[] } => {
    let buckets: { label: string; match: (l: Local) => boolean }[];
    if (p === "day") buckets = Array.from({ length: 24 }, (_, h) => ({ label: String(h).padStart(2, "0"), match: (l) => l.ord === now.ord && l.h === h }));
    else if (p === "week") buckets = Array.from({ length: 7 }, (_, k) => {
      const ord = now.ord - 6 + k; const wd = WEEKDAYS[new Date(ord * 86400000).getUTCDay()];
      return { label: `${wd} ${new Date(ord * 86400000).getUTCDate()}`, match: (l: Local) => l.ord === ord };
    });
    else if (p === "month") buckets = Array.from({ length: dim }, (_, k) => ({ label: String(k + 1), match: (l) => l.y === now.y && l.m === now.m && l.d === k + 1 }));
    else buckets = MONTHS.map((label, k) => ({ label, match: (l: Local) => l.y === now.y && l.m === k + 1 }));
    const per = buckets.map((b) => { const sel = items.filter((i) => b.match(i.at)); return { label: b.label, qty: sel.reduce((a, i) => a + i.qty, 0), rev: sel.reduce((a, i) => a + i.total, 0) }; });
    return { items: per.map((x) => ({ label: x.label, value: x.qty })), revenue: per.map((x) => ({ label: x.label, value: Math.round(x.rev * 100) / 100 })) };
  };

  const periods = {} as Record<Period, PeriodStats>;
  for (const p of ["day", "week", "month", "year"] as Period[]) {
    const s = series(p);
    periods[p] = { ...sum(inCur[p]), prev: sum(inPrev[p]), itemsSeries: s.items, revenueSeries: s.revenue };
  }

  const recentOrders = (await db.execute(sql`
    select number, status, total::text as total, woo_created_at as at from "order" where store_id = ${storeId} order by woo_created_at desc limit 6
  `)).rows as { number: string; status: string; total: string; at: string }[];
  const recentSyncs = (await db.execute(sql`
    select status, finished_at as at, products, orders, error from sync_run where store_id = ${storeId} and finished_at is not null order by finished_at desc limit 3
  `)).rows as { status: string; at: string; products: number | null; orders: number | null; error: string | null }[];
  const iso = (v: string) => new Date(v.endsWith("Z") || v.includes("+") ? v : v + "Z").toISOString();
  const eur = (n: string) => Number(n).toLocaleString("nl-NL", { style: "currency", currency: "EUR" });
  const recent: DashboardData["recent"] = [
    ...recentOrders.map((o) => ({ kind: "order" as const, at: iso(o.at), title: `Bestelling #${o.number}`, detail: `${eur(o.total)} · status: ${o.status}`, tone: (["cancelled", "failed", "refunded"].includes(o.status) ? "negative" : "positive") as "positive" | "negative" })),
    ...recentSyncs.map((s) => ({ kind: "sync" as const, at: iso(s.at), title: s.status === "success" ? "Synchronisatie uitgevoerd" : "Synchronisatie mislukt", detail: s.status === "success" ? `${s.products ?? 0} producten, ${s.orders ?? 0} bestellingen` : s.error ?? "Onbekende fout", tone: (s.status === "success" ? "neutral" : "negative") as "neutral" | "negative" })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);

  return { hasSync: syncs > 0, periods, needsAction: counts?.action ?? 0, inProgress: counts?.progress ?? 0, recent };
}
