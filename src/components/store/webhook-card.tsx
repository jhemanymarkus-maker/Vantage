"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, KeyRound, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createWebhookSecret } from "@/lib/store/actions";

const TOPICS = ["Bestelling aangemaakt", "Bestelling bijgewerkt", "Product aangemaakt", "Product bijgewerkt"];

export function WebhookCard({ url, hasSecret, stats }: {
  url: string; hasSecret: boolean;
  stats: { processed: number; failed: number; lastOk: string | null; lastError: string | null; lastPing: string | null; lastRejected: string | null; rejectedError: string | null } | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [secret, setSecret] = useState<string | null>(null);
  const [confirmNew, setConfirmNew] = useState(false);
  const active = (stats?.processed ?? 0) > 0;
  const rejectedRecently = !!stats?.lastRejected && (!stats.lastOk || new Date(stats.lastRejected) > new Date(stats.lastOk));

  const generate = () => start(async () => {
    const r = await createWebhookSecret();
    if (r?.secret) setSecret(r.secret);
    setConfirmNew(false);
    router.refresh();
  });

  return (
    <Card title="Automatisch bijwerken" subtitle="WooCommerce-webhooks"
      action={active ? <Badge tone="positive" dot>Actief</Badge> : hasSecret ? <Badge tone="warning" dot>Wacht op eerste bericht</Badge> : <Badge dot>Nog instellen</Badge>}>
      <p className="text-sm leading-relaxed text-muted">Met webhooks meldt je webshop elke bestelling en productwijziging direct aan Vantage. Je hoeft dan niet meer zelf te synchroniseren.</p>

      <div className="mt-4 space-y-3">
        <CopyRow label="Aflever-URL" value={url} />
        {secret ? (
          <>
            <CopyRow label="Geheim" value={secret} />
            <p className="rounded-xl bg-warning-soft px-4 py-3 text-xs text-warning">Kopieer dit geheim nu. Het wordt hierna niet meer getoond.</p>
          </>
        ) : hasSecret ? (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 px-3 py-2.5 text-[13px]">
            <span className="text-faint">Geheim</span><span className="text-muted">Ingesteld (verborgen)</span>
          </div>
        ) : null}
        {!hasSecret || confirmNew ? (
          <Button variant="primary" disabled={pending} onClick={generate}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
            {confirmNew ? "Ja, maak een nieuw geheim" : "Geheim maken"}
          </Button>
        ) : !secret && (
          <Button variant="ghost" onClick={() => setConfirmNew(true)}>Nieuw geheim maken</Button>
        )}
        {confirmNew && <p className="text-xs text-faint">Let op: daarna moet je het nieuwe geheim ook in alle webhooks in WooCommerce invullen.</p>}
      </div>

      {rejectedRecently && <p role="alert" className="mt-4 rounded-xl bg-negative-soft px-4 py-3 text-sm text-negative">WooCommerce heeft een bericht gestuurd, maar Vantage heeft het geweigerd om {new Date(stats!.lastRejected!).toLocaleString("nl-NL")}. {stats!.rejectedError}</p>}
      {!active && stats?.lastPing && !rejectedRecently && <p role="status" className="mt-4 rounded-xl bg-positive-soft px-4 py-3 text-sm text-positive">Testbericht van WooCommerce ontvangen om {new Date(stats.lastPing).toLocaleString("nl-NL")}. Het adres werkt. Wijzig nu iets aan een product om het geheim te controleren.</p>}

      {(hasSecret || secret) && (
        <ol className="mt-5 space-y-2 rounded-2xl bg-surface-2 p-4 text-[13px] leading-relaxed text-muted">
          <li><b className="text-text">1.</b> Ga naar <b className="text-text">WooCommerce → Instellingen → Geavanceerd → Webhooks → Webhook toevoegen</b>.</li>
          <li><b className="text-text">2.</b> Status <b className="text-text">Actief</b>, API-versie <b className="text-text">WP REST API Integratie v3</b>. Plak de aflever-URL en het geheim.</li>
          <li><b className="text-text">3.</b> Maak er 4, met als onderwerp: {TOPICS.map((t, i) => <span key={t}><b className="text-text">{t}</b>{i < TOPICS.length - 1 ? ", " : "."}</span>)}</li>
          <li><b className="text-text">4.</b> Wijzig daarna iets kleins aan een product en sla het op. Binnen enkele seconden staat deze kaart op <b className="text-text">Actief</b>.</li>
        </ol>
      )}

      {stats && (stats.processed > 0 || stats.failed > 0) && (
        <dl className="mt-4 space-y-2 text-[13px]">
          <div className="flex justify-between gap-4"><dt className="text-faint">Verwerkte berichten</dt><dd className="tabular">{stats.processed}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-faint">Laatst ontvangen</dt><dd>{stats.lastOk ? new Date(stats.lastOk).toLocaleString("nl-NL") : "—"}</dd></div>
          {stats.failed > 0 && <div className="flex justify-between gap-4"><dt className="text-faint">Mislukt</dt><dd className="text-negative">{stats.failed}{stats.lastError ? ` · ${stats.lastError}` : ""}</dd></div>}
        </dl>
      )}
    </Card>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-xl bg-surface-2 py-1.5 pl-3 pr-1.5 text-[13px]">
      <span className="shrink-0 text-faint">{label}</span>
      <code className="min-w-0 flex-1 truncate text-right font-mono text-xs text-text">{value}</code>
      <button type="button" aria-label={`${label} kopiëren`}
        onClick={async () => { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-3 hover:text-text">
        {copied ? <Check className="size-4 text-positive" /> : <Copy className="size-4" />}
      </button>
    </div>
  );
}
