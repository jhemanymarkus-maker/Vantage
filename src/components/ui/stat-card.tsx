import Link from "next/link";
import { ArrowUpRight, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/cn";

type StatCardProps = {
  label: string;
  /** null = geen gegevens beschikbaar (iets anders dan 0, CLAUDE.md §19) */
  value: string | null;
  /** procentuele verandering t.o.v. vorige periode; null = niet te vergelijken */
  delta?: number | null;
  period: string;
  href: string;
  unavailableReason?: string;
  featured?: boolean;
};

export function StatCard({ label, value, delta = null, period, href, unavailableReason, featured }: StatCardProps) {
  const missing = value === null;
  return (
    <Link
      href={href}
      className={cn(
        "group relative flex min-h-32 flex-col justify-between rounded-[var(--radius-card)] p-4 sm:min-h-36 sm:p-5 ring-1 transition-[transform,background-color] duration-200 active:scale-[0.99]",
        featured
          ? "bg-[linear-gradient(135deg,#3676f6_0%,#2a5fd0_55%,#1f3f8a_100%)] ring-white/10 hover:brightness-110"
          : "bg-surface ring-line hover:bg-surface-2",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={cn("text-[13px]", featured ? "text-white/80" : "text-muted")}>{label}</span>
        <span className={cn(
          "grid size-8 place-items-center rounded-full transition-colors",
          featured ? "bg-white/15 text-white group-hover:bg-white group-hover:text-accent" : "bg-surface-3 text-muted group-hover:bg-text group-hover:text-bg",
        )}>
          <ArrowUpRight className="size-3.5" />
        </span>
      </div>

      <div className="mt-4">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className={cn("tabular text-[22px] sm:text-[28px] font-semibold leading-none tracking-[-0.03em]", missing && (featured ? "text-white/40" : "text-faint"))}>
            {missing ? "—" : value}
          </span>
          {!missing && delta !== null && <Delta value={delta} onAccent={featured} />}
        </div>
        <p className={cn("mt-2 text-[10.5px] leading-snug sm:text-[11px]", featured ? "text-white/60" : "text-faint")}>
          {missing ? unavailableReason ?? "Geen gegevens beschikbaar" : period}
        </p>
      </div>
    </Link>
  );
}

function Delta({ value, onAccent }: { value: number; onAccent?: boolean }) {
  const up = value >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={cn(
      "tabular inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
      onAccent ? "bg-white/15 text-white" : up ? "bg-positive-soft text-positive" : "bg-negative-soft text-negative",
    )}>
      <Icon className="size-3" />
      {Math.abs(value).toLocaleString("nl-NL", { maximumFractionDigits: 1 })}%
    </span>
  );
}
