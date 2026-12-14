import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AUTOMATION_STATUS } from "@/components/dashboard/automation-overview";
import { getAutomations } from "@/lib/automations";
import { requireSession } from "@/lib/auth/session";
import { getStoreForUser, getWooForStore } from "@/lib/store/queries";

export const metadata: Metadata = { title: "Automation" };

export default async function AutomationPage() {
  const { user } = await requireSession();
  const store = (await getStoreForUser(user.id))!;
  const w = await getWooForStore(store.id);
  const items = await getAutomations(store.id, !!w, !!w?.webhookSecretEnc);
  return (
    <>
      <PageHeader title="Automation" description="Alle automatische processen, hun status en laatste resultaat." />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
        {items.map((a) => {
          const s = AUTOMATION_STATUS[a.status];
          return (
            <Card key={a.id} title={a.name} action={<Badge tone={s.tone} dot>{s.label}</Badge>}>
              <p className="text-sm leading-relaxed text-muted">{a.description}</p>
              <dl className="mt-5 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-surface-2 p-3"><dt className="text-faint">Uitvoeringen</dt><dd className="tabular mt-1 font-semibold">{a.runs ?? "—"}</dd></div>
                <div className="rounded-xl bg-surface-2 p-3"><dt className="text-faint">Laatste uitvoering</dt><dd className="mt-1 font-semibold">{a.lastRun ? a.lastRun.toLocaleString("nl-NL", { timeZone: user.timezone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Nooit"}</dd></div>
              </dl>
              {a.lastError && <p role="alert" className="mt-4 rounded-xl bg-negative-soft px-3 py-2 text-xs text-negative">{a.lastError}</p>}
              {a.needs ? (
                <p className="mt-4 text-xs text-faint">Nog nodig: {a.needs}. <Link href={a.id === "manual-sync" ? "/products" : "/settings"} className="text-text underline underline-offset-4">Instellen</Link></p>
              ) : <p className="mt-4 text-xs text-faint">Goedkeuring vereist: nee. Er wordt alleen gelezen, nooit iets in je webshop gewijzigd.</p>}
            </Card>
          );
        })}
      </div>
    </>
  );
}
