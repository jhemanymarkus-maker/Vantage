import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ConnectionNotice } from "@/components/ui/connection-notice";
import { PhaseNotice } from "@/components/ui/phase-notice";
import { getWooCommerceConnection } from "@/lib/connections";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const woo = await getWooCommerceConnection();
  return (
    <>
      <PageHeader title="Analytics" description="Verkoop per product en per periode. Bron: WooCommerce." />
      <ConnectionNotice connection={woo} />
      <PhaseNotice phase="Fase 14" title="Uitgebreide analyses volgen na de koppeling" items={[
        "Omzet, bestellingen en verkochte producten per dag, week, maand en jaar",
        "Verkoop per product, met vergelijking met de vorige periode",
        "Conversieratio en bezoekers alleen met een betrouwbare analyticskoppeling, die er nu niet is",
      ]} />
    </>
  );
}
