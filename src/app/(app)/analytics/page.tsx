import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Eye, Package, PieChart } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConnectionNotice } from "@/components/ui/connection-notice";
import { StatCard } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SyncButton } from "@/components/store/sync-button";
import { RevenueCard } from "@/components/analytics/revenue-card";
import { VantageBarChart } from "@/components/charts/bar-chart";
import { Donut } from "@/components/charts/donut";
import { getWooCommerceConnection } from "@/lib/connections";
import { requireSession } from "@/lib/auth/session";
import { getLastSync, getStoreForUser } from "@/lib/store/queries";
import { RANGES, getAnalytics } from "@/lib/analytics";
import { ORDER_STATUS } from "@/lib/orders";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Analytics" };

const eur = (n: number) => n.toLocaleString("nl-NL", { style: "currency", currency: "EUR" });
const delta = (c: number, p: number) => (p > 0 ? ((c - p) / p) * 100 : null);
const STATUS_COLOR: Record<string, string> = { completed: "#77e6b0", processing: "#8b5cf6", "on-hold": "#f5c16c", pending: "#f5c16c", cancelled: "#f16d72", refunded: "#6d6b7d", failed: "#f16d72" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const { periode } = await searchParams;
  const { user } = await requireSession();
  const store = (await getStoreForUser(user.id))!;
  const woo = await getWooCommerceConnection();
  const { lastSuccess } = await getLastSync(store.id);
  const a = lastSuccess ? await getAnalytics(store.id, user.timezone, periode ?? "30d") : null;
  const range = RANGES.find((r) => r.key === (a?.range ?? periode)) ?? RANGES[1];
  const cmp = `Laatste ${range.label} · t.o.v. de ${range.label} ervoor`;
  const reason = woo.state === "not_configured" ? "WooCommerce nog niet gekoppeld" : "Start de eerste synchronisatie";

  return (
    <>
      <PageHeader title="Analytics" description="Verkoop per periode, per product en per weekdag. Bron: WooCommerce."
        actions={woo.state !== "not_configured" ? <SyncButton label={lastSuccess ? "Nu synchroniseren" : "Eerste synchronisatie starten"} /> : undefined} />
      <ConnectionNotice connection={woo} />

      <nav aria-label="Periode" className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {RANGES.map((r) => (
          <Link key={r.key} href={r.key === "30d" ? "/analytics" : `/analytics?periode=${r.key}`} aria-current={range.key === r.key ? "page" : undefined}
            className={cn("shrink-0 rounded-full px-4 py-2 text-[13px] font-medium transition-colors", range.key === r.key ? "btn-accent text-white" : "btn-glass text-muted hover:text-text")}>
            {r.label}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard index={0} featured label="Omzet" value={a ? eur(a.cur.revenue) : null} delta={a ? delta(a.cur.revenue, a.prev.revenue) : null} period={cmp} href="/orders" unavailableReason={reason} />
        <StatCard index={1} label="Bestellingen" value={a ? String(a.cur.orders) : null} delta={a ? delta(a.cur.orders, a.prev.orders) : null} period={cmp} href="/orders" unavailableReason={reason} />
        <StatCard index={2} label="Verkochte producten" value={a ? String(a.cur.items) : null} delta={a ? delta(a.cur.items, a.prev.items) : null} period={cmp} href="/products" unavailableReason={reason} />
        <StatCard index={3} label="Gem. orderwaarde" value={a && a.cur.orders ? eur(a.cur.revenue / a.cur.orders) : null}
          delta={a && a.cur.orders && a.prev.orders ? delta(a.cur.revenue / a.cur.orders, a.prev.revenue / a.prev.orders) : null} period={cmp} href="/orders"
          unavailableReason={a ? "Geen bestellingen in deze periode" : reason} />
      </div>

      {!a ? (
        <div className="mt-4"><Card><EmptyState icon={PieChart} title="Nog geen gegevens" description={reason + ". Daarna zie je hier je verkoop per periode, product en weekdag."} action={woo.state === "not_configured" ? { label: "Naar koppelingen", href: "/settings" } : undefined} /></Card></div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
            <div className="lg:col-span-2"><RevenueCard series={a.series} bucket={a.bucket} /></div>
            <Card title="Orderstatussen" subtitle={`Alle bestellingen · laatste ${range.label}`}>
              {a.statuses.length === 0 ? <EmptyState compact icon={PieChart} title="Geen bestellingen" description="In deze periode zijn er geen bestellingen geplaatst." /> : (
                <>
                  <Donut centerLabel="bestellingen" data={a.statuses.map((s) => ({ label: ORDER_STATUS[s.status]?.label ?? s.status, value: s.orders, color: STATUS_COLOR[s.status] ?? "#6d6b7d" }))} />
                  <ul className="mt-4 space-y-2 text-[13px]">
                    {a.statuses.map((s) => (
                      <li key={s.status} className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-muted"><span className="size-2.5 rounded-full" style={{ background: STATUS_COLOR[s.status] ?? "#6d6b7d" }} />{ORDER_STATUS[s.status]?.label ?? s.status}</span>
                        <span className="tabular">{s.orders}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-5 lg:gap-4">
            <Card title="Verkoop per product" subtitle={`Top 10 op omzet · laatste ${range.label}`} href="/products" className="lg:col-span-3">
              {a.products.length === 0 ? <EmptyState compact icon={Package} title="Nog niets verkocht" description="In deze periode is er geen product verkocht." /> : (
                <ul className="space-y-4">
                  {a.products.map((p, i) => (
                    <li key={p.wooId}>
                      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
                        <span className="min-w-0 truncate"><span className="mr-2 text-faint">{i + 1}.</span><span className="font-medium">{p.name}</span></span>
                        <span className="tabular shrink-0 text-muted">{p.items} st · <span className="text-text">{eur(p.revenue)}</span></span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                        <div className="h-full rounded-full bg-gradient-to-r from-[#3676f6] via-[#7c5cff] to-[#c4b0ff]" style={{ width: `${Math.max(2, Math.round(p.share * 100))}%` }} />
                      </div>
                      <p className="mt-1 text-[11px] text-faint">{Math.round(p.share * 100)}% van de omzet</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Verkoop per weekdag" subtitle={`Verkochte stuks · laatste ${range.label}`} className="lg:col-span-2">
              {a.weekdays.every((w) => w.items === 0) ? <EmptyState compact icon={CalendarDays} title="Nog geen verkopen" description="Hier zie je straks op welke dagen het meest verkocht wordt." />
                : <VantageBarChart data={a.weekdays.map((w) => ({ label: w.label, value: w.items }))} height={240} />}
            </Card>
          </div>

          <div className="mt-4">
            <Card title="Bezoekers en conversie" subtitle="Niet beschikbaar">
              <div className="flex items-start gap-4">
                <span className="btn-glass grid size-10 shrink-0 place-items-center rounded-xl"><Eye className="size-[18px] text-muted" /></span>
                <p className="text-sm leading-relaxed text-muted">
                  Bezoekersaantallen, winkelwagenacties en conversieratio worden niet getoond: daar is een betrouwbare analyticskoppeling voor nodig
                  (bijvoorbeeld Google Analytics), en die is er niet. Vantage rekent geen conversie uit op basis van schattingen.
                </p>
              </div>
            </Card>
          </div>
          <p className="mt-3 text-xs text-faint">Bron: WooCommerce · telt bestellingen in behandeling, afgerond of in de wacht · orderstatussen tonen alle bestellingen · tijden in jouw tijdzone ({user.timezone}).</p>
        </>
      )}
    </>
  );
}
