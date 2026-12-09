import { adsConfig } from "@/lib/ads";

/** /ads.txt: tells ad buyers which ad accounts may sell space on this site. */
export function GET() {
  if (!adsConfig.publisherId) {
    return new Response("# Belum ada akun iklan.\n", { headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  return new Response(`google.com, ${adsConfig.publisherId}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
