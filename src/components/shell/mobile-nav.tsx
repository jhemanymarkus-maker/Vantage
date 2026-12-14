"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Ellipsis, X } from "lucide-react";
import { NAV, isActive } from "@/lib/nav";
import { cn } from "@/lib/cn";

/** Zwevende navigatie onderaan op mobiel, met een "Meer"-paneel voor de overige pagina's. */
export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const primary = NAV.filter((n) => n.mobile);
  const rest = NAV.filter((n) => !n.mobile);
  const restActive = rest.some((n) => isActive(pathname, n.href));

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden" onClick={() => setOpen(false)} aria-hidden />
      )}
      <div
        className={cn(
          "fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 rounded-3xl bg-[#17171f]/95 p-2 ring-1 ring-white/10 shadow-2xl backdrop-blur-xl transition-[opacity,transform] duration-200 md:hidden",
          open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
        )}
        role="dialog"
        aria-label="Meer pagina's"
        aria-hidden={!open}
      >
        {rest.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link key={item.href} href={item.href} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}
              className={cn("flex h-12 items-center gap-3 rounded-2xl px-4 text-sm font-medium", active ? "bg-surface-3 text-text" : "text-muted active:bg-surface-2")}>
              <Icon className="size-[18px]" strokeWidth={1.8} /> {item.label}
            </Link>
          );
        })}
      </div>

      <nav
        aria-label="Hoofdnavigatie"
        className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="flex w-full max-w-sm items-center justify-between rounded-full bg-[#14141b]/75 p-1.5 ring-1 ring-white/10 shadow-[0_20px_50px_-12px_#000,inset_0_1px_0_#ffffff14] backdrop-blur-2xl">
          {primary.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link key={item.href} href={item.href} aria-label={item.label} aria-current={active ? "page" : undefined}
                className={cn("grid h-12 flex-1 place-items-center rounded-full transition-colors", active ? "bg-text text-bg" : "text-muted")}>
                <Icon className="size-5" strokeWidth={active ? 2.1 : 1.8} />
              </Link>
            );
          })}
          <button onClick={() => setOpen((o) => !o)} aria-label={open ? "Menu sluiten" : "Meer pagina's"} aria-expanded={open}
            className={cn("grid h-12 flex-1 place-items-center rounded-full transition-colors", open || restActive ? "bg-surface-3 text-text" : "text-muted")}>
            {open ? <X className="size-5" /> : <Ellipsis className="size-5" />}
          </button>
        </div>
      </nav>
    </>
  );
}
