import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/cn";

type CardProps = {
  title?: string;
  subtitle?: string;
  href?: string;
  action?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
};

/** Basiskaart. Met `href` krijgt hij de ronde ↗-knop om door te klikken (CLAUDE.md §6.6). */
export function Card({ title, subtitle, href, action, className, children }: CardProps) {
  return (
    <section
      className={cn(
        "relative rounded-[var(--radius-card)] bg-surface p-5 ring-1 ring-line sm:p-6",
        "shadow-[0_1px_0_0_#ffffff08_inset,0_20px_40px_-24px_#00000080]",
        className,
      )}
    >
      {(title || href || action) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-faint">{subtitle}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {action}
            {href && <CardLink href={href} label={title ?? "Openen"} />}
          </div>
        </header>
      )}
      {children}
    </section>
  );
}

export function CardLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={`${label} openen`}
      className="grid size-9 place-items-center rounded-full bg-surface-3 text-muted transition-[background-color,color,transform] duration-200 hover:bg-text hover:text-bg active:scale-95"
    >
      <ArrowUpRight className="size-4" strokeWidth={2} />
    </Link>
  );
}
