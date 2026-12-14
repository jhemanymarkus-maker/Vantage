import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Sidebar } from "@/components/shell/sidebar";
import { MobileNav } from "@/components/shell/mobile-nav";
import { Topbar } from "@/components/shell/topbar";
import { SwipeIntro } from "@/components/shell/swipe-intro";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Vantage", template: "%s · Vantage" },
  description: "Controlecentrum voor je WooCommerce-webshop",
};

export const viewport: Viewport = {
  themeColor: "#111116",
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Webshopnaam komt in fase 3 uit Store Information.
  const storeName = "Webshop nog niet ingesteld";
  return (
    <html lang="nl" className={jakarta.variable}>
      <body className="min-h-dvh">
        <div className="app-glow pointer-events-none fixed inset-0" aria-hidden />
        <Sidebar storeName={storeName} />
        <div className="relative md:pl-[84px] xl:pl-[248px]">
          <main className="mx-auto w-full max-w-[1400px] px-4 pb-32 pt-5 sm:px-6 md:pb-12 lg:px-10 lg:pt-8">
            <Topbar />
            {children}
          </main>
        </div>
        <MobileNav />
        <SwipeIntro />
      </body>
    </html>
  );
}
