import { z } from "zod";
import { ApiError } from "./api";
import { safeUrl } from "./collector/fetch";

export const sourceInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  type: z.enum(["rss", "steam"]),
  url: z.string().trim().min(1).max(500),
  enabled: z.boolean().default(true),
});

/** rss → must be a public http(s) URL; steam → must be a numeric app id. */
export function validateSource<T extends { type: "rss" | "steam"; url: string; name: string; enabled: boolean }>(s: T) {
  if (s.type === "steam") {
    if (!/^\d+$/.test(s.url)) throw new ApiError(400, "Untuk type steam, url diisi Steam app id (angka).");
    return { name: s.name, type: s.type, url: s.url, enabled: s.enabled };
  }
  const url = safeUrl(s.url);
  if (!url) throw new ApiError(400, "URL feed tidak valid.");
  return { name: s.name, type: s.type, url, enabled: s.enabled };
}
