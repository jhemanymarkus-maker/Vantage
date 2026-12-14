import { cn } from "@/lib/cn";

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string };

export function Field({ label, hint, error, className, id, ...rest }: FieldProps) {
  const fid = id ?? rest.name;
  return (
    <div className={className}>
      <label htmlFor={fid} className="mb-1.5 block text-[13px] font-medium text-muted">{label}</label>
      <input
        id={fid}
        aria-invalid={!!error}
        aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined}
        {...rest}
        className={cn(
          // text-base op mobiel voorkomt inzoomen op iOS
          "h-12 w-full rounded-2xl bg-white/[0.04] px-4 text-base text-text ring-1 ring-white/10 placeholder:text-faint sm:text-sm",
          "shadow-[inset_0_1px_0_#ffffff0a] transition-[box-shadow,background-color] focus:bg-white/[0.07] focus:outline-none focus:ring-2 focus:ring-accent focus:shadow-[0_0_0_4px_#3676f622]",
          error && "ring-negative",
        )}
      />
      {error ? <p id={`${fid}-err`} className="mt-1.5 text-xs text-negative">{error}</p>
        : hint ? <p id={`${fid}-hint`} className="mt-1.5 text-xs text-faint">{hint}</p> : null}
    </div>
  );
}
