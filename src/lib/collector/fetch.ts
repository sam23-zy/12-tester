const USER_AGENT =
  process.env.COLLECTOR_USER_AGENT ||
  "Mozilla/5.0 (compatible; GameNewsBot/1.0; +https://github.com/)";

export async function fetchText(url: string, timeoutMs = 15000) {
  const res = await fetch(url, {
    headers: {
      "user-agent": USER_AGENT,
      accept:
        "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html, application/json;q=0.9, */*;q=0.8",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} dari ${new URL(url).host}`);
  return res.text();
}

export async function fetchJson<T>(url: string, timeoutMs = 15000): Promise<T> {
  return JSON.parse(await fetchText(url, timeoutMs)) as T;
}

/** Only http(s) URLs to public hosts are accepted from feeds and APIs. */
export function safeUrl(raw: unknown, base?: string): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const u = new URL(raw.trim(), base);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    const host = u.hostname;
    // Testing only: lets the collector read a feed served from your own machine.
    if (process.env.ALLOW_PRIVATE_URLS === "1") return u.toString();
    if (
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/.test(host) ||
      host.startsWith("[")
    ) {
      return null;
    }
    return u.toString();
  } catch {
    return null;
  }
}
