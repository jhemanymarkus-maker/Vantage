import { Suspense } from "react";
import { LogoMark } from "@/components/shell/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-8 flex items-center gap-3">
        <LogoMark className="size-11" />
        <span className="text-xl font-semibold tracking-[-0.03em]">Vantage</span>
      </div>
      <div className="glass rise rounded-[28px] p-6 sm:p-8"><Suspense>{children}</Suspense></div>
    </main>
  );
}
