import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { user, store, order } from "../src/db/schema";
import { getCustomerStats, listCustomers, getCustomer } from "../src/lib/customers";

let fail = 0;
const t = (n: string, ok: boolean, x = "") => { console.log(ok ? "OK  " : "FOUT", n, ok ? "" : x); if (!ok) fail++; };
const uid = "custtest-user", sid = "custtest-store";
const day = (d: number) => new Date(Date.now() - d * 86400000);
await db.delete(user).where(eq(user.id, uid));
await db.insert(user).values({ id: uid, name: "T", email: "custtest@example.invalid", firstName: "T", lastName: "T" });
await db.insert(store).values({ id: sid, userId: uid, name: "T", url: "https://t.example.com", email: "t@example.invalid" });
let n = 1;
const add = (email: string | null, name: string | null, status: string, total: string, when: Date) =>
  db.insert(order).values({ id: `${sid}:${n}`, storeId: sid, wooId: n, number: String(n++), status, currency: "EUR", total, customerEmail: email, customerName: name, wooCreatedAt: when });
try {
  await add("Anna@Example.com", "Anna de Vries", "completed", "100.00", day(60));     // terugkerend (hoofdletters in e-mail)
  await add("anna@example.com", "Anna de Vries-Smit", "processing", "50.00", day(2));  // zelfde klant, nieuwere naam
  await add("bas@example.com", "Bas", "completed", "30.00", day(5));                   // nieuw (laatste 30 dagen)
  await add("cor@example.com", "Cor", "cancelled", "999.00", day(1));                  // geannuleerd: geen klant
  await add("dirk@example.com", "Dirk", "pending", "888.00", day(1));                  // onbetaald: geen klant
  await add(null, "Gast", "completed", "20.00", day(3));                               // geen e-mail
  await add("eva@example.com", "Eva", "completed", "10.00", day(90));                  // oud, enkele bestelling
  const s = await getCustomerStats(sid);
  t("3 klanten gaan mee (Anna, Bas, Eva), geannuleerd/onbetaald/zonder e-mail niet", s.total === 3, JSON.stringify(s));
  t("1 nieuwe klant in 30 dagen (Bas)", s.new30 === 1, JSON.stringify(s));
  t("1 terugkerende klant (Anna)", s.returning === 1);
  t("totaal besteed 190 (150+30+10)", Math.abs(s.spent - 190) < 0.01);
  t("1 bestelling zonder e-mail gemeld", s.withoutEmail === 1);
  const all = await listCustomers(sid, {});
  t("standaard gesorteerd op besteding (Anna eerst)", all.rows[0].email === "anna@example.com" && all.rows[0].orders === 2 && Math.abs(all.rows[0].spent - 150) < 0.01);
  t("e-mailadressen met hoofdletters worden samengevoegd", all.rows.filter((r) => r.email.startsWith("anna")).length === 1);
  t("meest recente naam wordt getoond", all.rows[0].name === "Anna de Vries-Smit", String(all.rows[0].name));
  t("zoeken op naam", (await listCustomers(sid, { q: "bas" })).total === 1);
  t("zoeken op e-mail", (await listCustomers(sid, { q: "eva@" })).total === 1);
  t("sorteren op laatste bestelling aflopend (Anna of Bas eerst, Eva laatst)", (await listCustomers(sid, { sort: "last" })).rows.at(-1)!.email === "eva@example.com");
  t("SQL-injectie in zoek/sort doet niets", (await listCustomers(sid, { q: "'; drop table \"order\"; --", sort: "x; drop" })).total === 0 && (await listCustomers(sid, {})).total === 3);
  const c = await getCustomer(sid, all.rows[0].id);
  t("detail: 2 bestellingen van Anna", c?.orderList.length === 2);
  t("detail van andere winkel of onbekend id = null", (await getCustomer("ander", all.rows[0].id)) === null && (await getCustomer(sid, "0".repeat(32))) === null);
} finally { await db.delete(user).where(eq(user.id, uid)); }
console.log(fail ? `${fail} mislukt` : "Alle tests geslaagd"); process.exit(fail ? 1 : 0);
