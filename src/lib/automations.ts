import "server-only";
import type { AutomationItem } from "@/components/dashboard/automation-overview";
import { getLastSync, getWebhookStats } from "@/lib/store/queries";

/**
 * Status van de processen uit echte gegevens. "Actief" pas als het ingesteld is én
 * er een geslaagde uitvoering is geweest (CLAUDE.md §6.4).
 */
export async function getAutomations(storeId: string | null, hasWoo: boolean, hasSecret: boolean): Promise<(AutomationItem & { runs: number | null; lastRun: Date | null; lastError: string | null; needs: string | null })[]> {
  const wh = storeId && hasWoo ? await getWebhookStats(storeId) : null;
  const sync = storeId && hasWoo ? await getLastSync(storeId) : null;
  const whRecentFail = wh?.lastFail && (!wh.lastOk || new Date(wh.lastFail) > new Date(wh.lastOk));
  const whStatus: AutomationItem["status"] = !hasWoo || !hasSecret ? "setup" : whRecentFail ? "failed" : wh && wh.processed > 0 ? "active" : "setup";
  const whNeeds = !hasWoo ? "WooCommerce koppelen" : !hasSecret ? "Webhook-geheim maken en webhooks in WooCommerce aanmaken" : wh && wh.processed > 0 ? null : "Wacht op het eerste bericht van WooCommerce";
  return [
    { id: "orders-webhook", name: "Nieuwe bestellingen ontvangen", description: "WooCommerce meldt elke nieuwe of gewijzigde bestelling direct via een webhook",
      status: whStatus, runs: wh?.processed ?? null, lastRun: wh?.lastOk ? new Date(wh.lastOk) : null, lastError: whRecentFail ? wh?.lastError ?? null : null, needs: whNeeds },
    { id: "sales-update", name: "Verkoopcijfers bijwerken", description: "Aantallen per product worden direct bijgewerkt zodra een bestelling binnenkomt",
      status: whStatus, runs: wh?.processed ?? null, lastRun: wh?.lastOk ? new Date(wh.lastOk) : null, lastError: null, needs: whNeeds },
    { id: "manual-sync", name: "Volledige synchronisatie", description: "Haalt alle producten en bestellingen opnieuw op. Nu handmatig via de knop bij Products",
      status: !hasWoo ? "setup" : sync?.last?.status === "failed" ? "failed" : sync?.lastSuccess ? "active" : "setup",
      runs: null, lastRun: sync?.lastSuccess?.finishedAt ?? null, lastError: sync?.last?.status === "failed" ? sync.last.error : null,
      needs: !hasWoo ? "WooCommerce koppelen" : sync?.lastSuccess ? null : "Eerste synchronisatie starten bij Products" },
  ];
}
