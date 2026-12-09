import { XMLParser } from "fast-xml-parser";
import { htmlToText, truncate } from "../text";
import { fetchText, safeUrl } from "./fetch";
import type { RawItem } from "./types";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  cdataPropName: false,
  processEntities: true,
  htmlEntities: true,
});

type Node = Record<string, unknown>;

function arr<T>(v: T | T[] | undefined | null): T[] {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

function text(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (typeof v === "object" && "#text" in (v as Node))
    return String((v as Node)["#text"] ?? "");
  return "";
}

function firstImageInHtml(html: string, base: string) {
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return m ? safeUrl(m[1], base) : null;
}

function itemImage(item: Node, html: string, base: string): string | null {
  for (const key of ["media:content", "media:thumbnail"]) {
    for (const m of arr(item[key] as Node | Node[])) {
      const url = safeUrl(m?.["@_url"], base);
      if (url) return url;
    }
  }
  const group = item["media:group"] as Node | undefined;
  if (group) {
    for (const m of arr(group["media:content"] as Node | Node[])) {
      const url = safeUrl(m?.["@_url"], base);
      if (url) return url;
    }
  }
  for (const e of arr(item.enclosure as Node | Node[])) {
    const type = String(e?.["@_type"] ?? "");
    if (!type || type.startsWith("image/")) {
      const url = safeUrl(e?.["@_url"], base);
      if (url) return url;
    }
  }
  return firstImageInHtml(html, base);
}

function date(v: unknown): Date | null {
  const s = text(v);
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function parseFeed(xml: string, feedUrl: string): RawItem[] {
  const doc = parser.parse(xml) as Node;
  const items: RawItem[] = [];

  // RSS 2.0 / RDF
  const channel = (doc.rss as Node | undefined)?.channel as Node | undefined;
  const rssItems = arr(
    (channel?.item ?? (doc["rdf:RDF"] as Node | undefined)?.item) as
      | Node
      | Node[],
  );
  for (const it of rssItems) {
    const url = safeUrl(text(it.link) || text(it.guid), feedUrl);
    const title = htmlToText(text(it.title));
    if (!url || !title) continue;
    const html = text(it["content:encoded"]) || text(it.description);
    items.push({
      url,
      title,
      summary: truncate(htmlToText(html), 1500) || null,
      imageUrl: itemImage(it, html, feedUrl),
      publishedAt: date(it.pubDate ?? it["dc:date"]),
    });
  }

  // Atom
  const feed = doc.feed as Node | undefined;
  for (const entry of arr(feed?.entry as Node | Node[])) {
    const links = arr(entry.link as Node | Node[]);
    const alt =
      links.find((l) => !l["@_rel"] || l["@_rel"] === "alternate") ?? links[0];
    const url = safeUrl(alt?.["@_href"], feedUrl);
    const title = htmlToText(text(entry.title));
    if (!url || !title) continue;
    const html = text(entry.content) || text(entry.summary);
    items.push({
      url,
      title,
      summary: truncate(htmlToText(html), 1500) || null,
      imageUrl: itemImage(entry, html, feedUrl),
      publishedAt: date(entry.published ?? entry.updated),
    });
  }

  return items;
}

export async function collectRss(feedUrl: string): Promise<RawItem[]> {
  return parseFeed(await fetchText(feedUrl), feedUrl);
}
