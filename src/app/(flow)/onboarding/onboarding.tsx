"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StoreForm, type StoreDefaults } from "@/components/store/store-form";
import { WooConnectForm } from "@/components/store/woo-connect-form";
import { cn } from "@/lib/cn";

export function Onboarding({ firstName, store }: { firstName: string; store: StoreDefaults | null }) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(store ? 2 : 1);
  const [url, setUrl] = useState(store?.url ?? "");
  const go = () => { router.replace("/"); router.refresh(); };

  return (
    <>
      <div className="mb-6 flex items-center gap-2" role="img" aria-label={`Stap ${step} van 2`}>
        {[1, 2].map((n) => <span key={n} className={cn("h-1.5 flex-1 rounded-full transition-colors", n <= step ? "bg-accent" : "bg-surface-3")} />)}
      </div>

      {step === 1 ? (
        <>
          <p className="text-sm text-faint">Stap 1 van 2</p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-[-0.03em]">Hoi {firstName}, vertel over je webshop</h1>
          <p className="mb-7 mt-1.5 text-sm text-muted">Deze gegevens gebruikt Vantage om je webshop te herkennen.</p>
          <StoreForm defaults={store ?? undefined} submitLabel="Doorgaan" onDone={(u) => { setUrl(u); setStep(2); }} />
        </>
      ) : (
        <>
          <p className="text-sm text-faint">Stap 2 van 2</p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-[-0.03em]">Koppel WooCommerce</h1>
          <p className="mb-7 mt-1.5 text-sm text-muted">Zo kan Vantage je bestellingen en verkochte producten lezen. Er wordt niets in je webshop gewijzigd.</p>
          <WooConnectForm storeUrl={url} onDone={go} />
          <button onClick={() => setStep(1)} className="mt-5 w-full text-center text-sm text-muted underline underline-offset-4">Webshopgegevens aanpassen</button>
          <button onClick={go} className="mt-3 w-full text-center text-xs text-faint underline underline-offset-4">Later koppelen, eerst naar het dashboard</button>
        </>
      )}
    </>
  );
}
