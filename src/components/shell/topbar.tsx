import { Bell } from "lucide-react";
import { LogoMark } from "./logo";
import { LogoutButton } from "./logout-button";

/**
 * Bovenbalk. Op mobiel blijft hij bovenaan staan, onder de statusbalk van de telefoon
 * (klok, batterij) dankzij env(safe-area-inset-top). Meldingen komen in fase 14.
 */
export function Topbar() {
  return (
    <div className="sticky top-0 z-40 -mx-4 mb-5 flex items-center justify-between border-b border-white/[0.06] bg-[#111116]/70 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-xl sm:-mx-6 sm:px-6 md:static md:mx-0 md:mb-6 md:justify-end md:border-0 md:bg-transparent md:px-0 md:pb-0 md:pt-0 md:backdrop-blur-none">
      <div className="flex items-center gap-2.5 md:hidden">
        <LogoMark className="size-8" />
        <span className="text-[15px] font-semibold tracking-[-0.02em]">Vantage</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="btn-glass hidden rounded-full px-3 py-2 text-[11px] text-faint lg:inline">
          Meldingen: beschikbaar vanaf fase 14
        </span>
        <button
          disabled
          title="Meldingen zijn nog niet beschikbaar (fase 14)"
          aria-label="Meldingen (nog niet beschikbaar)"
          className="grid size-10 btn-glass cursor-not-allowed place-items-center rounded-full text-faint"
        >
          <Bell className="size-[18px]" strokeWidth={1.8} />
        </button>
        <LogoutButton />
      </div>
    </div>
  );
}
