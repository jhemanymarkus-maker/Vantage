import { createHmac, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { user, store, wooConnection, order, orderItem, product, webhookEvent } from "../src/db/schema";
import { encrypt } from "../src/lib/crypto";

let fail = 0;
const t = (n: string, ok: boolean, x = "") => { console.log(ok ? "OK  " : "FOUT", n, ok ? "" : x); if (!ok) fail++; };
const uid = "whtest-user", sid = randomUUID(), SECRET = "test-geheim-123";
const url = `http://localhost:3000/api/webhooks/woocommerce/${sid}`;
const sign = (b: string, s = SECRET) => createHmac("sha256", s).update(b).digest("base64");
const send = (topic: string | null, body: string, opts: { delivery?: string; sig?: string } = {}) => fetch(url, {
  method: "POST", body, headers: { "content-type": "application/json",
    ...(topic ? { "x-wc-webhook-topic": topic, "x-wc-webhook-delivery-id": opts.delivery ?? randomUUID(), "x-wc-webhook-id": "7" } : {}),
    "x-wc-webhook-signature": opts.sig ?? sign(body) },
});

await db.delete(user).where(eq(user.id, uid));
await db.insert(user).values({ id: uid, name: "T", email: "whtest@example.invalid", firstName: "T", lastName: "T" });
await db.insert(store).values({ id: sid, userId: uid, name: "T", url: "https://t.example.com", email: "t@example.invalid" });
await db.insert(wooConnection).values({ id: randomUUID(), storeId: sid, consumerKeyEnc: encrypt("ck_x"), consumerSecretEnc: encrypt("cs_x"), keyHint: "x", status: "connected", webhookSecretEnc: encrypt(SECRET) });
try {
  t("ping van WooCommerce krijgt 200", (await fetch(url, { method: "POST", body: "webhook_id=7", headers: { "content-type": "application/x-www-form-urlencoded" } })).status === 200);
  const ord = JSON.stringify({ id: 500, number: "500", status: "processing", currency: "EUR", total: "54.95", date_created_gmt: new Date().toISOString().slice(0, 19), line_items: [{ id: 1, product_id: 11432, variation_id: 0, name: "Warm & Go", quantity: 1, total: "54.95" }] });
  t("foute handtekening wordt geweigerd (401)", (await send("order.created", ord, { sig: sign(ord, "verkeerd") })).status === 401);
  t("geen handtekening wordt geweigerd (401)", (await send("order.created", ord, { sig: "" })).status === 401);
  t("nog niets opgeslagen na geweigerde berichten", (await db.select().from(order).where(eq(order.storeId, sid))).length === 0);
  const d1 = randomUUID();
  t("geldige nieuwe bestelling: 200", (await send("order.created", ord, { delivery: d1 })).status === 200);
  t("bestelling staat in database", (await db.select().from(order).where(eq(order.storeId, sid))).length === 1);
  t("orderregel staat in database", (await db.select().from(orderItem).where(eq(orderItem.storeId, sid))).length === 1);
  t("zelfde levering nog eens: geen dubbele verwerking", (await (await send("order.created", ord, { delivery: d1 })).text()) === "al verwerkt");
  const upd = JSON.stringify({ ...JSON.parse(ord), status: "completed" });
  await send("order.updated", upd);
  t("statuswijziging verwerkt (completed)", (await db.select().from(order).where(eq(order.storeId, sid)))[0]?.status === "completed");
  t("nog steeds 1 bestelling, 1 orderregel", (await db.select().from(order).where(eq(order.storeId, sid))).length === 1 && (await db.select().from(orderItem).where(eq(orderItem.storeId, sid))).length === 1);
  const prod = JSON.stringify({ id: 11432, name: "BabiesFlow Warm & Go", sku: "1005010641488800", type: "variable", status: "publish", price: "54.95", variations: [1, 2] });
  t("product bijgewerkt: 200", (await send("product.updated", prod)).status === 200);
  t("product staat in database", (await db.select().from(product).where(eq(product.storeId, sid)))[0]?.sku === "1005010641488800");
  await send("product.deleted", JSON.stringify({ id: 11432 }));
  t("product verwijderd", (await db.select().from(product).where(eq(product.storeId, sid))).length === 0);
  t("onbekend onderwerp wordt genegeerd met 200", (await (await send("coupon.created", JSON.stringify({ id: 9 }))).text()) === "genegeerd");
  t("onbekende winkel geeft 404", (await fetch(url.replace(sid, randomUUID()), { method: "POST", body: ord })).status === 404);
  const ev = await db.select().from(webhookEvent).where(eq(webhookEvent.storeId, sid));
  t("elke levering vastgelegd (5) plus testbericht en geweigerd (7)", ev.length === 7, String(ev.length));
} finally {
  await db.delete(user).where(eq(user.id, uid));
}
console.log(fail ? `${fail} mislukt` : "Alle tests geslaagd"); process.exit(fail ? 1 : 0);
