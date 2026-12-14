import { Clock } from "lucide-react";
import { Card } from "./card";

/** Eerlijke melding voor onderdelen die in een latere fase gebouwd worden (CLAUDE.md §21). */
export function PhaseNotice({ phase, title, items }: { phase: string; title: string; items: string[] }) {
  return (
    <Card>
      <div className="flex items-start gap-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-[#7ea6ff]">
          <Clock className="size-[18px]" />
        </span>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-faint">{phase}</p>
          <p className="mt-1 text-[15px] font-semibold">{title}</p>
          <ul className="mt-3 space-y-1.5 text-sm text-muted">
            {items.map((i) => (
              <li key={i} className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-faint" />{i}</li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
