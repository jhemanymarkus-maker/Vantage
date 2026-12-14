import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { StatusTile } from "@/components/ui/status-tile";
import { requireSession } from "@/lib/auth/session";
import { getStoreForUser } from "@/lib/store/queries";
import { getCustomer } from "@/lib/customers";
import { ORDER_STATUS } from "@/lib/orders";

export const metadata: Metadata = { title: "Klant" };
const money = (n: number | string, c = "EUR") => Number(n).toLocaleString("nl-NL", { style: "currency", currency: c });
const iso = (v: string) => new Date(v.endsWith("Z") || v.includes("+") ? v : v + "Z");

export default async function CustomerDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{32}$/.test(id)) notFound();
  const { user } = await requireSession();
  const store = (await getStoreForUser(user.id))!;
  const c = await getCustomer(store.id, id);
  if (!c) notFound();
  const fmt = (v: string) => iso(v).toLocaleDateString("nl-NL", { timeZone: user.timezone, day: "numeric", month: "short", year: "numeric" });
  return (
    <>
      <Link href="/customers" className="mb-4 inline-flex items-center gap-2 text-sm text-muted hover:text-text"><ArrowLeft className="size-4" /> Alle klanten</Link>
      <PageHeader title={c.name ?? c.email} description={c.email} actions={c.orders >= 2 ? <Badge tone="positive" dot>Terugkerende klant</Badge> : <Badge tone="accent" dot>Eerste aankoop</Badge>} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatusTile index={0} color="violet" label="Bestellingen" value={c.orders} hint="Betaald, lopend of afgerond" />
        <StatusTile index={1} color="green" label="Totaal besteed" value={null} display={money(c.spent, c.currency)} hint="Betaald, lopend of afgerond" />
        <StatusTile index={2} color="blue" label="Eerste bestelling" value={null} display={fmt(c.firstAt)} hint="Klant sinds" />
        <StatusTile index={3} color="amber" label="Laatste bestelling" value={null} display={fmt(c.lastAt)} hint="Meest recent" />
      </div>
      <Card title="Bestelhistorie" subtitle="Alle bestellingen van deze klant">
        <ul className="divide-y divide-line">
          {c.orderList.map((o) => {
            const st = ORDER_STATUS[o.status] ?? { label: o.status, tone: "neutral" as const };
            return (
              <li key={o.wooId} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <Link href={`/orders/${o.wooId}`} className="min-w-0 hover:underline"><span className="font-medium">#{o.number}</span>
                  <span className="ml-3 text-xs text-faint">{iso(o.createdAt).toLocaleString("nl-NL", { timeZone: user.timezone, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span></Link>
                <span className="flex shrink-0 items-center gap-3"><span className="tabular text-sm">{money(o.total, o.currency)}</span><Badge tone={st.tone} dot>{st.label}</Badge></span>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
