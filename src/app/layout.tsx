import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SwipeIntro } from "@/components/shell/swipe-intro";
import { Background } from "@/components/shell/background";
import { GlassEffects } from "@/components/shell/glass-effects";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Vantage", template: "%s · Vantage" },
  description: "Controlecentrum voor je WooCommerce-webshop",
  applicationName: "Vantage",
  appleWebApp: { capable: true, title: "Vantage", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#111116", viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl" className={jakarta.variable}>
      <body className="min-h-dvh">
        <Suspense fallback={<div className="bg-ambient" data-tone="dashboard" aria-hidden />}><Background /></Suspense>
        <GlassEffects />
        {children}
        <SwipeIntro />
      </body>
    </html>
  );
}
