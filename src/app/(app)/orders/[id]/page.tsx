import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { requireSession } from "@/lib/auth/session";
import { getStoreForUser } from "@/lib/store/queries";
import { ORDER_STATUS, getOrder } from "@/lib/orders";

export const metadata: Metadata = { title: "Bestelling" };
const money = (n: string, c: string) => Number(n).toLocaleString("nl-NL", { style: "currency", currency: c });

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const { user } = await requireSession();
  const store = (await getStoreForUser(user.id))!;
  const o = await getOrder(store.id, Number(id));
  if (!o) notFound();
  const st = ORDER_STATUS[o.status] ?? { label: o.status, tone: "neutral" as const };
  const created = new Date(o.createdAt.endsWith("Z") ? o.createdAt : o.createdAt + "Z");

  return (
    <>
      <Link href="/orders" className="mb-4 inline-flex items-center gap-2 text-sm text-muted hover:text-text"><ArrowLeft className="size-4" /> Alle bestellingen</Link>
      <PageHeader title={`Bestelling #${o.number}`} description={created.toLocaleString("nl-NL", { timeZone: user.timezone, dateStyle: "full", timeStyle: "short" })} actions={<Badge tone={st.tone} dot>{st.label}</Badge>} />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
        <Card title="Producten" className="lg:col-span-2">
          <ul className="divide-y divide-line">
            {o.items.map((i, k) => (
              <li key={k} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{i.name}</p>
                  <p className="text-xs text-faint">{i.sku ? `SKU ${i.sku} · ` : ""}{i.quantity} stuk{i.quantity === 1 ? "" : "s"}{i.variationWooId ? " · variant" : ""}</p>
                </div>
                <span className="tabular shrink-0 text-sm">{money(i.total, o.currency)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm"><span className="text-muted">Totaal</span><span className="tabular text-lg font-semibold">{money(o.total, o.currency)}</span></div>
        </Card>
        <div className="space-y-3 lg:space-y-4">
          <Card title="Klant">
            <dl className="space-y-2 text-[13px]">
              <Row k="Naam" v={o.customerName ?? "—"} /><Row k="E-mail" v={o.customerEmail ?? "—"} /><Row k="Land" v={o.country ?? "—"} />
            </dl>
          </Card>
          <Card title="Betaling & status">
            <dl className="space-y-2 text-[13px]">
              <Row k="Betaalmethode" v={o.paymentMethod ?? "—"} /><Row k="WooCommerce-status" v={st.label} />
            </dl>
            <p className="mt-4 text-xs leading-relaxed text-faint">Vantage leest alleen mee. Statuswijzigingen doe je in WooCommerce zelf.</p>
          </Card>
        </div>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex items-center justify-between gap-4"><dt className="text-faint">{k}</dt><dd className="min-w-0 truncate text-right">{v}</dd></div>;
}
