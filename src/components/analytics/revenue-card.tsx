"use client";

import { useState } from "react";
import { BarChart3 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState } from "@/components/ui/empty-state";
import { VantageBarChart } from "@/components/charts/bar-chart";
import { VantageAreaChart } from "@/components/charts/area-chart";

type Mode = "per" | "cum" | "orders";
const eur = (v: number) => `€${v.toLocaleString("nl-NL", { maximumFractionDigits: 0 })}`;

export function RevenueCard({ series, bucket }: { series: { label: string; revenue: number; orders: number }[]; bucket: "day" | "month" }) {
  const [mode, setMode] = useState<Mode>("per");
  const has = series.some((s) => s.revenue > 0 || s.orders > 0);
  let t = 0;
  const data = mode === "orders" ? series.map((s) => ({ label: s.label, value: s.orders }))
    : mode === "cum" ? series.map((s) => ({ label: s.label, value: Math.round((t += s.revenue) * 100) / 100 }))
    : series.map((s) => ({ label: s.label, value: Math.round(s.revenue * 100) / 100 }));
  const sub = mode === "orders" ? `Aantal bestellingen per ${bucket === "day" ? "dag" : "maand"}` : mode === "cum" ? "Opgebouwde omzet in euro" : `Omzet per ${bucket === "day" ? "dag" : "maand"} in euro`;
  return (
    <Card title="Omzet en bestellingen" subtitle={sub}
      action={<Segmented label="Weergave" value={mode} onChange={setMode} options={[{ value: "per", label: "€" }, { value: "cum", label: "Σ" }, { value: "orders", label: "#" }]} />}>
      {!has ? <EmptyState compact icon={BarChart3} title="Geen verkopen in deze periode" description="Kies een langere periode, of wacht op je eerste bestelling." />
        : mode === "cum" ? <VantageAreaChart data={data} format={eur} height={260} />
        : <VantageBarChart data={data} format={mode === "orders" ? (v) => String(v) : eur} height={260} />}
      <p className="mt-3 text-[11px] text-faint">€ = per {bucket === "day" ? "dag" : "maand"} · Σ = opgebouwd · # = aantal bestellingen</p>
    </Card>
  );
}
