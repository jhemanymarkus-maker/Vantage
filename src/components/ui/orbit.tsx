import { useId } from "react";
import { cn } from "@/lib/cn";

/** Gloeiende baan-ringen (orbit), zoals in het voorbeeld. Puur decoratie. */
export function Orbit({ className, rings = 3 }: { className?: string; rings?: number }) {
  const id = useId();
  const ys = Array.from({ length: rings }, (_, i) => 56 + i * 34);
  const path = "M30 56 a90 22 0 1 0 180 0 a90 22 0 1 0 -180 0";
  return (
    <svg viewBox="0 0 240 200" className={cn("orbit", className)} aria-hidden focusable="false">
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" stopColor="#8b5cf6" stopOpacity=".15" />
          <stop offset=".5" stopColor="#c4b0ff" />
          <stop offset="1" stopColor="#8b5cf6" stopOpacity=".15" />
        </linearGradient>
      </defs>
      {ys.map((y, i) => <ellipse key={i} cx="120" cy={y} rx="90" ry="22" fill="none" stroke={`url(#${id})`} strokeWidth="1.6" opacity={1 - i * 0.18} />)}
      <circle r="3.2" fill="#fff" style={{ filter: "drop-shadow(0 0 6px #c4b0ff)" }}>
        <animateMotion dur="7s" repeatCount="indefinite" path={path} />
      </circle>
    </svg>
  );
}
