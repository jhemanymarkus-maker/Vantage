"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { Field } from "@/components/ui/field";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const { error } = await authClient.signIn.email({
      email: String(f.get("email")),
      password: String(f.get("password")),
    });
    if (error) {
      setBusy(false);
      // Bewust algemeen: we verklappen niet of het e-mailadres bestaat.
      setError(error.status === 429 ? "Te veel pogingen. Probeer het over een minuut opnieuw." : "E-mailadres of wachtwoord klopt niet.");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
      <Field label="E-mailadres" name="email" type="email" autoComplete="email" required />
      <Field label="Wachtwoord" name="password" type="password" autoComplete="current-password" required />
      {error && <p role="alert" className="rounded-xl bg-negative-soft px-4 py-3 text-sm text-negative">{error}</p>}
      <button type="submit" disabled={busy}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-sm font-semibold text-white transition-[background-color,transform] hover:bg-[#4a85f7] active:scale-[0.98] disabled:opacity-60">
        {busy && <Loader2 className="size-4 animate-spin" />} Inloggen
      </button>
    </form>
  );
}
