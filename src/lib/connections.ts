import "server-only";

// Eén plek die zegt of een koppeling bestaat. Zolang er niets is ingesteld,
// toont de app eerlijke lege schermen — nooit voorbeelddata (CLAUDE.md §2, §21).
export type ConnectionState = "connected" | "not_configured" | "error";

export type ConnectionInfo = {
  key: "woocommerce";
  name: string;
  state: ConnectionState;
  lastSync: Date | null;
  detail: string;
};

export async function getWooCommerceConnection(): Promise<ConnectionInfo> {
  // Fase 4 vervangt dit door de versleuteld opgeslagen koppeling uit de database.
  return {
    key: "woocommerce",
    name: "WooCommerce",
    state: "not_configured",
    lastSync: null,
    detail: "Het koppelen wordt gebouwd in fase 4 (onboarding stap 3).",
  };
}
