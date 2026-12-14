import type { Metadata } from "next";
import { ShoppingBag } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConnectionNotice } from "@/components/ui/connection-notice";
import { StatusTile } from "@/components/ui/status-tile";
import { TableShell } from "@/components/ui/table-shell";
import { getWooCommerceConnection } from "@/lib/connections";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage() {
  const woo = await getWooCommerceConnection();
  const reason = woo.state === "connected" ? "Geen bestellingen" : "Niet gekoppeld";
  return (
    <>
      <PageHeader title="Orders" description="Alle bestellingen uit WooCommerce, met status en details." />
      <ConnectionNotice connection={woo} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatusTile color="blue" label="Nieuw" value={null} hint={reason} />
        <StatusTile color="amber" label="Actie vereist" value={null} hint={reason} />
        <StatusTile color="violet" label="In behandeling" value={null} hint={reason} />
        <StatusTile color="green" label="Voltooid" value={null} hint={reason} />
      </div>
      <TableShell
        searchPlaceholder="Zoek op ordernummer of klant"
        columns={["Order", "Datum", "Klant", "Producten", "Totaal", "Betaling", "WooCommerce-status"]}
        empty={{
          icon: ShoppingBag,
          title: "Nog geen bestellingen",
          description: "Na het koppelen van WooCommerce verschijnen hier al je bestellingen, ook die van vóór de koppeling.",
          action: { label: "WooCommerce koppelen", href: "/settings" },
        }}
      />
    </>
  );
}
