import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { default: "CodeGeeks Community Partner Leaderboard", template: "%s · CodeGeeks CP Championship" },
  description: "Every Registration Counts. Every Point Matters. The official CodeGeeks Community Partner championship standings.",
};
export const viewport: Viewport = { themeColor: "#08080A", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-brand focus:px-3 focus:py-2">Skip to content</a>
        <SiteHeader />
        <main id="main" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
