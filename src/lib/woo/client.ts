import "server-only";

export type WooAccess = Record<"orders" | "products" | "customers" | "coupons", "ok" | "denied" | "error">;
export type WooTestResult =
  | { ok: true; access: WooAccess; wcVersion: string | null }
  | { ok: false; error: string; access?: WooAccess };

const TIMEOUT_MS = 12_000;

async function wooGet(base: string, path: string, key: string, secret: string) {
  const auth = Buffer.from(`${key}:${secret}`).toString("base64");
  const res = await fetch(`${base}/wp-json/wc/v3/${path}`, {
    headers: { Authorization: `Basic ${auth}`, Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: "error", // sleutels nooit naar een ander adres meesturen
    cache: "no-store",
  });
  return res;
}

/** Test de verbinding met alleen LEES-aanvragen: er wordt niets in de webshop gewijzigd. */
export async function testWooConnection(base: string, key: string, secret: string): Promise<WooTestResult> {
  try {
    const probe = await wooGet(base, "orders?per_page=1", key, secret);
    if (probe.status === 401) return { ok: false, error: "De sleutels worden geweigerd. Controleer de Consumer Key en Consumer Secret." };
    if (probe.status === 404) return { ok: false, error: "WooCommerce is hier niet gevonden. Controleer het webadres en of WooCommerce actief is." };
    if (probe.status === 403) {
      const access = await checkAccess(base, key, secret);
      return { ok: false, error: "Deze sleutels hebben geen toegang tot bestellingen. Maak een sleutel met machtiging 'Lezen'.", access };
    }
    if (!probe.ok) return { ok: false, error: `WooCommerce antwoordde met een fout (${probe.status}). Probeer het later opnieuw.` };
    const access = await checkAccess(base, key, secret, probe);
    const wc = probe.headers.get("x-wc-version");
    return { ok: true, access, wcVersion: wc };
  } catch (e) {
    if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) {
      return { ok: false, error: "De webshop reageerde niet op tijd. Is de website bereikbaar?" };
    }
    return { ok: false, error: "Kon geen verbinding maken met de webshop. Controleer het webadres." };
  }
}

async function checkAccess(base: string, key: string, secret: string, ordersRes?: Response): Promise<WooAccess> {
  const status = async (p: string): Promise<WooAccess[keyof WooAccess]> => {
    try {
      const r = await wooGet(base, p, key, secret);
      return r.ok ? "ok" : r.status === 401 || r.status === 403 ? "denied" : "error";
    } catch { return "error"; }
  };
  const [orders, products, customers, coupons] = await Promise.all([
    ordersRes ? Promise.resolve<WooAccess["orders"]>(ordersRes.ok ? "ok" : "error") : status("orders?per_page=1"),
    status("products?per_page=1"),
    status("customers?per_page=1"),
    status("coupons?per_page=1"),
  ]);
  return { orders, products, customers, coupons };
}
