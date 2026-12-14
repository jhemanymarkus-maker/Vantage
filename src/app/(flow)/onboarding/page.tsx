import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { getStoreForUser, getWooForStore } from "@/lib/store/queries";
import { Onboarding } from "./onboarding";

export const metadata: Metadata = { title: "Instellen" };

export default async function OnboardingPage() {
  const { user } = await requireSession();
  const store = await getStoreForUser(user.id);
  const woo = store ? await getWooForStore(store.id) : null;
  if (store && woo?.status === "connected") redirect("/");
  return (
    <Onboarding
      firstName={user.firstName}
      store={store ? { name: store.name, url: store.url, email: store.email, currency: store.currency, country: store.country } : null}
    />
  );
}
