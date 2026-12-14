import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { SOLD_STATUSES } from "@/lib/store/queries";

// Klanten worden afgeleid uit bestellingen (op e-mailadres). Zo tellen ook gastbestellingen mee.
// Alleen bestellingen die als "verkocht" tellen (betaald/lopend/afgerond) maken iemand een klant.
const SOLD = sql`o.status in (${sql.join(SOLD_STATUSES.map((s) => sql`${s}`), sql`, `)})`;
export const PAGE_SIZE = 25;
const SORTS = { spent: "spent", orders: "orders", last: "last_at", first: "first_at", name: "name" } as const;

export type CustomerRow = { id: string; name: string | null; email: string; orders: number; spent: number; firstAt: string; lastAt: string; currency: string };

const base = (storeId: string) => sql`
  select md5(lower(o.customer_email)) as id, lower(o.customer_email) as email,
         (array_agg(o.customer_name order by o.woo_created_at desc))[1] as name,
         count(*)::int as orders, sum(o.total)::float as spent,
         min(o.woo_created_at) as first_at, max(o.woo_created_at) as last_at,
         (array_agg(o.currency order by o.woo_created_at desc))[1] as currency
  from "order" o
  where o.store_id = ${storeId} and o.customer_email is not null and o.customer_email <> '' and ${SOLD}
  group by lower(o.customer_email)`;

export async function getCustomerStats(storeId: string) {
  const [r] = (await db.execute(sql`
    with c as (${base(storeId)})
    select count(*)::int as total,
           count(*) filter (where first_at >= now() - interval '30 days')::int as new30,
           count(*) filter (where orders >= 2)::int as returning,
           coalesce(sum(spent), 0)::float as spent
    from c`)).rows as { total: number; new30: number; returning: number; spent: number }[];
  const [g] = (await db.execute(sql`
    select count(*)::int as n from "order" o where o.store_id = ${storeId} and (o.customer_email is null or o.customer_email = '') and ${SOLD}`)).rows as { n: number }[];
  return { ...r, withoutEmail: g.n };
}

export async function listCustomers(storeId: string, o: { q?: string; sort?: string; dir?: string; page?: number }) {
  const col = SORTS[(o.sort as keyof typeof SORTS) in SORTS ? (o.sort as keyof typeof SORTS) : "spent"];
  const dir = o.dir === "asc" ? "asc" : "desc";
  const q = o.q?.trim();
  const page = Math.max(1, o.page ?? 1);
  const filter = q ? sql`where email ilike ${"%" + q + "%"} or name ilike ${"%" + q + "%"}` : sql``;
  const rows = (await db.execute(sql`
    with c as (${base(storeId)})
    select id, name, email, orders, spent, first_at as "firstAt", last_at as "lastAt", currency
    from c ${filter} order by ${sql.raw(col)} ${sql.raw(dir)}, email asc limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}`)).rows as CustomerRow[];
  const [{ n }] = (await db.execute(sql`with c as (${base(storeId)}) select count(*)::int as n from c ${filter}`)).rows as { n: number }[];
  return { rows, total: n, pages: Math.max(1, Math.ceil(n / PAGE_SIZE)), page };
}

export async function getCustomer(storeId: string, id: string) {
  const [c] = (await db.execute(sql`with c as (${base(storeId)}) select id, name, email, orders, spent, first_at as "firstAt", last_at as "lastAt", currency from c where id = ${id}`)).rows as CustomerRow[];
  if (!c) return null;
  const orders = (await db.execute(sql`
    select o.woo_id as "wooId", o.number, o.status, o.total::text as total, o.currency, o.woo_created_at as "createdAt"
    from "order" o where o.store_id = ${storeId} and lower(o.customer_email) = ${c.email} order by o.woo_created_at desc limit 100`)).rows as
    { wooId: number; number: string; status: string; total: string; currency: string; createdAt: string }[];
  return { ...c, orderList: orders };
}
