import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { user, store, order, orderItem, product } from "../src/db/schema";
import { getAnalytics } from "../src/lib/analytics";

let fail = 0;
const t = (n: string, ok: boolean, x = "") => { console.log(ok ? "OK  " : "FOUT", n, ok ? "" : x); if (!ok) fail++; };
const uid = "anatest-user", sid = "anatest-store";
await db.delete(user).where(eq(user.id, uid));
await db.insert(user).values({ id: uid, name: "T", email: "anatest@example.invalid", firstName: "T", lastName: "T" });
await db.insert(store).values({ id: sid, userId: uid, name: "T", url: "https://t.example.com", email: "t@example.invalid" });
await db.insert(product).values({ id: `${sid}:1`, storeId: sid, wooId: 1, name: "Warm & Go", status: "publish" });
let n = 1;
const add = async (daysAgo: number, status: string, total: number, qty: number, pid = 1, email = "a@x.nl") => {
  const id = n++;
  await db.insert(order).values({ id: `${sid}:${id}`, storeId: sid, wooId: id, number: String(id), status, currency: "EUR", total: total.toFixed(2), customerEmail: email, wooCreatedAt: new Date(Date.now() - daysAgo * 86400000 - 60000) });
  await db.insert(orderItem).values({ id: `${sid}:${id}:1`, storeId: sid, orderWooId: id, productWooId: pid, name: pid === 1 ? "Warm & Go" : "Ander", quantity: qty, total: total.toFixed(2) });
};
try {
  await add(0, "completed", 100, 2);                // huidige 7 dagen
  await add(3, "processing", 50, 1, 2, "b@x.nl");   // huidige 7 dagen, ander product
  await add(3, "cancelled", 999, 9);                // telt niet
  await add(10, "completed", 40, 1);                // vorige 7 dagen
  await add(45, "completed", 70, 1, 1, "c@x.nl");   // binnen 90 dagen, buiten 30
  const a7 = await getAnalytics(sid, "Europe/Amsterdam", "7d");
  t("7d: omzet 150, 2 bestellingen, 3 stuks, 2 klanten", a7.cur.revenue === 150 && a7.cur.orders === 2 && a7.cur.items === 3 && a7.cur.customers === 2, JSON.stringify(a7.cur));
  t("7d vorige periode: 40, 1 bestelling", a7.prev.revenue === 40 && a7.prev.orders === 1, JSON.stringify(a7.prev));
  t("7d: 7 dagstaven, som = 150", a7.series.length === 7 && a7.series.reduce((s, x) => s + x.revenue, 0) === 150, String(a7.series.length));
  t("7d: product-ranking (Warm & Go 100, 66,7%)", a7.products[0].name === "Warm & Go" && a7.products[0].revenue === 100 && Math.abs(a7.products[0].share - 2 / 3) < 0.001, JSON.stringify(a7.products[0]));
  t("7d: weekdagen 7 stuks, som orders = 2", a7.weekdays.length === 7 && a7.weekdays.reduce((s, x) => s + x.orders, 0) === 2);
  t("7d: statusverdeling bevat ook geannuleerd", a7.statuses.some((s) => s.status === "cancelled"));
  const a30 = await getAnalytics(sid, "Europe/Amsterdam", "30d");
  t("30d: 190 omzet (zonder dag 45)", a30.cur.revenue === 190 && a30.series.length === 30, JSON.stringify(a30.cur));
  const a90 = await getAnalytics(sid, "Europe/Amsterdam", "90d");
  t("90d: 260 omzet", a90.cur.revenue === 260);
  const m = await getAnalytics(sid, "Europe/Amsterdam", "12m");
  t("12m: 12 maandstaven, maandbucket", m.series.length === 12 && m.bucket === "month" && m.cur.revenue === 260);
  t("ongeldige periode valt terug op 30d", (await getAnalytics(sid, "Europe/Amsterdam", "x; drop")).range === "30d");
  t("ongeldige tijdzone geeft geen fout", (await getAnalytics(sid, "Niet/Bestaand'; drop", "7d")).cur.orders === 2);
} finally { await db.delete(user).where(eq(user.id, uid)); }
console.log(fail ? `${fail} mislukt` : "Alle tests geslaagd"); process.exit(fail ? 1 : 0);
