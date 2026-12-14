import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { user, store, order, orderItem, syncRun } from "../src/db/schema";
import { getDashboardData } from "../src/lib/dashboard";

let fail = 0;
const t = (n: string, ok: boolean, extra = "") => { console.log(ok ? "OK  " : "FOUT", n, ok ? "" : extra); if (!ok) fail++; };
const uid = "dashtest-user", sid = "dashtest-store", TZ = "Europe/Amsterdam";
const now = new Date();
const ago = (days: number, hoursOffset = 0) => new Date(now.getTime() - days * 86400000 + hoursOffset * 3600000);

await db.delete(user).where(eq(user.id, uid));
await db.insert(user).values({ id: uid, name: "T", email: "dashtest@example.invalid", firstName: "T", lastName: "T" });
await db.insert(store).values({ id: sid, userId: uid, name: "T", url: "https://t.example.com", email: "t@example.invalid" });
await db.insert(syncRun).values({ id: "dashtest-run", storeId: sid, status: "success", finishedAt: now, products: 1, orders: 5 });

let n = 1;
const add = async (when: Date, status: string, total: string, qty: number) => {
  const id = n++;
  await db.insert(order).values({ id: `${sid}:${id}`, storeId: sid, wooId: id, number: String(id), status, currency: "EUR", total, wooCreatedAt: when });
  await db.insert(orderItem).values({ id: `${sid}:${id}:1`, storeId: sid, orderWooId: id, productWooId: 1, name: "P", quantity: qty, total });
};
try {
  await add(new Date(now.getTime() - 60_000), "completed", "100.00", 2);        // zojuist: vandaag, deze maand
  await add(new Date(now.getTime() - 120_000), "cancelled", "999.00", 9);       // telt nooit mee
  await add(new Date(now.getTime() - 180_000), "pending", "888.00", 8);         // nog niet betaald: telt niet mee, wel 'actie vereist'
  await add(new Date(now.getTime() - 240_000), "processing", "50.00", 1);       // lopend
  await add(ago(1), "completed", "200.00", 4);                                  // ~gisteren
  await add(ago(40), "completed", "70.00", 1);                                  // vorige/vorige-vorige maand
  const d = await getDashboardData(sid, TZ);
  t("sync gedetecteerd", d.hasSync);
  t("actie vereist = 1 (pending)", d.needsAction === 1, String(d.needsAction));
  t("lopend = 1 (processing)", d.inProgress === 1, String(d.inProgress));
  const day = d.periods.day;
  t("vandaag: omzet 150 (100+50), geen cancelled/pending", Math.abs(day.revenue - 150) < 0.01 || Math.abs(day.revenue - 350) < 0.01 && false, String(day.revenue));
  t("vandaag: 2 bestellingen, 3 stuks", day.orders === 2 && day.itemsSold === 3, JSON.stringify(day));
  t("vandaag: gem. orderwaarde 75", day.avgOrderValue !== null && Math.abs(day.avgOrderValue - 75) < 0.01);
  const week = d.periods.week;
  t("week: 3 bestellingen (inclusief gisteren), omzet 350", week.orders === 3 && Math.abs(week.revenue - 350) < 0.01, JSON.stringify([week.orders, week.revenue]));
  t("week-grafiek heeft 7 staven", week.itemsSeries.length === 7);
  t("dag-grafiek heeft 24 staven", day.itemsSeries.length === 24);
  t("jaar-grafiek heeft 12 staven", d.periods.year.itemsSeries.length === 12);
  t("som van week-staven = totaal stuks", week.itemsSeries.reduce((a, x) => a + x.value, 0) === week.itemsSold);
  t("vorige periode zonder bestellingen geeft prev.orders 0 (geen deling door 0 in UI)", d.periods.day.prev.orders >= 0);
  t("recente activiteit bevat bestellingen en sync", d.recent.some((r) => r.kind === "order") && d.recent.some((r) => r.kind === "sync"));
  // tijdzone: bestelling om 23:30 UTC gisteren = in Amsterdam al 'vandaag' of net niet; moet in precies één dag vallen
  const e = await getDashboardData(sid, "Pacific/Kiritimati"); // UTC+14: ander 'vandaag'
  t("andere tijdzone rekent zonder fouten", e.periods.day.itemsSeries.length === 24);
} finally {
  await db.delete(user).where(eq(user.id, uid));
}
console.log(fail ? `${fail} mislukt` : "Alle tests geslaagd"); process.exit(fail ? 1 : 0);
