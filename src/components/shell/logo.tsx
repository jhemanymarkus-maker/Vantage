import { useId } from "react";

export function LogoMark({ className = "size-9" }: { className?: string }) {
  const id = useId(); // elk logo een eigen verloop-id, anders verdwijnt de kleur als het eerste logo verborgen is
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8b6cff" /><stop offset="1" stopColor="#3676F6" /></linearGradient></defs>
      <rect width="40" height="40" rx="12" fill={`url(#${id})`} />
      <path d="M11 13.5 20 28l9-14.5" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20" cy="13.5" r="2.4" fill="#77E6B0" />
    </svg>
  );
}
