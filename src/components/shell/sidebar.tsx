"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, isActive } from "@/lib/nav";
import { cn } from "@/lib/cn";
import { LogoMark } from "./logo";

/** Vaste navigatie links: smalle rail op tablet, volledige balk op desktop (CLAUDE.md §3). */
export function Sidebar({ storeName }: { storeName: string }) {
  const pathname = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[84px] flex-col border-r border-line bg-[#0c0c10] px-3 py-5 md:flex xl:w-[248px] xl:px-4">
      <Link href="/" className="mb-8 flex items-center gap-3 px-1.5 xl:px-2">
        <LogoMark />
        <div className="hidden leading-tight xl:block">
          <p className="text-[15px] font-semibold tracking-[-0.02em]">Vantage</p>
          <p className="text-[11px] text-faint">{storeName}</p>
        </div>
      </Link>

      <nav aria-label="Hoofdnavigatie" className="flex flex-1 flex-col gap-1">
        {NAV.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              title={item.label}
              className={cn(
                "group relative flex h-11 items-center justify-center gap-3 rounded-2xl text-[13.5px] font-medium transition-colors duration-150 xl:justify-start xl:px-3.5",
                active ? "bg-text text-bg" : "text-muted hover:bg-surface hover:text-text",
              )}
            >
              <Icon className="size-[18px] shrink-0" strokeWidth={active ? 2.1 : 1.8} />
              <span className="hidden xl:inline">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="hidden rounded-2xl bg-surface p-3.5 ring-1 ring-line xl:block">
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-faint">Versie</p>
        <p className="mt-1 text-xs text-muted">Fase 1 · basisstructuur</p>
      </div>
    </aside>
  );
}
