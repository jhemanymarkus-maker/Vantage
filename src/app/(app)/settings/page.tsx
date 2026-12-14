import type { Metadata } from "next";
import { Store, UserRound } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getWooCommerceConnection } from "@/lib/connections";
import { requireSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user } = await requireSession();
  const woo = await getWooCommerceConnection();
  const connected = woo.state === "connected";
  return (
    <>
      <PageHeader title="Settings" description="Profiel, webshopgegevens en koppelingen." />

      <h2 className="mb-3 text-sm font-medium text-muted">Koppelingen</h2>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
        <Card title="WooCommerce" subtitle="Bestellingen, producten en klanten"
          action={<Badge tone={connected ? "positive" : woo.state === "error" ? "negative" : "warning"} dot>
            {connected ? "Verbonden" : woo.state === "error" ? "Fout" : "Niet verbonden"}</Badge>}>
          <dl className="space-y-2 text-[13px]">
            <Row k="Laatste synchronisatie" v={woo.lastSync ? woo.lastSync.toLocaleString("nl-NL") : "Nog nooit"} />
            <Row k="Rechten" v="Alleen lezen (voorstel)" />
            <Row k="Ontbreekt" v={connected ? "Niets" : "Consumer Key en Consumer Secret"} />
          </dl>
          <Button variant="primary" className="mt-5 w-full sm:w-auto" unavailableReason="Het koppelformulier wordt gebouwd in fase 4">
            WooCommerce koppelen
          </Button>
        </Card>

        <Card title="Andere koppelingen" subtitle="Buiten de huidige scope">
          <ul className="space-y-3 text-[13px]">
            {["WordPress", "Tracking / vervoerder", "E-mailprovider", "AliExpress"].map((n) => (
              <li key={n} className="flex items-center justify-between">
                <span className="text-muted">{n}</span>
                <Badge>Niet nodig</Badge>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-faint">
            Afgesproken: alleen koppelingen die nodig zijn om verkopen te volgen. Deze kunnen later worden toegevoegd.
          </p>
        </Card>
      </div>

      <h2 className="mb-3 mt-8 text-sm font-medium text-muted">Account</h2>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
        <Card title="Persoonlijk profiel" subtitle="Naam, e-mail, tijdzone en taal" action={<UserRound className="size-4 text-faint" />}>
          <dl className="space-y-2 text-[13px]">
            <Row k="Naam" v={`${user.firstName} ${user.lastName}`} />
            <Row k="E-mailadres" v={user.email} />
            <Row k="Tijdzone" v={user.timezone} />
            <Row k="Taal" v="Nederlands" />
          </dl>
        </Card>
        <Card title="Webshopgegevens" subtitle="Naam, URL, valuta en land" action={<Store className="size-4 text-faint" />}>
          <p className="text-sm text-muted">Wordt gebouwd in fase 3 (onboarding).</p>
        </Card>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-faint">{k}</dt>
      <dd className="text-right text-text">{v}</dd>
    </div>
  );
}
