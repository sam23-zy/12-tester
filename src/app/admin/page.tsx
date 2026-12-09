import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";
import { AdminApp } from "./AdminApp";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminApp siteName={siteConfig.name} />;
}
