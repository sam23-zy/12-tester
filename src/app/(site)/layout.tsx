import type { Metadata } from "next";
import Script from "next/script";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { adsConfig, adsEnabled } from "@/lib/ads";

// Lets AdSense verify the site when it is added in the AdSense dashboard.
export const metadata: Metadata = adsEnabled ? { other: { "google-adsense-account": adsConfig.client } } : {};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {adsEnabled ? (
        // Loaded on the public site only, never on /admin.
        <Script
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsConfig.client}`}
          strategy="afterInteractive"
          crossOrigin="anonymous"
        />
      ) : null}
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-12 sm:px-6 sm:pt-8">{children}</main>
      <Footer />
    </>
  );
}
