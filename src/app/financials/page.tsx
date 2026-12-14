import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { PhaseNotice } from "@/components/ui/phase-notice";

export const metadata: Metadata = { title: "Financials" };

export default function FinancialsPage() {
  return (
    <>
      <PageHeader title="Financials" description="Omzet, kosten, marge en winst, alleen als de gegevens compleet zijn." />
      <PhaseNotice phase="Fase 14" title="Nog niet beschikbaar" items={[
        "Bruto verkoop, netto omzet en terugbetalingen komen uit WooCommerce",
        "Inkoop-, verzend-, betaal- en advertentiekosten zijn nog niet bekend",
        "Winst wordt pas getoond als alle kosten bekend zijn; anders staat er duidelijk dat het een schatting is",
      ]} />
    </>
  );
}
