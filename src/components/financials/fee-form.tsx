"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { savePaymentFees, type CostState } from "@/lib/store/cost-actions";
import { cn } from "@/lib/cn";

const nl = (n: number | null) => (n === null ? "" : String(n).replace(".", ","));

export function FeeForm({ pct, fixed }: { pct: number | null; fixed: number | null }) {
  const [state, action, pending] = useActionState<CostState, FormData>(savePaymentFees, null);
  const field = "tabular h-10 w-full rounded-xl bg-white/[0.04] px-3 text-base ring-1 ring-white/10 placeholder:text-faint focus:bg-white/[0.07] focus:outline-none focus:ring-2 focus:ring-accent sm:text-sm";
  return (
    <form action={action} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className="mb-1 block text-[11px] text-faint">Percentage per bestelling</span>
          <span className="relative block"><input name="pct" defaultValue={nl(pct)} inputMode="decimal" placeholder="bijv. 1,5" className={cn(field, "pr-7")} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-faint">%</span></span></label>
        <label className="block"><span className="mb-1 block text-[11px] text-faint">Vast bedrag per bestelling</span>
          <span className="relative block"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-faint">€</span><input name="fixed" defaultValue={nl(fixed)} inputMode="decimal" placeholder="bijv. 0,25" className={cn(field, "pl-7")} /></span></label>
      </div>
      <p className="text-[11px] leading-relaxed text-faint">Vind je tarief in je Stripe-dashboard. Laat leeg als je het niet weet: dan blijft de winst gemarkeerd als schatting.</p>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-accent inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white disabled:opacity-50">
          {pending && <Loader2 className="size-3.5 animate-spin" />} Opslaan
        </button>
        {state && <span role={state.ok ? "status" : "alert"} className={cn("text-[11px]", state.ok ? "text-positive" : "text-negative")}>{state.message}</span>}
      </div>
    </form>
  );
}
