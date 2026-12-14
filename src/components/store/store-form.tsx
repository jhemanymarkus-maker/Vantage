"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { saveStore, type FormState } from "@/lib/store/actions";
import { Field } from "@/components/ui/field";

export type StoreDefaults = { name: string; url: string; email: string; currency: string; country: string };

const COUNTRIES = [["NL", "Nederland"], ["BE", "België"], ["DE", "Duitsland"], ["FR", "Frankrijk"], ["GB", "Verenigd Koninkrijk"], ["US", "Verenigde Staten"]] as const;
const selectCls = "h-12 w-full rounded-2xl bg-white/[0.04] px-4 text-base text-text ring-1 ring-white/10 focus:bg-white/[0.07] focus:outline-none focus:ring-2 focus:ring-accent sm:text-sm";

export function StoreForm({ defaults, submitLabel, onDone }: { defaults?: StoreDefaults; submitLabel: string; onDone?: (url: string) => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await saveStore(prev, fd);
    if (r?.ok && r.url) onDone?.(r.url);
    return r;
  }, null);
  const e = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4">
      <Field label="Naam van je webshop" name="name" defaultValue={defaults?.name} required error={e.name} />
      <Field label="Website-URL" name="url" defaultValue={defaults?.url} placeholder="https://jouwwebshop.nl" inputMode="url" autoCapitalize="none" required error={e.url}
        hint="Het openbare adres van je webshop." />
      <Field label="E-mailadres van de webshop" name="email" type="email" defaultValue={defaults?.email} required error={e.email} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="currency" className="mb-1.5 block text-[13px] font-medium text-muted">Valuta</label>
          <select id="currency" name="currency" defaultValue={defaults?.currency ?? "EUR"} className={selectCls}>
            <option value="EUR">Euro (€)</option><option value="GBP">Pond (£)</option><option value="USD">Dollar ($)</option>
          </select>
        </div>
        <div>
          <label htmlFor="country" className="mb-1.5 block text-[13px] font-medium text-muted">Land</label>
          <select id="country" name="country" defaultValue={defaults?.country ?? "NL"} className={selectCls}>
            {COUNTRIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </div>
      <p className="text-xs text-faint">Platform: WooCommerce (WordPress).</p>
      {state?.ok && !onDone && <p role="status" className="rounded-xl bg-positive-soft px-4 py-3 text-sm text-positive">Opgeslagen.</p>}
      {state && !state.ok && state.message && <p role="alert" className="rounded-xl bg-negative-soft px-4 py-3 text-sm text-negative">{state.message}</p>}
      <button type="submit" disabled={pending}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-sm font-semibold text-white transition-[background-color,transform] hover:bg-[#4a85f7] active:scale-[0.98] disabled:opacity-60">
        {pending && <Loader2 className="size-4 animate-spin" />} {submitLabel}
      </button>
    </form>
  );
}
