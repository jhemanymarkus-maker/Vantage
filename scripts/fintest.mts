import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { user, store, order, orderItem, product, productCost } from "../src/db/schema";
import { getFinancials, getProductCosts } from "../src/lib/financials";

let fail = 0;
const t = (n: string, ok: boolean, x = "") => { console.log(ok ? "OK  " : "FOUT", n, ok ? "" : x); if (!ok) fail++; };
const near = (a: number, b: number) => Math.abs(a - b) < 0.005;
const uid = "fintest-user", sid = "fintest-store";
await db.delete(user).where(eq(user.id, uid));
await db.insert(user).values({ id: uid, name: "T", email: "fintest@example.invalid", firstName: "T", lastName: "T" });
await db.insert(store).values({ id: sid, userId: uid, name: "T", url: "https://t.example.com", email: "t@example.invalid" });
await db.insert(product).values([{ id: `${sid}:1`, storeId: sid, wooId: 1, name: "Warm & Go", status: "publish", price: "54.95" }, { id: `${sid}:2`, storeId: sid, wooId: 2, name: "Ander", status: "publish", price: "20.00" }]);
let n = 1;
const add = async (daysAgo: number, status: string, total: number, tax: number | null, qty: number, pid = 1, refund = 0) => {
  const id = n++;
  await db.insert(order).values({ id: `${sid}:${id}`, storeId: sid, wooId: id, number: String(id), status, currency: "EUR", total: total.toFixed(2), totalTax: tax === null ? null : tax.toFixed(2), shippingTotal: "0", refundTotal: refund.toFixed(2), wooCreatedAt: new Date(Date.now() - daysAgo * 86400000) });
  await db.insert(orderItem).values({ id: `${sid}:${id}:1`, storeId: sid, orderWooId: id, productWooId: pid, name: "x", quantity: qty, total: total.toFixed(2) });
};
try {
  // kosten: eerste invoer geldt ook voor het verleden (1970); latere wijziging 5 dagen geleden
  await db.insert(productCost).values({ id: "c1", storeId: sid, productWooId: 1, purchaseCost: "20.00", shippingCost: "2.00", validFrom: new Date(0) });
  await db.insert(productCost).values({ id: "c2", storeId: sid, productWooId: 1, purchaseCost: "25.00", shippingCost: "2.00", validFrom: new Date(Date.now() - 5 * 86400000) });
  await add(10, "completed", 121, 21, 2);          // oude kosten: 2 × 22 = 44
  await add(1, "completed", 60.5, 10.5, 1);        // nieuwe kosten: 1 × 27 = 27
  await add(2, "refunded", 50, 8.68, 1, 1, 50);    // volledig terugbetaald: telt in bruto + terugbetaling, geen btw, geen inkoop
  await add(3, "completed", 20, 3.47, 1, 2);       // product zonder kosten
  await add(3, "cancelled", 999, 0, 5);            // telt nergens mee
  const f0 = await getFinancials(sid, "Europe/Amsterdam", "30d", { pct: null, fixed: null });
  t("bruto = 121+60,5+50+20 = 251,5", near(f0.gross, 251.5), String(f0.gross));
  t("terugbetalingen = 50", near(f0.refunds, 50));
  t("btw = 21+10,5+3,47 (niet van terugbetaalde)", near(f0.tax, 34.97), String(f0.tax));
  t("netto omzet = 251,5 − 50 − 34,97 = 166,53", near(f0.netRevenue, 166.53), String(f0.netRevenue));
  t("inkoop: oude bestelling oude prijs, nieuwe bestelling nieuwe prijs (40+25)", near(f0.purchase, 65), String(f0.purchase));
  t("verzendkosten 3 × 2 = 6", near(f0.shippingCost, 6));
  t("4 stuks verkocht, 3 met kosten", f0.items === 4 && f0.itemsWithCost === 3, `${f0.items}/${f0.itemsWithCost}`);
  t("zonder betaalkosten: onvolledig", f0.paymentFees === null && !f0.complete);
  t("winst = 166,53 − 65 − 6 = 95,53", near(f0.profit, 95.53), String(f0.profit));
  t("winst per product: Ander heeft 'kosten onbekend'", f0.perProduct.find((p) => p.wooId === 2)?.profit === null);
  const f1 = await getFinancials(sid, "Europe/Amsterdam", "30d", { pct: 1.5, fixed: 0.25 });
  t("betaalkosten = 1,5% van 251,5 + 4 × 0,25 = 4,7725", near(f1.paymentFees!, 4.7725), String(f1.paymentFees));
  await db.insert(productCost).values({ id: "c3", storeId: sid, productWooId: 2, purchaseCost: "8.00", shippingCost: "0", validFrom: new Date(0) });
  const f2 = await getFinancials(sid, "Europe/Amsterdam", "30d", { pct: 1.5, fixed: 0.25 });
  t("met alle kosten: volledig", f2.complete && f2.itemsWithCost === 4);
  const pc = await getProductCosts(sid);
  t("huidige kosten = laatst opgeslagen (25)", pc.find((p) => p.wooId === 1)?.purchaseCost === 25 && pc.find((p) => p.wooId === 1)?.changes === 2);
  const f7 = await getFinancials(sid, "Europe/Amsterdam", "7d", { pct: null, fixed: null });
  t("7 dagen: bestelling van 10 dagen geleden telt niet", near(f7.gross, 130.5), String(f7.gross));
} finally { await db.delete(user).where(eq(user.id, uid)); }
console.log(fail ? `${fail} mislukt` : "Alle tests geslaagd"); process.exit(fail ? 1 : 0);
