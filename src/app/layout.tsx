import type { Metadata, Viewport } from "next";
import { siteConfig } from "@/lib/config";
import { grotesk, serif } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: `${siteConfig.name}: Berita Game Terbaru`, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
  alternates: { types: { "application/rss+xml": "/feed.xml" } },
  openGraph: { siteName: siteConfig.name, locale: siteConfig.locale.replace("-", "_"), type: "website" },
};

export const viewport: Viewport = { themeColor: "#131a2b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={siteConfig.locale.split("-")[0]} className={`${grotesk.variable} ${serif.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
