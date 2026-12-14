"use client";

import { cn } from "@/lib/cn";

type Option<T extends string> = { value: T; label: string };

/** Pillen-schakelaar (D/W/M/J). De gekleurde knop glijdt naar de gekozen optie. */
export function Segmented<T extends string>({ options, value, onChange, label }: {
  options: Option<T>[]; value: T; onChange: (v: T) => void; label: string;
}) {
  const n = options.length;
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div role="radiogroup" aria-label={label} className="btn-glass relative inline-grid rounded-full p-1" style={{ gridTemplateColumns: `repeat(${n}, 2.5rem)` }}>
      <span aria-hidden className="absolute inset-y-1 left-1 transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.5,1)]"
        style={{ width: "2.5rem", transform: `translateX(${idx * 100}%)` }}>
        <span className="btn-accent block h-full w-full rounded-full" />
      </span>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button key={o.value} role="radio" aria-checked={active} onClick={() => onChange(o.value)}
            className={cn("relative z-10 h-7 rounded-full text-xs font-medium transition-colors duration-200", active ? "text-white" : "text-muted hover:text-text")}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
