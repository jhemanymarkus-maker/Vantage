import { useId } from "react";

/** Orbit-logo: planeet met een baan-ring en een groene "maan". Elk logo heeft eigen verloop-id's. */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}g`} cx="30%" cy="18%" r="100%"><stop offset="0" stopColor="#b79cff" /><stop offset=".5" stopColor="#7c5cff" /><stop offset="1" stopColor="#2f3fb8" /></radialGradient>
        <radialGradient id={`${id}s`} cx="50%" cy="0%" r="75%"><stop offset="0" stopColor="#fff" stopOpacity=".32" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="512" height="512" rx="118" fill={`url(#${id}g)`} />
      <rect width="512" height="512" rx="118" fill={`url(#${id}s)`} />
      <ellipse cx="256" cy="268" rx="178" ry="58" fill="none" stroke="#fff" strokeWidth="26" transform="rotate(-18 256 268)" />
      <circle cx="256" cy="262" r="92" fill="#fff" />
      <path d="M164 262a92 92 0 0 0 184 0" fill="#e4dcff" />
      <path d="M90 316 C 160 350, 360 300, 430 214" fill="none" stroke="#fff" strokeWidth="26" strokeLinecap="round" />
      <circle cx="404" cy="150" r="24" fill="#77E6B0" />
    </svg>
  );
}
