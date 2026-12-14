import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { webhookEvent, wooConnection } from "@/db/schema";
import { decrypt } from "@/lib/crypto";
import { deleteOrder, deleteProduct, upsertOrders, upsertProducts, type WooOrder, type WooProduct } from "./sync";

export function verifySignature(rawBody: string, signature: string | null, secret: string) {
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest();
  let given: Buffer;
  try { given = Buffer.from(signature, "base64"); } catch { return false; }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function mark(storeId: string, kind: "ping" | "rejected", error?: string) {
  const id = `${storeId}:${kind}-last`;
  await db.insert(webhookEvent).values({ id, storeId, topic: kind, status: kind, error: error ?? null })
    .onConflictDoUpdate({ target: webhookEvent.id, set: { receivedAt: new Date(), error: error ?? null } });
}

export type WebhookResult = { status: number; body: string };

/** Verwerkt één WooCommerce-webhook. Geen geheimen of klantgegevens in logs. */
export async function handleWooWebhook(storeId: string, rawBody: string, h: Headers): Promise<WebhookResult> {
  const [conn] = await db.select().from(wooConnection).where(eq(wooConnection.storeId, storeId));
  if (!conn?.webhookSecretEnc) return { status: 404, body: "onbekend" };

  // WooCommerce stuurt bij het aanmaken een 'ping' (webhook_id=…) om het adres te controleren.
  if (!h.get("x-wc-webhook-topic") && /^webhook_id=\d+$/.test(rawBody.trim())) { await mark(storeId, "ping"); return { status: 200, body: "ok" }; }

  if (!verifySignature(rawBody, h.get("x-wc-webhook-signature"), decrypt(conn.webhookSecretEnc))) {
    await mark(storeId, "rejected", "De handtekening klopt niet. Controleer of het geheim in WooCommerce hetzelfde is.");
    return { status: 401, body: "ongeldige handtekening" };
  }

  const topic = h.get("x-wc-webhook-topic") ?? "";
  const delivery = h.get("x-wc-webhook-delivery-id") ?? "";
  let payload: { id?: number } & Record<string, unknown>;
  try { payload = JSON.parse(rawBody); } catch { return { status: 400, body: "geen json" }; }
  const id = typeof payload.id === "number" ? payload.id : null;
  const eventId = `${storeId}:${delivery || `${topic}:${id}:${h.get("x-wc-webhook-id")}:${rawBody.length}`}`;

  // Idempotent: dezelfde levering nog eens? Dan niets opnieuw doen.
  const inserted = await db.insert(webhookEvent).values({ id: eventId, storeId, topic, resourceId: id, status: "processing" })
    .onConflictDoNothing().returning({ id: webhookEvent.id });
  if (inserted.length === 0) return { status: 200, body: "al verwerkt" };

  try {
    if (!id) throw new Error("geen id in bericht");
    if (topic === "order.created" || topic === "order.updated" || topic === "order.restored") await upsertOrders(storeId, [payload as unknown as WooOrder]);
    else if (topic === "order.deleted") await deleteOrder(storeId, id);
    else if (topic === "product.created" || topic === "product.updated" || topic === "product.restored") await upsertProducts(storeId, [payload as unknown as WooProduct]);
    else if (topic === "product.deleted") await deleteProduct(storeId, id);
    else {
      await db.update(webhookEvent).set({ status: "ignored" }).where(eq(webhookEvent.id, eventId));
      return { status: 200, body: "genegeerd" };
    }
    await db.update(webhookEvent).set({ status: "processed" }).where(eq(webhookEvent.id, eventId));
    return { status: 200, body: "ok" };
  } catch (e) {
    const msg = e instanceof Error ? e.message.slice(0, 300) : "onbekende fout";
    await db.update(webhookEvent).set({ status: "failed", error: msg }).where(eq(webhookEvent.id, eventId));
    // Verwijder het record niet: zo blijft de fout zichtbaar. Een nieuwe levering heeft een nieuw delivery-id.
    return { status: 500, body: "verwerken mislukt" };
  }
}
