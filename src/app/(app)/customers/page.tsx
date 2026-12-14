import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConnectionNotice } from "@/components/ui/connection-notice";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusTile } from "@/components/ui/status-tile";
import { SyncButton } from "@/components/store/sync-button";
import { getWooCommerceConnection } from "@/lib/connections";
import { requireSession } from "@/lib/auth/session";
import { getLastSync, getStoreForUser } from "@/lib/store/queries";
import { getCustomerStats, listCustomers } from "@/lib/customers";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Customers" };

type SP = { q?: string; sort?: string; dir?: string; page?: string };
const money = (n: number, c = "EUR") => n.toLocaleString("nl-NL", { style: "currency", currency: c });
const iso = (v: string) => new Date(v.endsWith("Z") || v.includes("+") ? v : v + "Z");

export default async function CustomersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { user } = await requireSession();
  const store = (await getStoreForUser(user.id))!;
  const woo = await getWooCommerceConnection();
  const { lastSuccess } = await getLastSync(store.id);
  const sort = ["spent", "orders", "last", "first", "name"].includes(sp.sort ?? "") ? sp.sort! : "spent";
  const dir = sp.dir === "asc" ? "asc" : "desc";
  const stats = lastSuccess ? await getCustomerStats(store.id) : null;
  const data = lastSuccess ? await listCustomers(store.id, { q: sp.q, sort, dir, page: Number(sp.page) || 1 }) : null;
  const dash = lastSuccess ? undefined : (woo.state === "connected" ? "Start de synchronisatie" : "Niet gekoppeld");

  const href = (over: Partial<SP>) => {
    const p = new URLSearchParams();
    const m = { q: sp.q, sort, dir, page: undefined as string | undefined, ...over };
    for (const [k, v] of Object.entries(m)) if (v && !(k === "sort" && v === "spent") && !(k === "dir" && v === "desc")) p.set(k, String(v));
    const qs = p.toString();
    return `/customers${qs ? `?${qs}` : ""}`;
  };
  const sortLink = (key: string, label: string) => {
    const active = sort === key;
    return <Link href={href({ sort: key, dir: active && dir === "desc" ? "asc" : "desc" })} className={cn("inline-flex items-center gap-1 hover:text-text", active && "text-text")}>
      {label}{active && (dir === "desc" ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}</Link>;
  };

  return (
    <>
      <PageHeader title="Customers" description="Klanten, hun bestelhistorie en totale bestedingen."
        actions={woo.state !== "not_configured" ? <SyncButton label={lastSuccess ? "Nu synchroniseren" : "Eerste synchronisatie starten"} /> : undefined} />
      <ConnectionNotice connection={woo} />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:gap-4">
        <StatusTile index={0} color="violet" label="Totaal klanten" value={stats?.total ?? null} hint={dash ?? "Gekocht via je webshop"} />
        <StatusTile index={1} color="green" label="Nieuwe klanten" value={stats?.new30 ?? null} hint={dash ?? "Eerste aankoop in de laatste 30 dagen"} />
        <StatusTile index={2} color="blue" label="Terugkerende klanten" value={stats?.returning ?? null} hint={dash ?? "Twee of meer bestellingen"} />
      </div>

      <div className="glass rise rounded-[var(--radius-card)]">
        <form className="border-b border-line p-3 sm:p-4" role="search">
          <label className="relative block">
            <span className="sr-only">Zoeken</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <input type="search" name="q" defaultValue={sp.q} disabled={!lastSuccess} placeholder="Zoek op naam of e-mailadres"
              className="h-10 w-full rounded-full bg-white/[0.04] pl-10 pr-4 text-base ring-1 ring-white/10 placeholder:text-faint focus:outline-none focus:ring-accent disabled:opacity-60 sm:text-[13px]" />
          </label>
        </form>

        {!data ? (
          <EmptyState icon={Users} title="Nog geen klanten opgehaald"
            description={woo.state === "not_configured" ? "Koppel eerst WooCommerce in Settings." : "Klik op 'Eerste synchronisatie starten'. Klanten worden afgeleid uit je bestellingen."}
            action={woo.state === "not_configured" ? { label: "WooCommerce koppelen", href: "/settings" } : undefined} />
        ) : data.rows.length === 0 ? (
          <EmptyState icon={Users} title={sp.q ? "Niemand gevonden" : "Nog geen klanten"} description={sp.q ? `Geen klanten voor "${sp.q}".` : "Zodra iemand iets koopt en betaalt, verschijnt die persoon hier."} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-[13px]">
                <thead><tr className="text-[11px] uppercase tracking-[0.06em] text-faint">
                  <th scope="col" className="py-3 pl-5 pr-4 font-medium">{sortLink("name", "Klant")}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{sortLink("orders", "Bestellingen")}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{sortLink("spent", "Totaal besteed")}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{sortLink("first", "Eerste bestelling")}</th>
                  <th scope="col" className="py-3 pl-4 pr-5 font-medium">{sortLink("last", "Laatste bestelling")}</th>
                </tr></thead>
                <tbody className="divide-y divide-line">
                  {data.rows.map((c) => (
                    <tr key={c.id} className="transition-colors hover:bg-white/[0.04]">
                      <td className="py-3 pl-5 pr-4">
                        <Link href={`/customers/${c.id}`} className="flex items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#3676f6] text-xs font-semibold">{(c.name ?? c.email).trim().charAt(0).toUpperCase()}</span>
                          <span className="min-w-0"><span className="block max-w-[15rem] truncate font-medium hover:underline">{c.name ?? "—"}</span><span className="block max-w-[15rem] truncate text-[11px] text-faint">{c.email}</span></span>
                        </Link>
                      </td>
                      <td className="tabular px-4 py-3">{c.orders}{c.orders >= 2 && <span className="ml-2 rounded-full bg-positive-soft px-2 py-0.5 text-[10px] text-positive">terugkerend</span>}</td>
                      <td className="tabular px-4 py-3 font-medium">{money(c.spent, c.currency)}</td>
                      <td className="px-4 py-3 text-muted">{iso(c.firstAt).toLocaleDateString("nl-NL", { timeZone: user.timezone, day: "numeric", month: "short", year: "numeric" })}</td>
                      <td className="py-3 pl-4 pr-5 text-muted">{iso(c.lastAt).toLocaleDateString("nl-NL", { timeZone: user.timezone, day: "numeric", month: "short", year: "numeric" })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-line px-5 py-3 text-xs text-faint">
              <span>{data.total} klant{data.total === 1 ? "" : "en"} · pagina {data.page} van {data.pages}</span>
              <div className="flex gap-2">
                <PageLink disabled={data.page <= 1} href={href({ page: String(data.page - 1) })} label="Vorige pagina"><ChevronLeft className="size-4" /></PageLink>
                <PageLink disabled={data.page >= data.pages} href={href({ page: String(data.page + 1) })} label="Volgende pagina"><ChevronRight className="size-4" /></PageLink>
              </div>
            </div>
          </>
        )}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-faint">
        Bron: je bestellingen in WooCommerce, gegroepeerd op e-mailadres. Alleen betaalde, lopende of afgeronde bestellingen tellen mee.
        {stats && stats.withoutEmail > 0 ? ` ${stats.withoutEmail} bestelling(en) zonder e-mailadres zijn niet aan een klant gekoppeld.` : ""} Klantgegevens zijn alleen voor jou zichtbaar.
      </p>
    </>
  );
}

function PageLink({ href, disabled, label, children }: { href: string; disabled: boolean; label: string; children: React.ReactNode }) {
  const cls = "btn-glass grid size-8 place-items-center rounded-full";
  return disabled ? <span aria-disabled aria-label={label} className={cn(cls, "opacity-40")}>{children}</span> : <Link href={href} aria-label={label} className={cls}>{children}</Link>;
}
