import { connection } from "next/server";
import { History } from "lucide-react";
import { Greeting } from "@/components/dashboard/greeting";
import { DashboardOverview, type DashboardMetrics } from "@/components/dashboard/overview";
import { AutomationOverview } from "@/components/dashboard/automation-overview";
import { ConnectionNotice } from "@/components/ui/connection-notice";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getWooCommerceConnection } from "@/lib/connections";
import { AUTOMATIONS } from "@/lib/automations";
import { requireSession } from "@/lib/auth/session";

const NO_DATA: DashboardMetrics = {
  revenue: null, netRevenue: null, orders: null, itemsSold: null, avgOrderValue: null,
  needsAction: null, inProgress: null, itemsSoldSeries: null, revenueSeries: null,
};

export default async function DashboardPage() {
  await connection(); // altijd per verzoek renderen: begroeting en datum moeten actueel zijn
  const { user } = await requireSession();
  const woo = await getWooCommerceConnection();
  const connected = woo.state === "connected";

  return (
    <>
      <Greeting firstName={user.firstName} timeZone={user.timezone} />
      <ConnectionNotice connection={woo} />
      <DashboardOverview metrics={NO_DATA} connected={connected} />

      <div className="mt-6 grid grid-cols-1 gap-3 lg:mt-4 lg:grid-cols-5 lg:gap-4">
        <div className="lg:col-span-3">
          <Card title="Recente activiteit" subtitle="Laatste gebeurtenissen in je webshop">
            <EmptyState compact icon={History} title="Nog geen activiteit"
              description="Nieuwe bestellingen en synchronisaties verschijnen hier zodra WooCommerce gekoppeld is." />
          </Card>
        </div>
        <div className="lg:col-span-2">
          <AutomationOverview items={AUTOMATIONS} />
        </div>
      </div>
    </>
  );
}
