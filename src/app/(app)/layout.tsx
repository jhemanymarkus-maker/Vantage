import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/shell/sidebar";
import { MobileNav } from "@/components/shell/mobile-nav";
import { Topbar } from "@/components/shell/topbar";
import { requireSession } from "@/lib/auth/session";
import { getStoreForUser } from "@/lib/store/queries";
import Loading from "./loading";

/** Sessie + webshop controleren op de server. Geen webshopgegevens → eerst onboarding. */
async function Gate({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  if (!(await getStoreForUser(user.id))) redirect("/onboarding");
  return <>{children}</>;
}

async function StoreSidebar() {
  const { user } = await requireSession();
  const store = await getStoreForUser(user.id);
  return <Sidebar storeName={store?.name ?? "Webshop"} />;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<aside className="fixed inset-y-0 left-0 z-30 hidden w-[84px] border-r border-line bg-[#0c0c10] md:block xl:w-[248px]" aria-hidden />}><StoreSidebar /></Suspense>
      <div className="relative md:pl-[84px] xl:pl-[248px]">
        <main className="mx-auto w-full max-w-[1400px] px-4 pb-32 pt-0 sm:px-6 md:pb-12 md:pt-5 lg:px-10 lg:pt-8">
          <Topbar />
          <Suspense fallback={<Loading />}><Gate>{children}</Gate></Suspense>
        </main>
      </div>
      <Suspense fallback={null}><MobileNav /></Suspense>
    </>
  );
}
