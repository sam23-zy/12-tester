/**
 * Reads an ad code pasted from an ad network (made for Adsterra) and keeps only what the site needs
 * to rebuild it: the script address, and the unit key and size for banners. The pasted HTML itself is
 * never put on the page. Pure: used by the server and by the admin page for a live check.
 */

export type AdCode =
  /** Fixed-size banner: `atOptions = { key, format: 'iframe', width, height }` + invoke.js */
  | { kind: "banner"; key: string; width: number; height: number; src: string }
  /** Native banner: invoke.js + `<div id="container-...">`, fills the width */
  | { kind: "native"; src: string; containerId: string }
  /** A single script tag, such as a Social Bar */
  | { kind: "script"; src: string };

export type AdCodeResult = { ok: true; ad: AdCode | null } | { ok: false; error: string };

export const AD_KIND_LABEL: Record<AdCode["kind"], string> = {
  banner: "Banner",
  native: "Native Banner",
  script: "Skrip (Social Bar)",
};

function httpsUrl(raw: string): string | null {
  let value = raw.trim().replace(/&amp;/g, "&");
  if (value.startsWith("//")) value = `https:${value}`;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.protocol = "https:";
    return url.toString();
  } catch {
    return null;
  }
}

function scriptSources(code: string) {
  return [...code.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
}

const field = (code: string, name: string, value: string) =>
  code.match(new RegExp(`["']?${name}["']?\\s*:\\s*${value}`, "i"))?.[1];

export function parseAdCode(input: string): AdCodeResult {
  const code = input.trim();
  if (!code) return { ok: true, ad: null };

  const sources = scriptSources(code);
  if (sources.length === 0) {
    return { ok: false, error: "Tidak ada <script src=\"...\"> di kode ini. Salin seluruh kode dari Adsterra." };
  }
  if (sources.length > 1) {
    return { ok: false, error: "Kode berisi lebih dari satu skrip. Tempel satu kode iklan saja per kolom." };
  }
  const src = httpsUrl(sources[0]);
  if (!src) return { ok: false, error: "Alamat skrip di kode ini tidak valid." };

  if (/atOptions/.test(code)) {
    const key = field(code, "key", `["']([\\w-]{6,64})["']`);
    const width = Number(field(code, "width", "(\\d{1,4})"));
    const height = Number(field(code, "height", "(\\d{1,4})"));
    if (!key || !width || !height || width > 1200 || height > 1200) {
      return { ok: false, error: "Kode banner tidak lengkap: key, width atau height tidak ditemukan." };
    }
    return { ok: true, ad: { kind: "banner", key, width, height, src } };
  }

  const container = code.match(/\bid\s*=\s*["'](container-[\w-]{4,80})["']/i)?.[1];
  if (container) return { ok: true, ad: { kind: "native", src, containerId: container } };

  if (/<div\b/i.test(code)) {
    return { ok: false, error: "Kode ini punya <div> tapi bukan format Native Banner yang dikenali." };
  }
  return { ok: true, ad: { kind: "script", src } };
}

const attr = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const json = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/** HTML for the ad's own frame: each ad gets its own page, so banners on one page don't clash. */
export function adFrameHtml(ad: AdCode) {
  const body =
    ad.kind === "banner"
      ? `<script>atOptions=${json({ key: ad.key, format: "iframe", height: ad.height, width: ad.width, params: {} })};</script>` +
        `<script src="${attr(ad.src)}"></script>`
      : ad.kind === "native"
        ? `<script async data-cfasync="false" src="${attr(ad.src)}"></script><div id="${attr(ad.containerId)}"></div>`
        : `<script src="${attr(ad.src)}"></script>`;
  return (
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<base target="_blank"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}` +
    `body{display:flex;justify-content:center}body>div{width:100%}</style></head><body>${body}</body></html>`
  );
}
