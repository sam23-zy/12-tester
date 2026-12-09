import { decodeEntities, htmlToText, truncate } from "../text";
import { fetchText, safeUrl } from "./fetch";

function meta(html: string, name: string) {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${name}["'][^>]*>`,
    "i",
  );
  const tag = html.match(re)?.[0];
  const content = tag?.match(/content=["']([^"']*)["']/i)?.[1];
  return content ? decodeEntities(content) : null;
}

/**
 * Reads the source article page so the AI has more than the feed's short summary.
 * Takes the <article> (or <main>) paragraphs; falls back to all paragraphs.
 */
export async function readArticlePage(url: string) {
  try {
    const html = await fetchText(url, 12000);
    const scope =
      html.match(/<article[\s\S]*?<\/article>/i)?.[0] ??
      html.match(/<main[\s\S]*?<\/main>/i)?.[0] ??
      html;
    const paragraphs = [...scope.matchAll(/<(p|h2|h3|li)[^>]*>([\s\S]*?)<\/\1>/gi)]
      .map((m) => htmlToText(m[2]))
      .filter((p) => p.length > 40);
    return {
      text: truncate(paragraphs.join("\n"), 8000),
      ogImage: safeUrl(meta(html, "og:image"), url),
      siteName: meta(html, "og:site_name"),
    };
  } catch {
    return { text: "", ogImage: null, siteName: null };
  }
}
