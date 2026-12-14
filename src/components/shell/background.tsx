"use client";

import { usePathname } from "next/navigation";

const TONES: [string, string][] = [
  ["/orders", "orders"], ["/products", "products"], ["/customers", "customers"], ["/analytics", "analytics"],
  ["/financials", "financials"], ["/automation", "automation"], ["/settings", "settings"],
  ["/login", "auth"], ["/setup", "auth"], ["/onboarding", "auth"],
];

/** Zachte achtergrondgloed. Elke pagina heeft een iets andere stand, met een rustige overgang. */
export function Background() {
  const path = usePathname();
  const tone = TONES.find(([p]) => path === p || path.startsWith(p + "/"))?.[1] ?? "dashboard";
  return (
    <div className="bg-ambient" data-tone={tone} aria-hidden>
      <div className="drift">
        <div className="orb orb-a" />
        <div className="orb orb-b" />
        <div className="orb orb-c" />
      </div>
      <div className="floor" />
      <div className="dots" />
    </div>
  );
}
