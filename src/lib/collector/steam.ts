import { htmlToText, truncate } from "../text";
import { fetchJson, safeUrl } from "./fetch";
import type { RawItem } from "./types";

type SteamNews = {
  appnews?: {
    newsitems?: {
      gid: string;
      title: string;
      url: string;
      contents: string;
      feedlabel?: string;
      date: number;
      feed_type?: number;
    }[];
  };
};

/** Official news/patch notes for one Steam game (no API key needed). */
export async function collectSteamApp(appId: string): Promise<RawItem[]> {
  if (!/^\d+$/.test(appId)) throw new Error("Steam app id harus berupa angka.");
  const data = await fetchJson<SteamNews>(
    `https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${appId}&count=10&maxlength=3000&format=json`,
  );
  const header = steamHeaderImage(appId);
  return (data.appnews?.newsitems ?? []).flatMap((n) => {
    const url = safeUrl(n.url);
    if (!url || !n.title) return [];
    // Steam news "contents" uses BBCode + HTML; strip both.
    const contents = n.contents
      .replace(/\[img\][\s\S]*?\[\/img\]/gi, " ")
      .replace(/\[\/?[a-z0-9*]+(=[^\]]*)?\]/gi, " ")
      .replace(/\{STEAM_CLAN_IMAGE\}\S*/g, " ");
    return [
      {
        url,
        title: n.title,
        summary: truncate(htmlToText(contents), 1500) || null,
        imageUrl: header,
        publishedAt: new Date(n.date * 1000),
      },
    ];
  });
}

export function steamHeaderImage(appId: string | number) {
  return `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/header.jpg`;
}

type StoreSearch = { total: number; items?: { id: number; name: string }[] };

/**
 * Finds the official Steam header image (publisher-provided promo art) for a game name.
 * Returns null when the game isn't on Steam.
 */
export async function findSteamImage(
  gameName: string,
): Promise<{ url: string; credit: string } | null> {
  try {
    const data = await fetchJson<StoreSearch>(
      `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(gameName)}&cc=US&l=english`,
      8000,
    );
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    const target = norm(gameName);
    const hit =
      data.items?.find((i) => norm(i.name) === target) ??
      data.items?.find(
        (i) => norm(i.name).startsWith(target) || target.startsWith(norm(i.name)),
      );
    if (!hit) return null;
    return { url: steamHeaderImage(hit.id), credit: `${hit.name} / Steam` };
  } catch {
    return null;
  }
}
