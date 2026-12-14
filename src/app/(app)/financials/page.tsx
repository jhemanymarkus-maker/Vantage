import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Package, Wallet } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConnectionNotice } from "@/components/ui/connection-notice";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { CostRow } from "@/components/financials/cost-row";
import { FeeForm } from "@/components/financials/fee-form";
import { getWooCommerceConnection } from "@/lib/connections";
import { requireSession } from "@/lib/auth/session";
import { getLastSync, getStoreForUser } from "@/lib/store/queries";
import { RANGES } from "@/lib/analytics";
import { getFinancials, getProductCosts } from "@/lib/financials";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Financials" };
const eur = (n: number) => n.toLocaleString("nl-NL", { style: "currency", currency: "EUR" });

export default async function FinancialsPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const { periode } = await searchParams;
  const { user } = await requireSession();
  const store = (await getStoreForUser(user.id))!;
  const woo = await getWooCommerceConnection();
  const { lastSuccess } = await getLastSync(store.id);
  const range = RANGES.find((r) => r.key === periode) ?? RANGES[1];
  const fee = { pct: store.paymentFeePct === null ? null : Number(store.paymentFeePct), fixed: store.paymentFeeFixed === null ? null : Number(store.paymentFeeFixed) };
  const f = lastSuccess ? await getFinancials(store.id, user.timezone, range.key, fee) : null;
  const products = lastSuccess ? await getProductCosts(store.id) : [];
  const missingCost = products.filter((p) => p.purchaseCost === null).length;
  const period = `Laatste ${range.label}`;
  const reason = woo.state === "not_configured" ? "WooCommerce nog niet gekoppeld" : "Start de eerste synchronisatie";

  const missing: string[] = [];
  if (f && f.itemsWithCost < f.items) missing.push(`${f.items - f.itemsWithCost} van ${f.items} verkochte stuks hebben nog geen inkoopprijs`);
  if (f && f.paymentFees === null) missing.push("betaalkosten zijn niet ingevuld");
  if (f && f.taxUnknownOrders > 0) missing.push(`van ${f.taxUnknownOrders} bestelling(en) is de btw nog niet opgehaald (synchroniseer opnieuw)`);

  return (
    <>
      <PageHeader title="Financials" description="Omzet, kosten, marge en winst. Je kosten vul je één keer in; daarna rekent Vantage elke bestelling automatisch door." />
      <ConnectionNotice connection={woo} />

      <nav aria-label="Periode" className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {RANGES.map((r) => (
          <Link key={r.key} href={r.key === "30d" ? "/financials" : `/financials?periode=${r.key}`} aria-current={range.key === r.key ? "page" : undefined}
            className={cn("shrink-0 rounded-full px-4 py-2 text-[13px] font-medium transition-colors", range.key === r.key ? "btn-accent text-white" : "btn-glass text-muted hover:text-text")}>{r.label}</Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard index={0} featured label={f && !f.complete ? "Geschatte winst" : "Nettowinst"} value={f ? eur(f.profit) : null} period={f ? (f.complete ? period : `${period} · onvolledig, zie hieronder`) : period} href="#kosten" unavailableReason={reason} />
        <StatCard index={1} label="Netto omzet" value={f ? eur(f.netRevenue) : null} period={`${period} · excl. btw en terugbetalingen`} href="/analytics" unavailableReason={reason} />
        <StatCard index={2} label="Totale kosten" value={f ? eur(f.purchase + f.shippingCost + (f.paymentFees ?? 0)) : null} period={`${period} · inkoop, verzending, betaling`} href="#kosten" unavailableReason={reason} />
        <StatCard index={3} label="Marge" value={f && f.marginPct !== null ? `${f.marginPct.toLocaleString("nl-NL", { maximumFractionDigits: 1 })}%` : null} period="Winst gedeeld door netto omzet" href="#kosten" unavailableReason={f ? "Nog geen omzet in deze periode" : reason} />
      </div>

      {f && (
        <div className={cn("glass rise mt-4 flex items-start gap-3 rounded-2xl p-4 text-sm", missing.length ? "" : "")}>
          {missing.length ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-positive" />}
          <p className="text-muted">{missing.length
            ? <>Deze winst is een <b className="text-text">schatting</b>: {missing.join("; ")}. Advertentiekosten worden niet meegerekend.</>
            : <>Alle kosten zijn bekend voor deze periode. Advertentiekosten worden niet meegerekend.</>}</p>
        </div>
      )}

      {f && (
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-5 lg:gap-4">
          <Card title="Van omzet naar winst" subtitle={period} className="lg:col-span-3">
            <dl className="space-y-2.5 text-[13px]">
              <Line k="Bruto verkoop" v={eur(f.gross)} hint="incl. btw en verzending, inclusief later terugbetaalde bestellingen" />
              <Line k="Terugbetalingen" v={`− ${eur(f.refunds)}`} />
              <Line k="Btw" v={`− ${eur(f.tax)}`} hint={f.taxUnknownOrders ? "onvolledig" : undefined} />
              <Line k="Netto omzet" v={eur(f.netRevenue)} strong />
              <Line k="Inkoopkosten" v={`− ${eur(f.purchase)}`} hint={f.itemsWithCost < f.items ? `${f.items - f.itemsWithCost} stuks zonder prijs` : undefined} />
              <Line k="Verzendkosten (jouw kosten)" v={`− ${eur(f.shippingCost)}`} />
              <Line k="Betaalkosten" v={f.paymentFees === null ? "niet ingevuld" : `− ${eur(f.paymentFees)}`} hint={f.paymentFees === null ? undefined : `${f.feeOrders} bestellingen`} />
              <Line k="Advertentiekosten" v="niet meegerekend" />
              <Line k={f.complete ? "Nettowinst" : "Geschatte nettowinst"} v={eur(f.profit)} strong tone={f.profit >= 0 ? "pos" : "neg"} />
            </dl>
            <p className="mt-4 text-[11px] text-faint">Klanten betaalden {eur(f.shippingCharged)} aan verzendkosten; dat zit in de bruto verkoop.</p>
          </Card>
          <Card title="Betaalkosten" subtitle="Eén keer instellen, geldt voor elke bestelling" className="lg:col-span-2">
            <FeeForm pct={fee.pct} fixed={fee.fixed} />
          </Card>
        </div>
      )}

      {f && f.perProduct.length > 0 && (
        <div className="mt-4">
          <Card title="Winst per product" subtitle={period}>
            <ul className="divide-y divide-line">
              {f.perProduct.map((p) => (
                <li key={p.wooId} className="flex items-center justify-between gap-4 py-3 text-[13px] first:pt-0 last:pb-0">
                  <span className="min-w-0 truncate font-medium">{p.name}<span className="ml-2 font-normal text-faint">{p.items} st</span></span>
                  <span className="tabular flex shrink-0 gap-4 text-right">
                    <span className="text-muted">{eur(p.revenue)}</span>
                    <span className={cn("w-24", p.profit === null ? "text-faint" : p.profit >= 0 ? "text-positive" : "text-negative")}>{p.profit === null ? "kosten onbekend" : eur(p.profit)}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-faint">Omzet per product is incl. btw; winst per product is omzet min inkoop en verzending (vóór btw en betaalkosten).</p>
          </Card>
        </div>
      )}

      <div id="kosten" className="mt-4 scroll-mt-24">
        <Card title="Kosten per product" subtitle={missingCost ? `${missingCost} product(en) zonder inkoopprijs` : "Alle producten hebben een inkoopprijs"}>
          {products.length === 0 ? (
            <EmptyState compact icon={Wallet} title="Nog geen producten" description={reason + ". Daarna vul je hier per product je inkoopprijs in."} />
          ) : (
            <>
              <div className="mb-3 hidden grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,0.9fr))_minmax(0,1fr)_auto] gap-4 text-[11px] uppercase tracking-[0.06em] text-faint md:grid">
                <span>Product</span><span>Inkoopprijs</span><span>Verzending per stuk</span><span>Marge per stuk</span><span className="w-[5.5rem]" />
              </div>
              <div className="divide-y divide-line">{products.map((p) => <CostRow key={p.wooId} p={p} />)}</div>
              <div className="mt-4 flex items-start gap-3 rounded-xl bg-white/[0.03] p-3 text-[12px] leading-relaxed text-muted">
                <Package className="mt-0.5 size-4 shrink-0 text-faint" />
                <p>Je vult de prijs één keer in. <b className="text-text">Elke nieuwe bestelling gebruikt automatisch de laatst opgeslagen prijs.</b> De eerste keer geldt de prijs ook voor eerdere bestellingen. Pas je de prijs later aan, dan geldt de nieuwe prijs vanaf dat moment en houden oude bestellingen hun oude prijs. Een correctie binnen 15 minuten overschrijft de vorige invoer.</p>
              </div>
            </>
          )}
        </Card>
      </div>
    </>
  );
}

function Line({ k, v, hint, strong, tone }: { k: string; v: string; hint?: string; strong?: boolean; tone?: "pos" | "neg" }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4", strong && "border-t border-line pt-2.5")}>
      <dt className={cn(strong ? "font-semibold text-text" : "text-muted")}>{k}{hint && <span className="ml-2 text-[11px] font-normal text-faint">{hint}</span>}</dt>
      <dd className={cn("tabular shrink-0", strong && "text-base font-semibold", tone === "pos" && "text-positive", tone === "neg" && "text-negative")}>{v}</dd>
    </div>
  );
}
