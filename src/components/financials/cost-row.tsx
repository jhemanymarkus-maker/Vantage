"use client";

import { useActionState, useState } from "react";
import { Check, Loader2, Package } from "lucide-react";
import { saveProductCost, type CostState } from "@/lib/store/cost-actions";
import { cn } from "@/lib/cn";

const eur = (n: number) => n.toLocaleString("nl-NL", { style: "currency", currency: "EUR" });
const nl = (n: number | null) => (n === null ? "" : n.toFixed(2).replace(".", ","));
const parse = (v: string) => { const x = Number(v.replace(/[€\s]/g, "").replace(",", ".")); return Number.isFinite(x) && v.trim() !== "" ? x : null; };

/** Eén product: inkoop- en verzendkosten invullen en opslaan. Daarna gebruikt elke nieuwe bestelling deze kosten automatisch. */
export function CostRow({ p }: { p: { wooId: number; name: string; status: string; price: number | null; imageUrl: string | null; purchaseCost: number | null; shippingCost: number | null; changes: number } }) {
  const [state, action, pending] = useActionState<CostState, FormData>(saveProductCost, null);
  const [purchase, setPurchase] = useState(nl(p.purchaseCost));
  const [shipping, setShipping] = useState(nl(p.shippingCost));
  const pc = parse(purchase), sc = parse(shipping) ?? 0;
  const margin = p.price !== null && pc !== null ? p.price - pc - sc : null;
  const dirty = purchase !== nl(p.purchaseCost) || shipping !== nl(p.shippingCost);
  const saved = p.purchaseCost !== null && !dirty;

  return (
    <form action={action} className="grid grid-cols-1 items-center gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,0.9fr))_minmax(0,1fr)_auto] md:gap-4">
      <input type="hidden" name="wooId" value={p.wooId} />
      <div className="flex min-w-0 items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.imageUrl ? <img src={p.imageUrl} alt="" className="size-10 shrink-0 rounded-lg object-cover" loading="lazy" /> : <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white/[0.05]"><Package className="size-4 text-faint" /></span>}
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{p.name}</p>
          <p className="text-[11px] text-faint">Verkoopprijs {p.price !== null ? eur(p.price) : "onbekend"}{p.status !== "publish" ? " · concept" : ""}</p>
        </div>
      </div>
      <Money label="Inkoopprijs" name="purchase" value={purchase} onChange={setPurchase} placeholder="bijv. 18,40" required />
      <Money label="Verzending per stuk" name="shipping" value={shipping} onChange={setShipping} placeholder="0,00" />
      <div className="text-[13px]">
        <p className="text-[11px] text-faint md:hidden">Marge per stuk</p>
        <p className={cn("tabular font-medium", margin === null ? "text-faint" : margin >= 0 ? "text-positive" : "text-negative")}>
          {margin === null ? "—" : eur(margin)}
          {margin !== null && p.price ? <span className="ml-1 text-[11px] font-normal text-faint">({Math.round((margin / p.price) * 100)}%)</span> : null}
        </p>
        <p className="text-[10.5px] text-faint">voor btw en betaalkosten</p>
      </div>
      <div className="flex items-center gap-2 md:justify-end">
        {saved && !state && <span className="flex items-center gap-1 text-[11px] text-positive"><Check className="size-3.5" /> Opgeslagen</span>}
        {state && <span role={state.ok ? "status" : "alert"} className={cn("max-w-[11rem] text-[11px] leading-tight", state.ok ? "text-positive" : "text-negative")}>{state.message}</span>}
        <button type="submit" disabled={pending || !dirty || purchase.trim() === ""}
          className="btn-accent inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white disabled:opacity-40 disabled:[&::before]:hidden">
          {pending && <Loader2 className="size-3.5 animate-spin" />} Opslaan
        </button>
      </div>
    </form>
  );
}

function Money({ label, name, value, onChange, placeholder, required }: { label: string; name: string; value: string; onChange: (v: string) => void; placeholder: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] text-faint md:sr-only">{label}</span>
      <span className="relative block">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-faint">€</span>
        <input name={name} value={value} onChange={(e) => onChange(e.target.value)} inputMode="decimal" placeholder={placeholder} required={required} aria-label={label}
          className="tabular h-10 w-full rounded-xl bg-white/[0.04] pl-7 pr-3 text-base ring-1 ring-white/10 placeholder:text-faint focus:bg-white/[0.07] focus:outline-none focus:ring-2 focus:ring-accent sm:text-sm" />
      </span>
    </label>
  );
}
