"use client";

import { useState } from "react";
import { BarChart3, PackageOpen } from "lucide-react";
import { Segmented } from "@/components/ui/segmented";
import { StatCard } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { VantageBarChart, type BarPoint } from "@/components/charts/bar-chart";
import { PERIOD_LABEL, PERIOD_OPTIONS, type Period } from "@/lib/periods";

/** Kerncijfers per periode. `null` betekent: geen gegevens — nooit verzonnen waarden. */
export type DashboardMetrics = {
  revenue: string | null;
  netRevenue: string | null;
  orders: string | null;
  itemsSold: string | null;
  avgOrderValue: string | null;
  needsAction: string | null;
  inProgress: string | null;
  itemsSoldSeries: BarPoint[] | null;
  revenueSeries: BarPoint[] | null;
};

export function DashboardOverview({ metrics, connected }: { metrics: DashboardMetrics; connected: boolean }) {
  const [period, setPeriod] = useState<Period>("month");
  const p = PERIOD_LABEL[period];
  const reason = connected ? "Gegevens volgen na de eerste synchronisatie" : "WooCommerce nog niet gekoppeld";
  const periodText = `${p.current} · ${p.compare}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-muted">
          Periode: <span className="text-text">{p.current}</span>
        </h2>
        <Segmented label="Periode kiezen" options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard featured label="Totale omzet" value={metrics.revenue} period={periodText} href="/analytics" unavailableReason={reason} />
        <StatCard label="Verkochte producten" value={metrics.itemsSold} period={periodText} href="/products" unavailableReason={reason} />
        <StatCard label="Bestellingen" value={metrics.orders} period={periodText} href="/orders" unavailableReason={reason} />
        <StatCard label="Gem. orderwaarde" value={metrics.avgOrderValue} period={periodText} href="/analytics" unavailableReason={reason} />
        <StatCard label="Netto omzet" value={metrics.netRevenue} period={periodText} href="/analytics" unavailableReason={reason} />
        <StatCard label="Actie vereist" value={metrics.needsAction} period="Openstaande bestellingen" href="/orders?filter=actie" unavailableReason={reason} />
        <StatCard label="Lopende bestellingen" value={metrics.inProgress} period="In behandeling" href="/orders?filter=lopend" unavailableReason={reason} />
        <StatCard label="Netto winst" value={null} period={periodText} href="/financials" unavailableReason="Niet berekend: kosteninformatie ontbreekt" />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
        <ChartCard title="Verkochte producten" subtitle={`Aantal stuks · ${p.current.toLowerCase()}`} href="/products"
          data={metrics.itemsSoldSeries} connected={connected} icon={PackageOpen} />
        <ChartCard title="Omzet over tijd" subtitle={`In euro · ${p.current.toLowerCase()}`} href="/analytics"
          data={metrics.revenueSeries} connected={connected} icon={BarChart3}
          format={(v) => `€${v.toLocaleString("nl-NL")}`} />
      </div>
    </div>
  );
}

function ChartCard({ title, subtitle, href, data, connected, icon, format }: {
  title: string; subtitle: string; href: string; data: BarPoint[] | null; connected: boolean;
  icon: typeof BarChart3; format?: (v: number) => string;
}) {
  return (
    <Card title={title} subtitle={subtitle} href={href}>
      {data && data.length > 0 ? (
        <VantageBarChart data={data} format={format} />
      ) : (
        <EmptyState
          compact
          icon={icon}
          title={connected ? "Wacht op eerste synchronisatie" : "Nog geen gegevens"}
          description={connected
            ? "WooCommerce is verbonden. Het ophalen van je bestellingen wordt gebouwd in fase 5."
            : "Koppel WooCommerce om je verkopen over tijd te zien."}
          action={connected ? undefined : { label: "WooCommerce koppelen", href: "/settings" }}
        />
      )}
    </Card>
  );
}
