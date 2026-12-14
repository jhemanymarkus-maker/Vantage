import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession, hasAccount } from "@/lib/auth/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Inloggen" };

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  if (!(await hasAccount())) redirect("/setup");
  return (
    <>
      <h1 className="text-[28px] font-semibold tracking-[-0.03em]">Welkom terug</h1>
      <p className="mb-7 mt-1.5 text-sm text-muted">Log in om je webshop te bekijken.</p>
      <LoginForm />
    </>
  );
}
