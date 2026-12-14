"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WooConnectForm } from "./woo-connect-form";
import { disconnectWoo, retestWoo } from "@/lib/store/actions";

type Access = Record<string, "ok" | "denied" | "error">;
const LABELS: Record<string, string> = { orders: "Bestellingen", products: "Producten", customers: "Klanten", coupons: "Coupons" };

export function WooCard({ storeUrl, conn, lastSync }: {
  storeUrl: string;
  conn: { status: string; keyHint: string; access: Access; lastTestedAt: string | null; lastError: string | null } | null;
  lastSync?: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [replacing, setReplacing] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const refresh = () => router.refresh();

  const badge = !conn ? <Badge tone="warning" dot>Niet verbonden</Badge>
    : conn.status === "connected" ? <Badge tone="positive" dot>Verbonden</Badge> : <Badge tone="negative" dot>Fout</Badge>;

  return (
    <Card title="WooCommerce" subtitle="Bestellingen, producten en klanten" action={badge}>
      {!conn || replacing ? (
        <WooConnectForm storeUrl={storeUrl} onDone={() => { setReplacing(false); refresh(); }} />
      ) : (
        <>
          <dl className="space-y-2 text-[13px]">
            <Row k="Webshop" v={storeUrl.replace("https://", "")} />
            <Row k="Sleutel" v={`ck_••••${conn.keyHint}`} />
            <Row k="Laatst getest" v={conn.lastTestedAt ? new Date(conn.lastTestedAt).toLocaleString("nl-NL") : "Nog nooit"} />
            <Row k="Laatste synchronisatie" v={lastSync ? new Date(lastSync).toLocaleString("nl-NL") : "Nog niet gesynchroniseerd"} />
          </dl>
          {conn.status === "error" && conn.lastError && <p role="alert" className="mt-4 rounded-xl bg-negative-soft px-4 py-3 text-sm text-negative">{conn.lastError}</p>}
          {conn.status === "connected" && (
            <ul className="mt-4 grid grid-cols-2 gap-2 text-[13px]">
              {Object.entries(LABELS).map(([k, l]) => {
                const a = conn.access[k];
                return (
                  <li key={k} className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2">
                    {a === "ok" ? <Check className="size-4 text-positive" /> : <X className="size-4 text-negative" />}
                    <span>{l}</span>
                    <span className="ml-auto text-[11px] text-faint">{a === "ok" ? "leesbaar" : a === "denied" ? "geen toegang" : "fout"}</span>
                  </li>
                );
              })}
            </ul>
          )}
          {msg && <p role="status" className={`mt-4 rounded-xl px-4 py-3 text-sm ${msg.ok ? "bg-positive-soft text-positive" : "bg-negative-soft text-negative"}`}>{msg.text}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button disabled={pending} onClick={() => start(async () => { const r = await retestWoo(); setMsg({ ok: !!r?.ok, text: r?.message ?? "" }); refresh(); })}>
              {pending && <Loader2 className="size-4 animate-spin" />} Opnieuw testen
            </Button>
            <Button variant="ghost" onClick={() => setReplacing(true)}>Sleutels vervangen</Button>
            {!confirmOff
              ? <Button variant="ghost" className="text-negative" onClick={() => setConfirmOff(true)}>Verbreken</Button>
              : <Button variant="secondary" className="text-negative" disabled={pending}
                  onClick={() => start(async () => { const r = await disconnectWoo(); setConfirmOff(false); setMsg({ ok: !!r?.ok, text: r?.message ?? "" }); refresh(); })}>
                  Ja, verbreek en wis sleutels
                </Button>}
          </div>
        </>
      )}
    </Card>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-faint">{k}</dt><dd className="text-right text-text">{v}</dd>
    </div>
  );
}
