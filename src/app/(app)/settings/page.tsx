import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WooCard } from "@/components/store/woo-card";
import { StoreForm } from "@/components/store/store-form";
import { requireSession } from "@/lib/auth/session";
import { getLastSync, getStoreForUser, getWebhookStats, getWooForStore, webhookUrl } from "@/lib/store/queries";
import { WebhookCard } from "@/components/store/webhook-card";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user } = await requireSession();
  const store = (await getStoreForUser(user.id))!;
  const woo = await getWooForStore(store.id);
  const { lastSuccess } = await getLastSync(store.id);
  const wh = woo ? await getWebhookStats(store.id) : null;
  return (
    <>
      <PageHeader title="Settings" description="Profiel, webshopgegevens en koppelingen." />

      <h2 className="mb-3 text-sm font-medium text-muted">Koppelingen</h2>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
        <WooCard
          storeUrl={store.url}
          lastSync={lastSuccess?.finishedAt?.toISOString() ?? null}
          conn={woo ? { status: woo.status, keyHint: woo.keyHint, access: JSON.parse(woo.access), lastTestedAt: woo.lastTestedAt?.toISOString() ?? null, lastError: woo.lastError } : null}
        />
        {woo && <WebhookCard url={webhookUrl(store.id)} hasSecret={!!woo.webhookSecretEnc} stats={wh} />}
        <Card title="Andere koppelingen" subtitle="Buiten de huidige scope">
          <ul className="space-y-3 text-[13px]">
            {["WordPress", "Tracking / vervoerder", "E-mailprovider", "AliExpress"].map((n) => (
              <li key={n} className="flex items-center justify-between"><span className="text-muted">{n}</span><Badge>Niet nodig</Badge></li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-faint">Afgesproken: alleen koppelingen die nodig zijn om verkopen te volgen. Deze kunnen later worden toegevoegd.</p>
        </Card>
      </div>

      <h2 className="mb-3 mt-8 text-sm font-medium text-muted">Account</h2>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
        <Card title="Persoonlijk profiel" subtitle="Naam, e-mail, tijdzone en taal">
          <dl className="space-y-2 text-[13px]">
            <Row k="Naam" v={`${user.firstName} ${user.lastName}`} />
            <Row k="E-mailadres" v={user.email} />
            <Row k="Tijdzone" v={user.timezone} />
            <Row k="Taal" v="Nederlands" />
          </dl>
        </Card>
        <Card title="Webshopgegevens" subtitle="Naam, URL, valuta en land">
          <StoreForm defaults={{ name: store.name, url: store.url, email: store.email, currency: store.currency, country: store.country }} submitLabel="Opslaan" />
        </Card>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-faint">{k}</dt><dd className="text-right text-text">{v}</dd>
    </div>
  );
}
