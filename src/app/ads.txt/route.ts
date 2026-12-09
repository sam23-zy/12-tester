import { connection } from "next/server";
import { adsConfig } from "@/lib/ads";
import { adsTxtLines, getAdsSettings } from "@/lib/ads-settings";

/** /ads.txt: tells ad buyers which ad accounts may sell space on this site. */
export async function GET() {
  await connection(); // lines can change from the admin page: never serve a copy from build time
  const lines: string[] = [];
  if (adsConfig.publisherId) lines.push(`google.com, ${adsConfig.publisherId}, DIRECT, f08c47fec0942fa0`);
  try {
    lines.push(...adsTxtLines((await getAdsSettings()).adsTxt));
  } catch {
    // Database unreachable: serve what we have.
  }
  const body = lines.length ? `${lines.join("\n")}\n` : "# Belum ada akun iklan.\n";
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
