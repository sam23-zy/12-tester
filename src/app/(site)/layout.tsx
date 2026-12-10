import type { Metadata } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { adsConfig, adsEnabled } from "@/lib/ads";
import { getPublicAds } from "@/lib/ads-settings";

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
      <Suspense fallback={null}>
        <SocialBar />
      </Suspense>
      <Header />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-5 pb-16 sm:px-6 sm:pt-7 sm:pb-20">{children}</main>
      <Footer />
    </>
  );
}

/** Floating ad format (such as an Adsterra Social Bar) set on the admin page. */
async function SocialBar() {
  const { socialBar } = await getPublicAds();
  return socialBar ? <Script src={socialBar} strategy="lazyOnload" /> : null;
}
