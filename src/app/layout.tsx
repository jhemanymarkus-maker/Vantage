import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Space_Grotesk } from "next/font/google";
import { SwipeIntro } from "@/components/shell/swipe-intro";
import { Background } from "@/components/shell/background";
import { GlassEffects } from "@/components/shell/glass-effects";
import "./globals.css";

// Breed, technisch grotesk-lettertype zoals in het voorbeeld.
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" });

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
    <html lang="nl" className={grotesk.variable}>
      <body className="min-h-dvh">
        <Suspense fallback={<div className="bg-ambient" data-tone="dashboard" aria-hidden />}><Background /></Suspense>
        <GlassEffects />
        {children}
        <SwipeIntro />
      </body>
    </html>
  );
}
