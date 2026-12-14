import type { Metadata } from "next";
import { Package, Search } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConnectionNotice } from "@/components/ui/connection-notice";
import { Badge, type Tone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SyncButton } from "@/components/store/sync-button";
import { getWooCommerceConnection } from "@/lib/connections";
import { requireSession } from "@/lib/auth/session";
import { getLastSync, getProductsWithSales, getStoreForUser } from "@/lib/store/queries";

export const metadata: Metadata = { title: "Products" };

const STATUS: Record<string, { label: string; tone: Tone }> = {
  publish: { label: "Actief", tone: "positive" },
  draft: { label: "Concept", tone: "neutral" },
  pending: { label: "In afwachting", tone: "warning" },
  private: { label: "Privé", tone: "accent" },
};
const STOCK: Record<string, string> = { instock: "Op voorraad", outofstock: "Uitverkocht", onbackorder: "Nabestelling" };
const eur = (n: number | string | null) => n === null ? "—" : Number(n).toLocaleString("nl-NL", { style: "currency", currency: "EUR" });
const when = (d: string | null) => d ? new Date(d).toLocaleString("nl-NL", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Nog niet verkocht";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { user } = await requireSession();
  const store = (await getStoreForUser(user.id))!;
  const woo = await getWooCommerceConnection();
  const { lastSuccess, last } = await getLastSync(store.id);
  const rows = lastSuccess ? await getProductsWithSales(store.id, q) : [];
  const failed = last && last.status === "failed";

  return (
    <>
      <PageHeader
        title="Products"
        description="Je producten met verkochte aantallen, omzet en wanneer ze verkocht zijn."
        actions={woo.state !== "not_configured" ? <SyncButton label={lastSuccess ? "Nu synchroniseren" : "Eerste synchronisatie starten"} /> : undefined}
      />
      <ConnectionNotice connection={woo} />
      {failed && <p role="alert" className="mb-4 rounded-xl bg-negative-soft px-4 py-3 text-sm text-negative">De laatste synchronisatie is mislukt: {last.error}</p>}
      {lastSuccess && <p className="mb-4 text-xs text-faint">Laatst bijgewerkt: {when(lastSuccess.finishedAt?.toISOString() ?? null)} · {lastSuccess.products} producten · bron: WooCommerce</p>}

      <div className="rounded-[var(--radius-card)] bg-surface ring-1 ring-line">
        <form className="border-b border-line p-3 sm:p-4" role="search">
          <label className="relative block">
            <span className="sr-only">Zoeken</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <input type="search" name="q" defaultValue={q} placeholder="Zoek op productnaam of SKU" disabled={!lastSuccess}
              className="h-10 w-full rounded-full bg-surface-2 pl-10 pr-4 text-base ring-1 ring-line placeholder:text-faint focus:outline-none focus:ring-accent disabled:opacity-60 sm:text-[13px]" />
          </label>
        </form>

        {!lastSuccess ? (
          <EmptyState icon={Package} title="Nog geen producten opgehaald"
            description={woo.state === "not_configured" ? "Koppel eerst WooCommerce in Settings." : "Klik op 'Eerste synchronisatie starten' om je producten en bestellingen op te halen."}
            action={woo.state === "not_configured" ? { label: "WooCommerce koppelen", href: "/settings" } : undefined} />
        ) : rows.length === 0 ? (
          <EmptyState icon={Package} title={q ? "Niets gevonden" : "Geen producten in WooCommerce"} description={q ? `Geen producten voor "${q}".` : "Er staan nog geen producten in je webshop."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[13px]">
              <thead>
                <tr className="text-[11px] uppercase tracking-[0.06em] text-faint">
                  {["Product", "SKU", "Prijs", "Verkocht", "Omzet", "Laatst verkocht", "Status"].map((c) => <th key={c} scope="col" className="px-4 py-3 font-medium first:pl-5 last:pr-5">{c}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((p) => {
                  const st = STATUS[p.status] ?? { label: p.status, tone: "neutral" as Tone };
                  return (
                    <tr key={p.wooId} className="transition-colors hover:bg-surface-2">
                      <td className="py-3 pl-5 pr-4">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {p.imageUrl ? <img src={p.imageUrl} alt="" className="size-10 shrink-0 rounded-lg bg-surface-3 object-cover" loading="lazy" /> : <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface-3"><Package className="size-4 text-faint" /></span>}
                          <div className="min-w-0">
                            <p className="max-w-[18rem] truncate font-medium">{p.name}</p>
                            <p className="text-[11px] text-faint">{p.type === "variable" ? `${p.variationCount} varianten` : p.stockStatus ? STOCK[p.stockStatus] ?? p.stockStatus : ""}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 tabular text-muted">{p.sku || "—"}</td>
                      <td className="px-4 py-3 tabular">{p.price ? eur(p.price) : "—"}</td>
                      <td className="px-4 py-3 tabular font-medium">{p.sold}</td>
                      <td className="px-4 py-3 tabular">{eur(p.revenue)}</td>
                      <td className="px-4 py-3 text-muted">{when(p.lastSold)}</td>
                      <td className="py-3 pl-4 pr-5"><Badge tone={st.tone} dot>{st.label}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="mt-3 text-xs text-faint">Verkocht telt bestellingen met status in behandeling, afgerond of in de wacht. Geannuleerd, terugbetaald, mislukt en onbetaald telt niet mee.</p>
    </>
  );
}
