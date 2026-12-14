import type { Metadata } from "next";
import { Package } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ConnectionNotice } from "@/components/ui/connection-notice";
import { TableShell } from "@/components/ui/table-shell";
import { getWooCommerceConnection } from "@/lib/connections";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage() {
  const woo = await getWooCommerceConnection();
  return (
    <>
      <PageHeader title="Products" description="Je producten met verkochte aantallen, omzet en wanneer ze verkocht zijn." />
      <ConnectionNotice connection={woo} />
      <TableShell
        searchPlaceholder="Zoek op productnaam of SKU"
        columns={["Product", "SKU", "Prijs", "Verkocht", "Omzet", "Laatst verkocht", "Status"]}
        empty={{
          icon: Package,
          title: "Nog geen producten geladen",
          description: "Na het koppelen van WooCommerce zie je hier per product hoeveel er verkocht is en wanneer.",
          action: { label: "WooCommerce koppelen", href: "/settings" },
        }}
      />
    </>
  );
}
