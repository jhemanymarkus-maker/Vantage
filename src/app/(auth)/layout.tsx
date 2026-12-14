import { Suspense } from "react";
import { LogoMark } from "@/components/shell/logo";
import { Orbit } from "@/components/ui/orbit";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 pb-10 pt-[calc(env(safe-area-inset-top)+2.5rem)]">
      <Orbit className="pointer-events-none absolute left-1/2 top-4 -z-10 w-[26rem] max-w-none -translate-x-1/2 opacity-40" />
      <div className="mb-8 flex items-center gap-3">
        <LogoMark className="size-11" />
        <span className="text-xl font-semibold tracking-[-0.03em]">Vantage</span>
      </div>
      <div className="glass rise rounded-[28px] p-6 sm:p-8"><Suspense>{children}</Suspense></div>
    </main>
  );
}
