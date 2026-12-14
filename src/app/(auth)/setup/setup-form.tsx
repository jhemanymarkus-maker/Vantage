"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { Field } from "@/components/ui/field";

const ZONES = [
  ["Europe/Amsterdam", "Nederland / België (Amsterdam)"],
  ["Europe/London", "Verenigd Koninkrijk (Londen)"],
  ["Europe/Berlin", "Duitsland (Berlijn)"],
  ["Europe/Paris", "Frankrijk (Parijs)"],
  ["America/New_York", "Oost-VS (New York)"],
  ["America/Los_Angeles", "West-VS (Los Angeles)"],
  ["Asia/Dubai", "Dubai"],
  ["Asia/Shanghai", "China (Shanghai)"],
] as const;

export function SetupForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const detected = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "Europe/Amsterdam";
  const defaultZone = ZONES.some(([z]) => z === detected) ? detected : "Europe/Amsterdam";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    const errs: Record<string, string> = {};
    if (password.length < 10) errs.password = "Minimaal 10 tekens.";
    if (password !== String(f.get("confirm"))) errs.confirm = "De wachtwoorden zijn niet gelijk.";
    setFieldErr(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    const firstName = String(f.get("firstName")).trim();
    const lastName = String(f.get("lastName")).trim();
    const { error } = await authClient.signUp.email({
      email: String(f.get("email")).trim(),
      password,
      name: `${firstName} ${lastName}`.trim(),
      firstName,
      lastName,
      timezone: String(f.get("timezone")),
      language: "nl",
    });
    if (error) {
      setBusy(false);
      setError("Account aanmaken is niet gelukt. Bestaat er al een account? Ga dan naar inloggen.");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Voornaam" name="firstName" autoComplete="given-name" required />
        <Field label="Achternaam" name="lastName" autoComplete="family-name" required />
      </div>
      <Field label="E-mailadres" name="email" type="email" autoComplete="email" required />
      <Field label="Wachtwoord" name="password" type="password" autoComplete="new-password" required minLength={10}
        hint="Minimaal 10 tekens." error={fieldErr.password} />
      <Field label="Herhaal wachtwoord" name="confirm" type="password" autoComplete="new-password" required error={fieldErr.confirm} />

      <div>
        <label htmlFor="timezone" className="mb-1.5 block text-[13px] font-medium text-muted">Tijdzone</label>
        <select id="timezone" name="timezone" defaultValue={defaultZone}
          className="h-12 w-full rounded-2xl bg-white/[0.04] px-4 text-base text-text ring-1 ring-white/10 focus:bg-white/[0.07] focus:outline-none focus:ring-2 focus:ring-accent sm:text-sm">
          {ZONES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <p className="mt-1.5 text-xs text-faint">Bepaalt je begroeting en de tijden in de app.</p>
      </div>

      <p className="text-xs text-faint">Taal: Nederlands.</p>
      {error && <p role="alert" className="rounded-xl bg-negative-soft px-4 py-3 text-sm text-negative">{error}</p>}
      <button type="submit" disabled={busy}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-sm font-semibold text-white transition-[background-color,transform] hover:bg-[#4a85f7] active:scale-[0.98] disabled:opacity-60">
        {busy && <Loader2 className="size-4 animate-spin" />} Account aanmaken
      </button>
    </form>
  );
}
