import { cn } from "@/lib/cn";

const accents = {
  blue: "before:bg-[#3676f6]",
  amber: "before:bg-[#f5c16c]",
  violet: "before:bg-[#9b8cf5]",
  green: "before:bg-[#77e6b0]",
  red: "before:bg-[#f16d72]",
} as const;

/** Statuskaart met gekleurde bovenrand, zoals de orderstatus-kaarten uit de referenties. */
export function StatusTile({ label, value, hint, color }: {
  label: string; value: number | null; hint: string; color: keyof typeof accents;
}) {
  return (
    <div className={cn(
      "relative overflow-hidden rounded-2xl bg-surface p-4 ring-1 ring-line before:absolute before:inset-x-0 before:top-0 before:h-1",
      accents[color],
    )}>
      <p className="text-xs text-muted">{label}</p>
      <p className={cn("tabular mt-3 text-2xl font-semibold tracking-[-0.03em]", value === null && "text-faint")}>
        {value === null ? "—" : value.toLocaleString("nl-NL")}
      </p>
      <p className="mt-1 text-[11px] text-faint">{hint}</p>
    </div>
  );
}
