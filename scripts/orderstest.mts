import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { user, store, order, orderItem } from "../src/db/schema";
import { listOrders, countByFilter, getOrder, PAGE_SIZE } from "../src/lib/orders";

let fail = 0;
const t = (n: string, ok: boolean, x = "") => { console.log(ok ? "OK  " : "FOUT", n, ok ? "" : x); if (!ok) fail++; };
const uid = "ordtest-user", sid = "ordtest-store";
await db.delete(user).where(eq(user.id, uid));
await db.insert(user).values({ id: uid, name: "T", email: "ordtest@example.invalid", firstName: "T", lastName: "T" });
await db.insert(store).values({ id: sid, userId: uid, name: "T", url: "https://t.example.com", email: "t@example.invalid" });
const statuses = ["completed", "processing", "pending", "cancelled", "refunded", "on-hold", "failed"];
try {
  for (let i = 1; i <= 30; i++) {
    const status = statuses[i % statuses.length];
    await db.insert(order).values({ id: `${sid}:${i}`, storeId: sid, wooId: i, number: String(1000 + i), status, currency: "EUR", total: String(i * 10), paymentMethod: "stripe",
      customerName: i === 5 ? "Anna de Vries" : `Klant ${i}`, customerEmail: i === 5 ? "anna@example.com" : `k${i}@example.com`, wooCreatedAt: new Date(Date.UTC(2026, 11, 1, 12, i)) });
    await db.insert(orderItem).values({ id: `${sid}:${i}:1`, storeId: sid, orderWooId: i, productWooId: 1, name: i === 7 ? "Warm & Go" : "Ander product", sku: i === 7 ? "SKU777" : "", quantity: 2, total: String(i * 10) });
  }
  const all = await listOrders(sid, {});
  t("30 bestellingen, 2 pagina's van 25", all.total === 30 && all.pages === 2 && all.rows.length === PAGE_SIZE);
  t("pagina 2 heeft de rest (5)", (await listOrders(sid, { page: 2 })).rows.length === 5);
  t("standaard nieuwste eerst", all.rows[0].number === "1030");
  t("sorteren op totaal oplopend", (await listOrders(sid, { sort: "total", dir: "asc" })).rows[0].number === "1001");
  const actie = await listOrders(sid, { filter: "actie" });
  t("filter 'actie' toont alleen pending/on-hold/failed", actie.rows.length > 0 && actie.rows.every((r) => ["pending", "on-hold", "failed"].includes(r.status)));
  t("filter 'gesloten' toont alleen cancelled/refunded", (await listOrders(sid, { filter: "gesloten" })).rows.every((r) => ["cancelled", "refunded"].includes(r.status)));
  t("zoeken op klantnaam", (await listOrders(sid, { q: "anna" })).rows.map((r) => r.number).join() === "1005");
  t("zoeken op e-mail", (await listOrders(sid, { q: "anna@example" })).total === 1);
  t("zoeken op ordernummer", (await listOrders(sid, { q: "1012" })).rows[0]?.number === "1012");
  t("zoeken op productnaam", (await listOrders(sid, { q: "Warm" })).rows.map((r) => r.number).join() === "1007");
  t("zoeken op SKU", (await listOrders(sid, { q: "SKU777" })).total === 1);
  t("zoeken combineren met filter", (await listOrders(sid, { q: "klant", filter: "afgerond" })).rows.every((r) => r.status === "completed"));
  t("SQL-injectie in zoekveld doet niets", (await listOrders(sid, { q: "'; drop table \"order\"; --" })).total === 0 && (await listOrders(sid, {})).total === 30);
  t("ongeldige sortering/filter valt terug op standaard", (await listOrders(sid, { sort: "bestaatniet; drop", filter: "x", dir: "x" })).total === 30);
  const c = await countByFilter(sid);
  t("tellers kloppen (alle = 30, som van deelfilters = 30)", c.alle === 30 && c.actie + c.lopend + c.afgerond + c.gesloten === 30, JSON.stringify(c));
  const d = await getOrder(sid, 7);
  t("detail: producten, klant en totaal", d?.items.length === 1 && d.items[0].sku === "SKU777" && d.total === "70.00", JSON.stringify(d));
  t("detail van andere winkel/onbekend = null", (await getOrder("ander", 7)) === null && (await getOrder(sid, 9999)) === null);
} finally {
  await db.delete(user).where(eq(user.id, uid));
}
console.log(fail ? `${fail} mislukt` : "Alle tests geslaagd"); process.exit(fail ? 1 : 0);
