import Link from "next/link";
import { Orbit } from "./orbit";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; href: string };
  compact?: boolean;
};

export function EmptyState({ icon: Icon, title, description, action, compact }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center", compact ? "py-8" : "py-14")}>
      <div className="relative mb-4 grid size-12 place-items-center">
        <Orbit className="pointer-events-none absolute left-1/2 top-1/2 w-52 -translate-x-1/2 -translate-y-[46%] opacity-60" rings={2} />
        <span className="btn-glass absolute inset-0 rounded-2xl" />
        <Icon className="relative size-5 text-text/80" strokeWidth={1.75} />
      </div>
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-faint">{description}</p>
      {action && (
        <Link href={action.href} className="btn-glass mt-4 rounded-full px-4 py-2 text-xs font-medium transition-colors hover:bg-text hover:text-bg">
          {action.label}
        </Link>
      )}
    </div>
  );
}
