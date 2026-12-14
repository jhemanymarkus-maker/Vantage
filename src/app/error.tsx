"use client";

import { AlertTriangle } from "lucide-react";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-negative-soft text-negative"><AlertTriangle className="size-5" /></div>
      <p className="text-sm font-semibold">Er ging iets mis</p>
      <p className="mt-1 max-w-xs text-xs text-faint">Deze pagina kon niet geladen worden. Probeer het opnieuw.</p>
      <button onClick={reset} className="mt-4 rounded-full bg-surface-3 px-4 py-2 text-xs font-medium ring-1 ring-line-strong hover:bg-text hover:text-bg">Opnieuw proberen</button>
    </div>
  );
}
