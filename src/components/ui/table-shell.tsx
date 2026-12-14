import type { LucideIcon } from "lucide-react";
import { Search, SlidersHorizontal } from "lucide-react";
import { EmptyState } from "./empty-state";

/**
 * Tabel met zoekbalk en kolomkoppen (CLAUDE.md §3). Zonder rijen toont hij een lege staat;
 * zoeken en filteren zijn uitgeschakeld tot er gegevens zijn, en zeggen dat ook.
 */
export function TableShell({ columns, searchPlaceholder, empty, rows }: {
  columns: string[];
  searchPlaceholder: string;
  empty: { icon: LucideIcon; title: string; description: string; action?: { label: string; href: string } };
  rows?: React.ReactNode;
}) {
  const hasRows = !!rows;
  const why = hasRows ? undefined : "Beschikbaar zodra er gegevens zijn";
  return (
    <div className="rounded-[var(--radius-card)] bg-surface ring-1 ring-line">
      <div className="flex flex-col gap-2 border-b border-line p-3 sm:flex-row sm:items-center sm:p-4">
        <label className="relative flex-1">
          <span className="sr-only">Zoeken</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            type="search"
            disabled={!hasRows}
            title={why}
            placeholder={searchPlaceholder}
            className="h-10 w-full rounded-full bg-surface-2 pl-10 pr-4 text-base text-text ring-1 ring-line placeholder:text-faint focus:outline-none focus:ring-accent disabled:cursor-not-allowed disabled:opacity-60 sm:text-[13px]"
          />
        </label>
        <button disabled={!hasRows} title={why}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-surface-2 px-4 text-[13px] font-medium text-muted ring-1 ring-line disabled:cursor-not-allowed disabled:opacity-60">
          <SlidersHorizontal className="size-4" /> Filters
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead>
            <tr className="text-[11px] uppercase tracking-[0.06em] text-faint">
              {columns.map((c) => (
                <th key={c} scope="col" className="px-4 py-3 font-medium first:pl-5 last:pr-5">{c}</th>
              ))}
            </tr>
          </thead>
          {hasRows && <tbody className="divide-y divide-line">{rows}</tbody>}
        </table>
      </div>
      {!hasRows && <div className="border-t border-line"><EmptyState {...empty} /></div>}
    </div>
  );
}
