import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/lib/categories";
import { siteConfig } from "@/lib/config";
import { getAllPublishedForSitemap } from "@/lib/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles = await getAllPublishedForSitemap();
  return [
    { url: siteConfig.url, changeFrequency: "hourly", priority: 1 },
    ...CATEGORIES.map((c) => ({ url: `${siteConfig.url}/kategori/${c.slug}`, changeFrequency: "hourly" as const, priority: 0.7 })),
    ...articles.map((a) => ({
      url: `${siteConfig.url}/berita/${a.slug}`,
      lastModified: a.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
