import type { Metadata } from "next";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConnectionNotice } from "@/components/ui/connection-notice";
import { StatusTile } from "@/components/ui/status-tile";
import { TableShell } from "@/components/ui/table-shell";
import { getWooCommerceConnection } from "@/lib/connections";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage() {
  const woo = await getWooCommerceConnection();
  const reason = woo.state === "connected" ? "Geen klanten" : "Niet gekoppeld";
  return (
    <>
      <PageHeader title="Customers" description="Klanten, hun bestelhistorie en totale bestedingen." />
      <ConnectionNotice connection={woo} />
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:gap-4">
        <StatusTile color="blue" label="Totaal klanten" value={null} hint={reason} />
        <StatusTile color="green" label="Nieuwe klanten" value={null} hint={reason} />
        <StatusTile color="violet" label="Terugkerende klanten" value={null} hint={reason} />
      </div>
      <TableShell
        searchPlaceholder="Zoek op naam of e-mailadres"
        columns={["Klant", "Bestellingen", "Totaal besteed", "Eerste bestelling", "Laatste bestelling"]}
        empty={{
          icon: Users,
          title: "Nog geen klanten",
          description: "Klantgegevens worden alleen getoond voor zover nodig voor je bestellingen.",
          action: { label: "WooCommerce koppelen", href: "/settings" },
        }}
      />
    </>
  );
}
