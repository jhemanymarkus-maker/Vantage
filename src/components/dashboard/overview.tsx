"use client";

import { useState } from "react";
import { BarChart3, PackageOpen } from "lucide-react";
import { Segmented } from "@/components/ui/segmented";
import { StatCard } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { VantageBarChart } from "@/components/charts/bar-chart";
import { VantageAreaChart } from "@/components/charts/area-chart";
import { PERIOD_LABEL, PERIOD_OPTIONS, type Period } from "@/lib/periods";
import type { DashboardData, Point } from "@/lib/dashboard";

const eur = (n: number) => n.toLocaleString("nl-NL", { style: "currency", currency: "EUR" });
const num = (n: number) => n.toLocaleString("nl-NL");
// Procentuele verandering; null als er in de vorige periode niets was (delta zou dan 'oneindig' zijn).
const delta = (cur: number, prev: number) => (prev > 0 ? ((cur - prev) / prev) * 100 : null);

export function DashboardOverview({ data, connected }: { data: DashboardData | null; connected: boolean }) {
  const [period, setPeriod] = useState<Period>("month");
  const p = PERIOD_LABEL[period];
  const live = connected && !!data?.hasSync;
  const reason = connected ? "Start de eerste synchronisatie bij Products" : "WooCommerce nog niet gekoppeld";
  const s = live ? data!.periods[period] : null;
  const periodText = `${p.current} · ${p.compare}`;
  const hasSales = !!s && (s.orders > 0 || s.prev.orders > 0 || s.itemsSeries.some((x) => x.value > 0));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-muted">Periode: <span className="text-text">{p.current}</span></h2>
        <Segmented label="Periode kiezen" options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard index={0} featured label="Totale omzet" value={s ? eur(s.revenue) : null} delta={s ? delta(s.revenue, s.prev.revenue) : null} period={periodText} href="/analytics" unavailableReason={reason} />
        <StatCard index={1} label="Verkochte producten" value={s ? num(s.itemsSold) : null} delta={s ? delta(s.itemsSold, s.prev.itemsSold) : null} period={periodText} href="/products" unavailableReason={reason} />
        <StatCard index={2} label="Bestellingen" value={s ? num(s.orders) : null} delta={s ? delta(s.orders, s.prev.orders) : null} period={periodText} href="/orders" unavailableReason={reason} />
        <StatCard index={3} label="Gem. orderwaarde" value={s && s.avgOrderValue !== null ? eur(s.avgOrderValue) : null} delta={s && s.avgOrderValue !== null && s.prev.avgOrderValue ? delta(s.avgOrderValue, s.prev.avgOrderValue) : null} period={periodText} href="/analytics"
          unavailableReason={live ? "Nog geen bestellingen in deze periode" : reason} />
        <StatCard index={4} label="Netto omzet" value={null} period={periodText} href="/analytics" unavailableReason="Niet berekend: btw en terugbetalingen worden nog niet opgehaald" />
        <StatCard index={5} label="Actie vereist" value={live ? num(data!.needsAction) : null} period="Wacht op betaling, in de wacht of mislukt" href="/orders?filter=actie" unavailableReason={reason} />
        <StatCard index={6} label="Lopende bestellingen" value={live ? num(data!.inProgress) : null} period="In behandeling" href="/orders?filter=lopend" unavailableReason={reason} />
        <StatCard index={7} label="Netto winst" value={null} period={periodText} href="/financials" unavailableReason="Niet berekend: kosteninformatie ontbreekt" />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
        <ChartCard title="Verkochte producten" subtitle={`Aantal stuks · ${p.current.toLowerCase()}`} href="/products" data={hasSales ? s!.itemsSeries : null} live={live} icon={PackageOpen} />
        <ChartCard title="Omzet over tijd" subtitle={`Opgebouwd in euro · ${p.current.toLowerCase()}`} href="/analytics" data={hasSales ? s!.revenueSeries : null} live={live} icon={BarChart3} area format={(v) => `€${v.toLocaleString("nl-NL")}`} />
      </div>
      {live && <p className="text-xs text-faint">Bron: WooCommerce · telt bestellingen in behandeling, afgerond of in de wacht · tijden in jouw tijdzone.</p>}
    </div>
  );
}

// Opgebouwde som: laat zien hoe de omzet door de periode heen groeit (rustiger dan losse dagen met €0).
const cumulative = (d: Point[]) => { let t = 0; return d.map((x) => ({ label: x.label, value: Math.round((t += x.value) * 100) / 100 })); };

function ChartCard({ title, subtitle, href, data, live, icon, format, area }: {
  title: string; subtitle: string; href: string; data: Point[] | null; live: boolean; icon: typeof BarChart3; format?: (v: number) => string; area?: boolean;
}) {
  return (
    <Card title={title} subtitle={subtitle} href={href}>
      {data ? (area ? <VantageAreaChart data={cumulative(data)} format={format} /> : <VantageBarChart data={data} format={format} />) : (
        <EmptyState compact icon={icon}
          title={live ? "Nog geen verkopen in deze periode" : "Nog geen gegevens"}
          description={live ? "Zodra er een bestelling binnenkomt en je synchroniseert, verschijnt die hier." : "Koppel WooCommerce en start de eerste synchronisatie om je verkopen te zien."}
          action={live ? undefined : { label: "Naar koppelingen", href: "/settings" }} />
      )}
    </Card>
  );
}
