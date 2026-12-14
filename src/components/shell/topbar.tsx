import { Bell } from "lucide-react";
import { LogoMark } from "./logo";
import { LogoutButton } from "./logout-button";

/** Bovenbalk. Meldingen komen in fase 14; tot dan staat de knop zichtbaar uit. */
export function Topbar() {
  return (
    <div className="mb-6 flex items-center justify-between md:justify-end">
      <div className="flex items-center gap-2.5 md:hidden">
        <LogoMark className="size-8" />
        <span className="text-[15px] font-semibold tracking-[-0.02em]">Vantage</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="hidden rounded-full bg-surface px-3 py-2 text-[11px] text-faint ring-1 ring-line sm:inline">
          Meldingen: beschikbaar vanaf fase 14
        </span>
        <button
          disabled
          title="Meldingen zijn nog niet beschikbaar (fase 14)"
          aria-label="Meldingen (nog niet beschikbaar)"
          className="grid size-10 cursor-not-allowed place-items-center rounded-full bg-surface text-faint ring-1 ring-line"
        >
          <Bell className="size-[18px]" strokeWidth={1.8} />
        </button>
        <LogoutButton />
      </div>
    </div>
  );
}
