"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { store, wooConnection } from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import { encrypt, decrypt } from "@/lib/crypto";
import { normalizeStoreUrl } from "@/lib/woo/url";
import { testWooConnection } from "@/lib/woo/client";
import { getStoreForUser, getWooForStore } from "./queries";

export type FormState = { ok: boolean; message?: string; url?: string; fieldErrors?: Record<string, string> } | null;

async function userId() {
  const s = await getSession();
  if (!s) throw new Error("Niet ingelogd");
  return s.user.id;
}

const storeSchema = z.object({
  name: z.string().trim().min(2, "Vul de naam van je webshop in.").max(80),
  url: z.string().trim().min(3, "Vul het webadres in."),
  email: z.string().trim().email("Dit is geen geldig e-mailadres."),
  currency: z.enum(["EUR", "GBP", "USD"]),
  country: z.string().trim().length(2),
});

export async function saveStore(_: FormState, form: FormData): Promise<FormState> {
  const uid = await userId();
  const parsed = storeSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { ok: false, fieldErrors };
  }
  const u = normalizeStoreUrl(parsed.data.url);
  if (!u.ok) return { ok: false, fieldErrors: { url: u.error } };

  const existing = await getStoreForUser(uid);
  const values = { name: parsed.data.name, url: u.url, email: parsed.data.email, currency: parsed.data.currency, country: parsed.data.country, platform: "woocommerce", updatedAt: new Date() };
  if (existing) await db.update(store).set(values).where(eq(store.id, existing.id));
  else await db.insert(store).values({ id: randomUUID(), userId: uid, ...values });
  revalidatePath("/", "layout");
  return { ok: true, url: u.url };
}

const wooSchema = z.object({
  key: z.string().trim().regex(/^ck_[A-Za-z0-9]{20,}$/, "Een Consumer Key begint met ck_."),
  secret: z.string().trim().regex(/^cs_[A-Za-z0-9]{20,}$/, "Een Consumer Secret begint met cs_."),
});

export async function connectWoo(_: FormState, form: FormData): Promise<FormState> {
  const uid = await userId();
  const s = await getStoreForUser(uid);
  if (!s) return { ok: false, message: "Vul eerst de gegevens van je webshop in." };
  const parsed = wooSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { ok: false, fieldErrors };
  }
  const { key, secret } = parsed.data;
  const result = await testWooConnection(s.url, key, secret);
  // Bij een mislukte test slaan we niets op: er blijft geen kapotte koppeling achter.
  if (!result.ok) return { ok: false, message: result.error };

  const row = {
    consumerKeyEnc: encrypt(key), consumerSecretEnc: encrypt(secret), keyHint: key.slice(-4),
    status: "connected", access: JSON.stringify(result.access), lastTestedAt: new Date(), lastError: null, updatedAt: new Date(),
  };
  const existing = await getWooForStore(s.id);
  if (existing) await db.update(wooConnection).set(row).where(eq(wooConnection.id, existing.id));
  else await db.insert(wooConnection).values({ id: randomUUID(), storeId: s.id, ...row });
  revalidatePath("/", "layout");
  return { ok: true, message: "Verbonden met WooCommerce." };
}

/** Test een bestaande koppeling opnieuw (alleen lezen). */
export async function retestWoo(): Promise<FormState> {
  const uid = await userId();
  const s = await getStoreForUser(uid);
  const w = s && (await getWooForStore(s.id));
  if (!s || !w) return { ok: false, message: "Er is geen koppeling." };
  const r = await testWooConnection(s.url, decrypt(w.consumerKeyEnc), decrypt(w.consumerSecretEnc));
  await db.update(wooConnection).set(r.ok
    ? { status: "connected", access: JSON.stringify(r.access), lastTestedAt: new Date(), lastError: null, updatedAt: new Date() }
    : { status: "error", lastTestedAt: new Date(), lastError: r.error, updatedAt: new Date() }).where(eq(wooConnection.id, w.id));
  revalidatePath("/", "layout");
  return r.ok ? { ok: true, message: "Verbinding werkt." } : { ok: false, message: r.error };
}

export async function disconnectWoo(): Promise<FormState> {
  const uid = await userId();
  const s = await getStoreForUser(uid);
  if (!s) return { ok: false };
  await db.delete(wooConnection).where(eq(wooConnection.storeId, s.id)); // sleutels worden gewist
  revalidatePath("/", "layout");
  return { ok: true, message: "Koppeling verbroken. De sleutels zijn verwijderd." };
}

export async function syncNow(): Promise<FormState> {
  const uid = await userId();
  const s = await getStoreForUser(uid);
  const w = s && (await getWooForStore(s.id));
  if (!s || !w) return { ok: false, message: "Koppel eerst WooCommerce." };
  const { syncStore } = await import("@/lib/woo/sync");
  const r = await syncStore(s.id);
  revalidatePath("/", "layout");
  return r.ok
    ? { ok: true, message: `Gelukt: ${r.products} producten en ${r.orders} bestellingen opgehaald.` }
    : { ok: false, message: `Synchroniseren mislukt: ${r.error}` };
}

/** Maakt een nieuw webhook-geheim. Wordt één keer getoond; daarna alleen versleuteld bewaard. */
export async function createWebhookSecret(): Promise<FormState & { secret?: string }> {
  const uid = await userId();
  const s = await getStoreForUser(uid);
  const w = s && (await getWooForStore(s.id));
  if (!s || !w) return { ok: false, message: "Koppel eerst WooCommerce." };
  const { randomBytes } = await import("node:crypto");
  const secret = randomBytes(24).toString("base64url");
  await db.update(wooConnection).set({ webhookSecretEnc: encrypt(secret), updatedAt: new Date() }).where(eq(wooConnection.id, w.id));
  revalidatePath("/", "layout");
  return { ok: true, secret };
}
