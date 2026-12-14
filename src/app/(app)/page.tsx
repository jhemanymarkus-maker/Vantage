import { connection } from "next/server";
import { Greeting } from "@/components/dashboard/greeting";
import { DashboardOverview } from "@/components/dashboard/overview";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { AutomationOverview } from "@/components/dashboard/automation-overview";
import { ConnectionNotice } from "@/components/ui/connection-notice";
import { getWooCommerceConnection } from "@/lib/connections";
import { getAutomations } from "@/lib/automations";
import { requireSession } from "@/lib/auth/session";
import { getStoreForUser, getWooForStore } from "@/lib/store/queries";
import { getDashboardData } from "@/lib/dashboard";

export default async function DashboardPage() {
  await connection(); // per verzoek renderen: begroeting, datum en cijfers moeten actueel zijn
  const { user } = await requireSession();
  const store = (await getStoreForUser(user.id))!;
  const woo = await getWooCommerceConnection();
  const connected = woo.state === "connected";
  const data = connected ? await getDashboardData(store.id, user.timezone) : null;
  const w = await getWooForStore(store.id);
  const automations = await getAutomations(store.id, !!w, !!w?.webhookSecretEnc);

  return (
    <>
      <Greeting firstName={user.firstName} timeZone={user.timezone} />
      <ConnectionNotice connection={woo} />
      <DashboardOverview data={data} connected={connected} />
      <div className="mt-6 grid grid-cols-1 gap-3 lg:mt-4 lg:grid-cols-5 lg:gap-4">
        <div className="lg:col-span-3"><RecentActivity items={data?.recent ?? []} timeZone={user.timezone} /></div>
        <div className="lg:col-span-2"><AutomationOverview items={automations} /></div>
      </div>
    </>
  );
}
