import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { SOLD_STATUSES } from "@/lib/store/queries";
import { rangeSql } from "@/lib/analytics";

const inList = (xs: readonly string[]) => sql.join(xs.map((s) => sql`${s}`), sql`, `);
const SOLD = sql`o.status in (${inList(SOLD_STATUSES)})`;
const SOLD_OR_REFUNDED = sql`o.status in (${inList([...SOLD_STATUSES, "refunded"])})`;

export type ProductCostRow = {
  wooId: number; name: string; status: string; price: number | null; imageUrl: string | null;
  purchaseCost: number | null; shippingCost: number | null; costSince: string | null; changes: number;
};

/** Producten met hun huidige (laatst opgeslagen) kosten. */
export async function getProductCosts(storeId: string) {
  return (await db.execute(sql`
    select p.woo_id as "wooId", p.name, p.status, p.price::float as price, p.image_url as "imageUrl",
           c.purchase_cost::float as "purchaseCost", c.shipping_cost::float as "shippingCost", c.created_at as "costSince",
           (select count(*)::int from product_cost x where x.store_id = p.store_id and x.product_woo_id = p.woo_id) as changes
    from product p
    left join lateral (select purchase_cost, shipping_cost, created_at from product_cost c
                       where c.store_id = p.store_id and c.product_woo_id = p.woo_id order by c.valid_from desc, c.created_at desc limit 1) c on true
    where p.store_id = ${storeId}
    order by (p.status = 'publish') desc, p.name`)).rows as ProductCostRow[];
}

export type Financials = {
  gross: number; refunds: number; tax: number; taxUnknownOrders: number; netRevenue: number; shippingCharged: number;
  purchase: number; shippingCost: number; items: number; itemsWithCost: number;
  paymentFees: number | null; feeOrders: number;
  profit: number; complete: boolean; marginPct: number | null;
  perProduct: { wooId: number; name: string; items: number; revenue: number; cost: number | null; profit: number | null }[];
};

/** Omzet, kosten en (geschatte) winst voor een periode. Ontbrekende gegevens worden apart geteld, nooit als 0 verzwegen. */
export async function getFinancials(storeId: string, timeZone: string, rangeKey: string, fee: { pct: number | null; fixed: number | null }): Promise<Financials> {
  const { bounds, local } = rangeSql(timeZone, rangeKey);
  const [o] = (await db.execute(sql`
    with b as (${bounds})
    select coalesce(sum(o.total) filter (where ${SOLD_OR_REFUNDED}), 0)::float as gross,
           coalesce(sum(o.refund_total), 0)::float as refunds,
           coalesce(sum(o.total_tax) filter (where ${SOLD}), 0)::float as tax,
           count(*) filter (where ${SOLD} and o.total_tax is null)::int as "taxUnknown",
           coalesce(sum(o.shipping_total) filter (where ${SOLD}), 0)::float as "shippingCharged",
           count(*) filter (where ${SOLD_OR_REFUNDED})::int as "feeOrders",
           coalesce(sum(o.total) filter (where ${SOLD_OR_REFUNDED}), 0)::float as "feeBase"
    from "order" o, b where o.store_id = ${storeId} and ${local} >= b.cs and ${local} < b.ce`)).rows as
    { gross: number; refunds: number; tax: number; taxUnknown: number; shippingCharged: number; feeOrders: number; feeBase: number }[];

  const items = (await db.execute(sql`
    with b as (${bounds})
    select i.product_woo_id as "wooId", coalesce(max(p.name), max(i.name)) as name,
           sum(i.quantity)::int as items, sum(i.total)::float as revenue,
           sum(i.quantity) filter (where c.purchase_cost is not null)::int as "itemsWithCost",
           sum(i.quantity * c.purchase_cost)::float as purchase, sum(i.quantity * c.shipping_cost)::float as ship
    from order_item i
    join "order" o on o.store_id = i.store_id and o.woo_id = i.order_woo_id
    left join product p on p.store_id = i.store_id and p.woo_id = i.product_woo_id
    left join lateral (select purchase_cost, shipping_cost from product_cost c
                       where c.store_id = i.store_id and c.product_woo_id = i.product_woo_id and c.valid_from <= o.woo_created_at
                       order by c.valid_from desc, c.created_at desc limit 1) c on true, b
    where i.store_id = ${storeId} and ${SOLD} and ${local} >= b.cs and ${local} < b.ce
    group by i.product_woo_id order by revenue desc`)).rows as
    { wooId: number; name: string; items: number; revenue: number; itemsWithCost: number | null; purchase: number | null; ship: number | null }[];

  const purchase = items.reduce((a, x) => a + (x.purchase ?? 0), 0);
  const shippingCost = items.reduce((a, x) => a + (x.ship ?? 0), 0);
  const nItems = items.reduce((a, x) => a + x.items, 0);
  const withCost = items.reduce((a, x) => a + (x.itemsWithCost ?? 0), 0);
  const feeSet = fee.pct !== null || fee.fixed !== null;
  const paymentFees = feeSet ? o.feeBase * ((fee.pct ?? 0) / 100) + o.feeOrders * (fee.fixed ?? 0) : null;
  const netRevenue = o.gross - o.refunds - o.tax;
  const profit = netRevenue - purchase - shippingCost - (paymentFees ?? 0);
  const complete = withCost === nItems && feeSet && o.taxUnknown === 0;
  return {
    gross: o.gross, refunds: o.refunds, tax: o.tax, taxUnknownOrders: o.taxUnknown, netRevenue, shippingCharged: o.shippingCharged,
    purchase, shippingCost, items: nItems, itemsWithCost: withCost, paymentFees, feeOrders: o.feeOrders,
    profit, complete, marginPct: netRevenue > 0 ? (profit / netRevenue) * 100 : null,
    perProduct: items.map((x) => {
      const known = (x.itemsWithCost ?? 0) === x.items;
      const cost = known ? (x.purchase ?? 0) + (x.ship ?? 0) : null;
      return { wooId: x.wooId, name: x.name, items: x.items, revenue: x.revenue, cost, profit: cost === null ? null : x.revenue - cost };
    }),
  };
}
