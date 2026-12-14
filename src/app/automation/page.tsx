import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AUTOMATIONS } from "@/lib/automations";
import { AUTOMATION_STATUS } from "@/components/dashboard/automation-overview";

export const metadata: Metadata = { title: "Automation" };

export default function AutomationPage() {
  return (
    <>
      <PageHeader title="Automation" description="Alle automatische processen, hun status en laatste resultaat." />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
        {AUTOMATIONS.map((a) => {
          const s = AUTOMATION_STATUS[a.status];
          return (
            <Card key={a.id} title={a.name} action={<Badge tone={s.tone} dot>{s.label}</Badge>}>
              <p className="text-sm leading-relaxed text-muted">{a.description}</p>
              <dl className="mt-5 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-surface-2 p-3"><dt className="text-faint">Uitvoeringen</dt><dd className="tabular mt-1 font-semibold">—</dd></div>
                <div className="rounded-xl bg-surface-2 p-3"><dt className="text-faint">Laatste uitvoering</dt><dd className="mt-1 font-semibold">Nooit</dd></div>
              </dl>
              <p className="mt-4 text-xs text-faint">Configuratie nodig: WooCommerce-koppeling (fase 4–5).</p>
              <Button className="mt-4 w-full" unavailableReason="Beschikbaar na het koppelen van WooCommerce">Activeren</Button>
            </Card>
          );
        })}
      </div>
    </>
  );
}
