import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasAccount } from "@/lib/auth/session";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "Account aanmaken" };

export default async function SetupPage() {
  if (await hasAccount()) redirect("/login");
  return (
    <>
      <h1 className="text-[28px] font-semibold tracking-[-0.03em]">Welkom bij Vantage</h1>
      <p className="mb-7 mt-1.5 text-sm text-muted">
        Maak je persoonlijke account aan. Dit kan maar één keer: daarna is aanmelden gesloten.
      </p>
      <SetupForm />
    </>
  );
}
