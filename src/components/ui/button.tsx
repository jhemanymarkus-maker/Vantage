import { cn } from "@/lib/cn";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  /** Toont waarom een knop (nog) niet werkt — nooit een knop die alleen visueel bestaat (§21). */
  unavailableReason?: string;
};

export function Button({ variant = "secondary", unavailableReason, className, disabled, children, ...rest }: ButtonProps) {
  const isDisabled = disabled || !!unavailableReason;
  return (
    <button
      {...rest}
      disabled={isDisabled}
      title={unavailableReason}
      aria-disabled={isDisabled}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-medium transition-[background-color,color,transform,opacity] duration-150 active:scale-[0.97]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        variant === "primary" && "btn-accent text-white",
        variant === "secondary" && "btn-glass text-text",
        variant === "outline" && "btn-outline text-text",
        variant === "ghost" && "text-muted hover:bg-surface-2 hover:text-text",
        isDisabled && "pointer-events-auto cursor-not-allowed opacity-45 active:scale-100 hover:bg-inherit",
        className,
      )}
    >
      {children}
    </button>
  );
}
