import { cn } from "@/lib/cn";

const accents = {
  blue: "from-[#6ea0ff] to-[#3676f6]",
  amber: "from-[#ffd98f] to-[#f5c16c]",
  violet: "from-[#b8abff] to-[#7c5cff]",
  green: "from-[#a8f5cf] to-[#77e6b0]",
  red: "from-[#ff9a9e] to-[#f16d72]",
} as const;

/** Statuskaart met gekleurde bovenrand, zoals de orderstatus-kaarten uit de referenties. */
export function StatusTile({ label, value, display, hint, color, index = 0 }: {
  label: string; value: number | null; display?: string; hint: string; color: keyof typeof accents; index?: number;
}) {
  return (
    <div className="glass rise overflow-hidden rounded-2xl p-4" style={{ "--i": index } as React.CSSProperties}>
      <span aria-hidden className={cn("absolute inset-x-0 top-0 h-1 bg-gradient-to-r", accents[color])} />
      <p className="text-xs text-muted">{label}</p>
      <p className={cn("tabular mt-3 text-2xl font-semibold tracking-[-0.03em]", value === null && !display && "text-faint")}>
        {display ?? (value === null ? "—" : value.toLocaleString("nl-NL"))}
      </p>
      <p className="mt-1 text-[11px] text-faint">{hint}</p>
    </div>
  );
}
