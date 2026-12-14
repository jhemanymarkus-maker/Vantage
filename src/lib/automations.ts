import type { AutomationItem } from "@/components/dashboard/automation-overview";

// Processen binnen de afgesproken scope (CLAUDE.md, scope-wijziging 14-12-2026).
// Status komt in fase 13 uit de database; tot dan is alles "Nog instellen".
export const AUTOMATIONS: AutomationItem[] = [
  { id: "orders-webhook", name: "Nieuwe bestellingen ontvangen", description: "WooCommerce meldt elke nieuwe bestelling direct via een webhook", status: "setup" },
  { id: "sales-update", name: "Verkoopcijfers bijwerken", description: "Aantallen per product worden bijgewerkt zodra er iets verkocht is", status: "setup" },
  { id: "periodic-sync", name: "Controle-synchronisatie", description: "Vangnet: haalt periodiek gemiste bestellingen en wijzigingen op", status: "setup" },
];
