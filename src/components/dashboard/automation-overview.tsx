import { Badge, type Tone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export type AutomationStatus = "active" | "running" | "awaiting" | "setup" | "failed" | "disabled";

export const AUTOMATION_STATUS: Record<AutomationStatus, { label: string; tone: Tone }> = {
  active: { label: "Actief", tone: "positive" },
  running: { label: "In uitvoering", tone: "accent" },
  awaiting: { label: "Wacht op goedkeuring", tone: "warning" },
  setup: { label: "Nog instellen", tone: "neutral" },
  failed: { label: "Mislukt", tone: "negative" },
  disabled: { label: "Uitgeschakeld", tone: "neutral" },
};

export type AutomationItem = { id: string; name: string; description: string; status: AutomationStatus };

/** Klein overzicht (CLAUDE.md §6.4). Een proces is pas "Actief" als het ingesteld én getest is. */
export function AutomationOverview({ items }: { items: AutomationItem[] }) {
  return (
    <Card title="Automatiseringen" subtitle="Processen en hun status" href="/automation">
      <ul className="divide-y divide-line">
        {items.map((a) => {
          const s = AUTOMATION_STATUS[a.status];
          return (
            <li key={a.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{a.name}</p>
                <p className="truncate text-xs text-faint">{a.description}</p>
              </div>
              <Badge tone={s.tone} dot>{s.label}</Badge>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
