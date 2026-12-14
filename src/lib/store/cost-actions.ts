"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { product, productCost, store } from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import { getStoreForUser } from "./queries";

export type CostState = { ok: boolean; message?: string; savedAt?: string } | null;

// Accepteert "12,50", "12.50", "€ 12,50". Leeg = 0 voor verzending.
const money = z.string().trim().transform((v) => v.replace(/[€\s]/g, "").replace(",", ".")).pipe(z.string().regex(/^\d{1,6}(\.\d{1,2})?$/, "Gebruik een bedrag, bijvoorbeeld 12,50"));

async function currentStore() {
  const s = await getSession();
  if (!s) throw new Error("Niet ingelogd");
  const st = await getStoreForUser(s.user.id);
  if (!st) throw new Error("Geen webshop");
  return st;
}

/**
 * Slaat inkoop- en verzendkosten van een product op.
 * - Eerste keer: geldt ook voor alle eerdere bestellingen.
 * - Later wijzigen: geldt vanaf nu; oude bestellingen houden hun kosten.
 * - Wijziging binnen 15 minuten na de vorige: wordt gezien als correctie van een typfout en overschrijft die.
 */
export async function saveProductCost(_: CostState, form: FormData): Promise<CostState> {
  const st = await currentStore();
  const wooId = Number(form.get("wooId"));
  const p = z.object({ purchase: money, shipping: z.union([z.literal(""), money]) }).safeParse({ purchase: form.get("purchase") ?? "", shipping: form.get("shipping") ?? "" });
  if (!Number.isInteger(wooId) || !p.success) return { ok: false, message: p.success ? "Onbekend product." : p.error.issues[0].message };
  const [prod] = await db.select({ id: product.id }).from(product).where(and(eq(product.storeId, st.id), eq(product.wooId, wooId)));
  if (!prod) return { ok: false, message: "Onbekend product." };

  const purchase = p.data.purchase, shipping = p.data.shipping === "" ? "0" : p.data.shipping;
  const [last] = await db.select().from(productCost).where(and(eq(productCost.storeId, st.id), eq(productCost.productWooId, wooId))).orderBy(desc(productCost.validFrom), desc(productCost.createdAt)).limit(1);
  if (last && Number(last.purchaseCost) === Number(purchase) && Number(last.shippingCost) === Number(shipping)) return { ok: true, message: "Al opgeslagen.", savedAt: new Date().toISOString() };
  if (last && Date.now() - last.createdAt.getTime() < 15 * 60_000) {
    await db.update(productCost).set({ purchaseCost: purchase, shippingCost: shipping, createdAt: new Date() }).where(eq(productCost.id, last.id));
  } else {
    await db.insert(productCost).values({ id: randomUUID(), storeId: st.id, productWooId: wooId, purchaseCost: purchase, shippingCost: shipping, validFrom: last ? new Date() : new Date(0) });
  }
  revalidatePath("/financials");
  return { ok: true, message: last ? "Opgeslagen. Geldt voor nieuwe bestellingen." : "Opgeslagen. Geldt ook voor eerdere bestellingen.", savedAt: new Date().toISOString() };
}

export async function savePaymentFees(_: CostState, form: FormData): Promise<CostState> {
  const st = await currentStore();
  const pct = String(form.get("pct") ?? "").trim().replace(",", ".");
  const fixed = String(form.get("fixed") ?? "").trim().replace(/[€\s]/g, "").replace(",", ".");
  const okPct = pct === "" || (/^\d{1,2}(\.\d{1,3})?$/.test(pct) && Number(pct) < 20);
  const okFixed = fixed === "" || /^\d{1,3}(\.\d{1,2})?$/.test(fixed);
  if (!okPct || !okFixed) return { ok: false, message: "Vul een percentage (bijv. 1,5) en/of vast bedrag (bijv. 0,25) in." };
  await db.update(store).set({ paymentFeePct: pct === "" ? null : pct, paymentFeeFixed: fixed === "" ? null : fixed, updatedAt: new Date() }).where(eq(store.id, st.id));
  revalidatePath("/financials");
  return { ok: true, message: "Opgeslagen. Wordt automatisch op elke bestelling toegepast.", savedAt: new Date().toISOString() };
}
