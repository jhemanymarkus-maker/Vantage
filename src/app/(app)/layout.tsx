import { Suspense } from "react";
import { Sidebar } from "@/components/shell/sidebar";
import { MobileNav } from "@/components/shell/mobile-nav";
import { Topbar } from "@/components/shell/topbar";
import { requireSession } from "@/lib/auth/session";
import Loading from "./loading";

/** Controleert de sessie op de server. Niet ingelogd → naar /login. */
async function SessionGate({ children }: { children: React.ReactNode }) {
  await requireSession();
  return <>{children}</>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  // Webshopnaam komt in fase 3 uit Store Information.
  const storeName = "Webshop nog niet ingesteld";
  return (
    <>
      <Sidebar storeName={storeName} />
      <div className="relative md:pl-[84px] xl:pl-[248px]">
        <main className="mx-auto w-full max-w-[1400px] px-4 pb-32 pt-5 sm:px-6 md:pb-12 lg:px-10 lg:pt-8">
          <Topbar />
          <Suspense fallback={<Loading />}>
            <SessionGate>{children}</SessionGate>
          </Suspense>
        </main>
      </div>
      <MobileNav />
    </>
  );
}
