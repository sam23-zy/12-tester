import { siteConfig } from "@/lib/config";
import { getAllPublishedForSitemap } from "@/lib/queries";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** RSS feed of the latest published articles. */
export async function GET() {
  const items = (await getAllPublishedForSitemap()).slice(0, 30);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
<title>${esc(siteConfig.name)}</title>
<link>${siteConfig.url}</link>
<description>${esc(siteConfig.description)}</description>
<language>${siteConfig.locale}</language>
${items
  .map(
    (a) => `<item>
<title>${esc(a.title)}</title>
<link>${siteConfig.url}/berita/${a.slug}</link>
<guid>${siteConfig.url}/berita/${a.slug}</guid>
<description>${esc(a.excerpt)}</description>
<category>${esc(a.category)}</category>
${a.publishedAt ? `<pubDate>${a.publishedAt.toUTCString()}</pubDate>` : ""}
</item>`,
  )
  .join("\n")}
</channel>
</rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
