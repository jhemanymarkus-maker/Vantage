import { cn } from "@/lib/cn";

export type Tone = "neutral" | "accent" | "positive" | "negative" | "warning";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-3 text-muted",
  accent: "bg-accent-soft text-[#7ea6ff]",
  positive: "bg-positive-soft text-positive",
  negative: "bg-negative-soft text-negative",
  warning: "bg-warning-soft text-warning",
};

/** Statuslabel. Kleur is functioneel en altijd vergezeld van tekst (CLAUDE.md §3). */
export function Badge({ tone = "neutral", dot, className, children }: {
  tone?: Tone; dot?: boolean; className?: string; children: React.ReactNode;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium leading-none whitespace-nowrap", tones[tone], className)}>
      {dot && <span className={cn("size-1.5 rounded-full bg-current", tone === "positive" && "pulse-dot")} aria-hidden />}
      {children}
    </span>
  );
}
