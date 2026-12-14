import http from "node:http";
import { encrypt, decrypt } from "../src/lib/crypto";
import { normalizeStoreUrl } from "../src/lib/woo/url";
import { testWooConnection } from "../src/lib/woo/client";

let fail = 0;
const t = (name: string, ok: boolean) => { console.log(ok ? "OK  " : "FOUT", name); if (!ok) fail++; };

// versleuteling
const e = encrypt("cs_geheim123"); t("versleuteld lijkt niet op origineel", !e.includes("geheim")); t("ontsleutelen geeft origineel", decrypt(e) === "cs_geheim123");
t("twee keer versleutelen geeft verschillende uitkomst", encrypt("x") !== encrypt("x"));
let tampered = false; try { decrypt(e.slice(0, -2) + "AA"); } catch { tampered = true; } t("geknoeide data wordt geweigerd", tampered);

// URL-controle
t("https-url ok", normalizeStoreUrl("babiesflow.store/").ok);
for (const bad of ["http://babiesflow.store", "https://localhost", "https://127.0.0.1", "https://192.168.1.5", "https://intern", "https://x.internal", "niet een url"])
  t(`geweigerd: ${bad}`, !normalizeStoreUrl(bad).ok);

// verbindingstest tegen nagebootste WooCommerce
const server = http.createServer((req, res) => {
  const auth = req.headers.authorization ?? "";
  const ok = auth === "Basic " + Buffer.from("ck_goed:cs_goed").toString("base64");
  const url = req.url ?? "";
  if (!url.startsWith("/wp-json/wc/v3/")) { res.statusCode = 404; return res.end("{}"); }
  if (!ok) { res.statusCode = 401; return res.end("{}"); }
  if (url.startsWith("/wp-json/wc/v3/coupons")) { res.statusCode = 403; return res.end("{}"); }
  res.setHeader("x-wc-version", "11.3.2"); res.setHeader("content-type", "application/json"); res.end("[]");
}).listen(0);
await new Promise((r) => server.once("listening", r));
const base = `http://127.0.0.1:${(server.address() as import("node:net").AddressInfo).port}`;
const good = await testWooConnection(base, "ck_goed", "cs_goed");
t("goede sleutels: verbonden", good.ok && good.access.orders === "ok" && good.access.products === "ok");
t("coupons zonder toegang wordt gemeld", good.ok && good.access.coupons === "denied");
const bad = await testWooConnection(base, "ck_fout", "cs_fout");
t("foute sleutels: duidelijke melding", !bad.ok && /geweigerd/.test(bad.error));
const down = await testWooConnection("http://127.0.0.1:1", "a", "b");
t("onbereikbaar: duidelijke melding", !down.ok && /verbinding/i.test(down.error));
server.close();
console.log(fail ? `${fail} test(s) mislukt` : "Alle tests geslaagd");
process.exit(fail ? 1 : 0);
