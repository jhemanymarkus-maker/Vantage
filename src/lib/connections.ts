import "server-only";
import { requireSession } from "@/lib/auth/session";
import { getLastSync, getStoreForUser, getWooForStore } from "@/lib/store/queries";

export type ConnectionState = "connected" | "not_configured" | "error";

export type ConnectionInfo = {
  key: "woocommerce";
  name: string;
  state: ConnectionState;
  lastSync: Date | null;
  detail: string;
};

/** Echte status uit de database. Nooit "verbonden" zonder geslaagde test (CLAUDE.md §6.4, §19). */
export async function getWooCommerceConnection(): Promise<ConnectionInfo> {
  const { user } = await requireSession();
  const s = await getStoreForUser(user.id);
  const w = s ? await getWooForStore(s.id) : null;
  if (!w) return { key: "woocommerce", name: "WooCommerce", state: "not_configured", lastSync: null, detail: "Koppel WooCommerce met je API-sleutels in Settings." };
  if (w.status === "error") return { key: "woocommerce", name: "WooCommerce", state: "error", lastSync: null, detail: w.lastError ?? "De laatste test is mislukt." };
  const { lastSuccess } = await getLastSync(s!.id);
  return { key: "woocommerce", name: "WooCommerce", state: "connected", lastSync: lastSuccess?.finishedAt ?? null, detail: lastSuccess ? "Verbonden en gesynchroniseerd." : "Verbonden. Start de eerste synchronisatie bij Products." };
}
