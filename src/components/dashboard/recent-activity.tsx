import { History, RefreshCw, ShoppingBag } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { DashboardData } from "@/lib/dashboard";

const tone = { positive: "bg-positive-soft text-positive", negative: "bg-negative-soft text-negative", neutral: "bg-surface-3 text-muted" } as const;

export function RecentActivity({ items, timeZone }: { items: DashboardData["recent"]; timeZone: string }) {
  return (
    <Card title="Recente activiteit" subtitle="Laatste gebeurtenissen in je webshop">
      {items.length === 0 ? (
        <EmptyState compact icon={History} title="Nog geen activiteit" description="Bestellingen en synchronisaties verschijnen hier zodra je de eerste synchronisatie hebt gedaan." />
      ) : (
        <ul className="divide-y divide-line">
          {items.map((i) => {
            const Icon = i.kind === "order" ? ShoppingBag : RefreshCw;
            return (
              <li key={i.kind + i.at + i.title} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tone[i.tone]}`}><Icon className="size-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{i.title}</p>
                  <p className="truncate text-xs text-faint">{i.detail}</p>
                </div>
                <time dateTime={i.at} className="shrink-0 text-xs text-faint">
                  {new Date(i.at).toLocaleString("nl-NL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone })}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
