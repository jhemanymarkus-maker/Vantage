import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search, ShoppingBag, ArrowDown, ArrowUp } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConnectionNotice } from "@/components/ui/connection-notice";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SyncButton } from "@/components/store/sync-button";
import { getWooCommerceConnection } from "@/lib/connections";
import { requireSession } from "@/lib/auth/session";
import { getLastSync, getStoreForUser } from "@/lib/store/queries";
import { FILTERS, ORDER_STATUS, countByFilter, listOrders } from "@/lib/orders";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Orders" };

type SP = { filter?: string; q?: string; sort?: string; dir?: string; page?: string };
const money = (n: string, c: string) => Number(n).toLocaleString("nl-NL", { style: "currency", currency: c });

export default async function OrdersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { user } = await requireSession();
  const store = (await getStoreForUser(user.id))!;
  const woo = await getWooCommerceConnection();
  const { lastSuccess } = await getLastSync(store.id);
  const filter = FILTERS.find((f) => f.key === sp.filter)?.key ?? "alle";
  const sort = ["date", "total", "number"].includes(sp.sort ?? "") ? sp.sort! : "date";
  const dir = sp.dir === "asc" ? "asc" : "desc";
  const data = lastSuccess ? await listOrders(store.id, { filter, q: sp.q, sort, dir, page: Number(sp.page) || 1 }) : null;
  const counts = lastSuccess ? await countByFilter(store.id) : null;

  const href = (over: Partial<SP>) => {
    const p = new URLSearchParams();
    const merged = { filter, q: sp.q, sort, dir, page: undefined as string | undefined, ...over };
    for (const [k, v] of Object.entries(merged)) if (v && !(k === "filter" && v === "alle") && !(k === "sort" && v === "date") && !(k === "dir" && v === "desc")) p.set(k, String(v));
    const qs = p.toString();
    return `/orders${qs ? `?${qs}` : ""}`;
  };
  const sortLink = (key: string, label: string) => {
    const active = sort === key;
    return (
      <Link href={href({ sort: key, dir: active && dir === "desc" ? "asc" : "desc" })} className={cn("inline-flex items-center gap-1 hover:text-text", active && "text-text")}>
        {label}{active && (dir === "desc" ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}
      </Link>
    );
  };

  return (
    <>
      <PageHeader title="Orders" description="Alle bestellingen uit WooCommerce, met status en details."
        actions={woo.state !== "not_configured" ? <SyncButton label={lastSuccess ? "Nu synchroniseren" : "Eerste synchronisatie starten"} /> : undefined} />
      <ConnectionNotice connection={woo} />

      {counts && (
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter op status">
          {FILTERS.map((f) => (
            <Link key={f.key} href={href({ filter: f.key, page: undefined })} role="tab" aria-selected={filter === f.key}
              className={cn("flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium ring-1 transition-colors",
                filter === f.key ? "bg-text text-bg ring-transparent" : "bg-surface text-muted ring-line hover:text-text")}>
              {f.label} <span className={cn("tabular text-[11px]", filter === f.key ? "text-bg/60" : "text-faint")}>{counts[f.key]}</span>
            </Link>
          ))}
        </div>
      )}

      <div className="rounded-[var(--radius-card)] bg-surface ring-1 ring-line">
        <form className="border-b border-line p-3 sm:p-4" role="search">
          {filter !== "alle" && <input type="hidden" name="filter" value={filter} />}
          <label className="relative block">
            <span className="sr-only">Zoeken</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <input type="search" name="q" defaultValue={sp.q} disabled={!lastSuccess} placeholder="Zoek op ordernummer, klant, e-mail of product"
              className="h-10 w-full rounded-full bg-surface-2 pl-10 pr-4 text-base ring-1 ring-line placeholder:text-faint focus:outline-none focus:ring-accent disabled:opacity-60 sm:text-[13px]" />
          </label>
        </form>

        {!data ? (
          <EmptyState icon={ShoppingBag} title="Nog geen bestellingen opgehaald"
            description={woo.state === "not_configured" ? "Koppel eerst WooCommerce in Settings." : "Klik op 'Eerste synchronisatie starten' om je bestellingen op te halen."}
            action={woo.state === "not_configured" ? { label: "WooCommerce koppelen", href: "/settings" } : undefined} />
        ) : data.rows.length === 0 ? (
          <EmptyState icon={ShoppingBag} title={sp.q || filter !== "alle" ? "Geen bestellingen gevonden" : "Nog geen bestellingen"}
            description={sp.q || filter !== "alle" ? "Pas je zoekopdracht of filter aan." : "Zodra een klant iets koopt, verschijnt de bestelling hier automatisch."} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-[13px]">
                <thead>
                  <tr className="text-[11px] uppercase tracking-[0.06em] text-faint">
                    <th scope="col" className="py-3 pl-5 pr-4 font-medium">{sortLink("number", "Order")}</th>
                    <th scope="col" className="px-4 py-3 font-medium">{sortLink("date", "Datum")}</th>
                    <th scope="col" className="px-4 py-3 font-medium">Klant</th>
                    <th scope="col" className="px-4 py-3 font-medium">Producten</th>
                    <th scope="col" className="px-4 py-3 font-medium">{sortLink("total", "Totaal")}</th>
                    <th scope="col" className="px-4 py-3 font-medium">Betaling</th>
                    <th scope="col" className="py-3 pl-4 pr-5 font-medium">WooCommerce-status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.rows.map((r) => {
                    const st = ORDER_STATUS[r.status] ?? { label: r.status, tone: "neutral" as const };
                    return (
                      <tr key={r.wooId} className="transition-colors hover:bg-surface-2">
                        <td className="py-3 pl-5 pr-4"><Link href={`/orders/${r.wooId}`} className="font-medium text-text underline-offset-4 hover:underline">#{r.number}</Link></td>
                        <td className="px-4 py-3 text-muted">{new Date(r.createdAt.endsWith("Z") ? r.createdAt : r.createdAt + "Z").toLocaleString("nl-NL", { timeZone: user.timezone, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                        <td className="px-4 py-3"><p className="max-w-[12rem] truncate">{r.customerName ?? "—"}</p></td>
                        <td className="px-4 py-3 text-muted"><p className="max-w-[16rem] truncate" title={r.items}>{r.items || "—"}</p></td>
                        <td className="tabular px-4 py-3 font-medium">{money(r.total, r.currency)}</td>
                        <td className="px-4 py-3 text-muted">{r.paymentMethod ?? "—"}</td>
                        <td className="py-3 pl-4 pr-5"><Badge tone={st.tone} dot>{st.label}</Badge></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-line px-5 py-3 text-xs text-faint">
              <span>{data.total} bestelling{data.total === 1 ? "" : "en"} · pagina {data.page} van {data.pages}</span>
              <div className="flex gap-2">
                <PageLink disabled={data.page <= 1} href={href({ page: String(data.page - 1) })} label="Vorige pagina"><ChevronLeft className="size-4" /></PageLink>
                <PageLink disabled={data.page >= data.pages} href={href({ page: String(data.page + 1) })} label="Volgende pagina"><ChevronRight className="size-4" /></PageLink>
              </div>
            </div>
          </>
        )}
      </div>
      <p className="mt-3 text-xs text-faint">Bron: WooCommerce. De status is die van WooCommerce zelf; Vantage wijzigt niets in je webshop.</p>
    </>
  );
}

function PageLink({ href, disabled, label, children }: { href: string; disabled: boolean; label: string; children: React.ReactNode }) {
  const cls = "grid size-8 place-items-center rounded-full bg-surface-2 ring-1 ring-line";
  return disabled ? <span aria-disabled className={cn(cls, "opacity-40")} aria-label={label}>{children}</span>
    : <Link href={href} aria-label={label} className={cn(cls, "hover:bg-surface-3 hover:text-text")}>{children}</Link>;
}
