import http from "node:http";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { user, store, wooConnection, product, order, orderItem } from "../src/db/schema";
import { encrypt } from "../src/lib/crypto";
import { syncStore } from "../src/lib/woo/sync";
import { getProductsWithSales } from "../src/lib/store/queries";

let fail = 0;
const t = (n: string, ok: boolean) => { console.log(ok ? "OK  " : "FOUT", n); if (!ok) fail++; };

const products = [
  { id: 1, name: "Warm & Go", sku: "1005010641488800", type: "variable", status: "publish", price: "54.95", variations: [11, 12], images: [{ src: "https://x/y.jpg" }], date_created_gmt: "2026-12-09T19:14:10", date_modified_gmt: "2026-12-09T20:52:30" },
  { id: 2, name: "Warm & Go (oud)", sku: "", type: "simple", status: "draft", price: "54.95", variations: [] },
  { id: 3, name: "Zonder prijs", sku: "Z1", type: "simple", status: "publish", price: "", variations: [] },
];
const orders = [
  { id: 100, number: "100", status: "completed", currency: "EUR", total: "109.90", payment_method: "stripe", date_created_gmt: "2026-12-10T10:00:00", line_items: [{ id: 1, product_id: 1, variation_id: 11, name: "Warm & Go - Roze", quantity: 2, total: "109.90" }] },
  { id: 101, number: "101", status: "cancelled", currency: "EUR", total: "54.95", date_created_gmt: "2026-12-11T10:00:00", line_items: [{ id: 2, product_id: 1, variation_id: 12, name: "Warm & Go - Blauw", quantity: 1, total: "54.95" }] },
  { id: 102, number: "102", status: "processing", currency: "EUR", total: "54.95", date_created_gmt: "2026-12-12T09:30:00", line_items: [{ id: 3, product_id: 1, variation_id: 12, name: "Warm & Go - Blauw", quantity: 1, total: "54.95" }] },
];
const server = http.createServer((req, res) => {
  const u = new URL(req.url!, "http://x"); res.setHeader("content-type", "application/json");
  if (req.headers.authorization !== "Basic " + Buffer.from("ck_t:cs_t").toString("base64")) { res.statusCode = 401; return res.end("{}"); }
  const page = Number(u.searchParams.get("page") ?? 1);
  const data = u.pathname.endsWith("/products") ? products : u.pathname.endsWith("/orders") ? orders : [];
  res.end(JSON.stringify(page === 1 ? data : []));
}).listen(0);
await new Promise((r) => server.once("listening", r));
const base = `http://127.0.0.1:${(server.address() as import("node:net").AddressInfo).port}`;

const uid = "synctest-user", sid = "synctest-store";
await db.delete(user).where(eq(user.id, uid));
await db.insert(user).values({ id: uid, name: "T", email: "synctest@example.invalid", firstName: "T", lastName: "T" });
await db.insert(store).values({ id: sid, userId: uid, name: "Test", url: base, email: "t@example.invalid" });
await db.insert(wooConnection).values({ id: "synctest-conn", storeId: sid, consumerKeyEnc: encrypt("ck_t"), consumerSecretEnc: encrypt("cs_t"), keyHint: "t", status: "connected" });
try {
  const r1 = await syncStore(sid);
  t("synchronisatie gelukt (3 producten, 3 bestellingen)", r1.ok && r1.products === 3 && r1.orders === 3);
  const r2 = await syncStore(sid);
  t("tweede keer geeft geen dubbelen", r2.ok);
  t("3 producten in database", (await db.select().from(product).where(eq(product.storeId, sid))).length === 3);
  t("3 bestellingen in database", (await db.select().from(order).where(eq(order.storeId, sid))).length === 3);
  t("3 orderregels in database", (await db.select().from(orderItem).where(eq(orderItem.storeId, sid))).length === 3);
  const rows = await getProductsWithSales(sid);
  const wg = rows.find((r) => r.wooId === 1)!;
  t("verkocht telt completed+processing, niet cancelled (3 stuks)", wg.sold === 3);
  t("omzet klopt (164,85)", Math.abs(wg.revenue - 164.85) < 0.001);
  t("concept-product staat erbij met status draft", rows.find((r) => r.wooId === 2)?.status === "draft");
  t("product met SKU is vindbaar", (await getProductsWithSales(sid, "10050106")).length === 1);
  t("product zonder prijs heeft geen prijs (niet 0)", rows.find((r) => r.wooId === 3)?.price === null);
  t("variabel product toont 2 varianten", wg.variationCount === 2);
  products.pop(); // product verdwijnt uit WooCommerce
  await syncStore(sid);
  t("verwijderd product verdwijnt ook hier", (await db.select().from(product).where(eq(product.storeId, sid))).length === 2);
} finally {
  await db.delete(user).where(eq(user.id, uid)); // cascade ruimt alles op
  server.close();
}
console.log(fail ? `${fail} mislukt` : "Alle tests geslaagd"); process.exit(fail ? 1 : 0);
