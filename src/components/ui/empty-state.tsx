import Link from "next/link";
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
      <div className="relative mb-4 grid size-12 place-items-center rounded-2xl bg-surface-3 ring-1 ring-line-strong">
        <Icon className="size-5 text-muted" strokeWidth={1.75} />
      </div>
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-faint">{description}</p>
      {action && (
        <Link href={action.href} className="mt-4 rounded-full bg-surface-3 px-4 py-2 text-xs font-medium ring-1 ring-line-strong transition-colors hover:bg-text hover:text-bg">
          {action.label}
        </Link>
      )}
    </div>
  );
}
