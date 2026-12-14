"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { connectWoo, type FormState } from "@/lib/store/actions";
import { Field } from "@/components/ui/field";

export function WooConnectForm({ storeUrl, onDone, label = "Verbinden en testen" }: { storeUrl: string; onDone?: () => void; label?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await connectWoo(prev, fd);
    if (r?.ok) onDone?.();
    return r;
  }, null);
  const e = state?.fieldErrors ?? {};
  return (
    <div className="space-y-5">
      <ol className="space-y-2 rounded-2xl bg-surface-2 p-4 text-[13px] leading-relaxed text-muted">
        <li><b className="text-text">1.</b> Ga in je WordPress-beheer naar <b className="text-text">WooCommerce → Instellingen → Geavanceerd → REST API</b>.</li>
        <li><b className="text-text">2.</b> Klik op <b className="text-text">Sleutel toevoegen</b>. Beschrijving: <i>Vantage</i>.</li>
        <li><b className="text-text">3.</b> Machtigingen: kies <b className="text-text">Lezen</b>. Dat is genoeg om je verkopen te volgen.</li>
        <li><b className="text-text">4.</b> Klik op <b className="text-text">Sleutel genereren</b> en plak de twee sleutels hieronder. Je ziet ze maar één keer.</li>
      </ol>
      <form action={action} className="space-y-4" autoComplete="off">
        <Field label="Website-URL" value={storeUrl} readOnly disabled hint="Overgenomen uit je webshopgegevens." />
        <Field label="Consumer Key" name="key" placeholder="ck_…" autoCapitalize="none" autoCorrect="off" spellCheck={false} required error={e.key} />
        <Field label="Consumer Secret" name="secret" type="password" placeholder="cs_…" autoCapitalize="none" autoCorrect="off" required error={e.secret} />
        {state && !state.ok && state.message && <p role="alert" className="rounded-xl bg-negative-soft px-4 py-3 text-sm text-negative">{state.message}</p>}
        {state?.ok && <p role="status" className="flex items-center gap-2 rounded-xl bg-positive-soft px-4 py-3 text-sm text-positive"><CheckCircle2 className="size-4" />{state.message}</p>}
        <button type="submit" disabled={pending}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-sm font-semibold text-white transition-[background-color,transform] hover:bg-[#4a85f7] active:scale-[0.98] disabled:opacity-60">
          {pending && <Loader2 className="size-4 animate-spin" />} {pending ? "Verbinding testen…" : label}
        </button>
      </form>
    </div>
  );
}
