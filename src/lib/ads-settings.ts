import { eq } from "drizzle-orm";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { type AdCode, parseAdCode } from "./ad-code";
import { adsConfig } from "./ads";
import { ApiError } from "./api";
import { ADS_TAG } from "./cache-tags";

/**
 * Ads set from the admin page (Adsterra or a similar network): ad codes per spot on the site,
 * plus extra ads.txt lines. Saved in the database, so changes apply without a redeploy.
 */
const adsFields = {
  /** Show a marked placeholder in every ad spot that has no ad yet. */
  test: z.boolean(),
  /** Below the lead story on the home page. */
  home: z.string().max(5000),
  /** In the middle of long articles. */
  articleMiddle: z.string().max(5000),
  /** After the article text. */
  articleEnd: z.string().max(5000),
  /** A floating format loaded on every public page, such as a Social Bar. */
  socialBar: z.string().max(5000),
  /** Extra lines for /ads.txt, if the ad network asks for them. */
  adsTxt: z.string().max(5000),
};

export const adsSettingsSchema = z.object(adsFields);
export const adsSettingsPatchSchema = z.object(adsFields).partial();
export type AdsSettings = z.infer<typeof adsSettingsSchema>;

export const ADS_DEFAULTS: AdsSettings = {
  test: false,
  home: "",
  articleMiddle: "",
  articleEnd: "",
  socialBar: "",
  adsTxt: "",
};

export const AD_SPOTS = ["home", "articleMiddle", "articleEnd"] as const;
export type AdSpot = (typeof AD_SPOTS)[number];

const SPOT_LABEL: Record<AdSpot | "socialBar", string> = {
  home: "Beranda",
  articleMiddle: "Tengah artikel",
  articleEnd: "Akhir artikel",
  socialBar: "Social Bar",
};

const KEY = "ads";

export async function getAdsSettings(): Promise<AdsSettings> {
  const row = await db.select().from(settings).where(eq(settings.key, KEY)).get();
  const stored = adsSettingsPatchSchema.safeParse(row?.value ?? {});
  return { ...ADS_DEFAULTS, ...(stored.success ? stored.data : {}) };
}

/** Rejects codes the site can't use, with a message naming the spot. */
function checkCodes(next: AdsSettings) {
  for (const spot of [...AD_SPOTS, "socialBar"] as const) {
    const result = parseAdCode(next[spot]);
    if (!result.ok) throw new ApiError(400, `${SPOT_LABEL[spot]}: ${result.error}`);
    const kind = result.ad?.kind;
    if (spot === "socialBar" && kind && kind !== "script") {
      throw new ApiError(400, "Social Bar: ini kode banner. Tempel kode banner di kolom Beranda atau Artikel.");
    }
    if (spot !== "socialBar" && kind === "script") {
      throw new ApiError(400, `${SPOT_LABEL[spot]}: ini kode Social Bar/skrip biasa. Tempel di kolom Social Bar.`);
    }
  }
}

export async function saveAdsSettings(input: Partial<AdsSettings>) {
  const next = adsSettingsSchema.parse({ ...(await getAdsSettings()), ...input });
  checkCodes(next);
  await db
    .insert(settings)
    .values({ key: KEY, value: next, updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.key, set: { value: next, updatedAt: new Date() } });
  revalidateTag(ADS_TAG, { expire: 0 });
  return next;
}

/** What one ad spot shows. */
export type AdUnit =
  | { type: "code"; ad: Exclude<AdCode, { kind: "script" }> }
  | { type: "adsense"; client: string; slot: string; test: boolean }
  | { type: "placeholder" };

export type PublicAds = Record<AdSpot, AdUnit | null> & {
  /** Script address of a floating format (Social Bar), or null. */
  socialBar: string | null;
};

const ADSENSE_SLOT: Record<AdSpot, string> = {
  home: adsConfig.slots.home,
  articleMiddle: adsConfig.slots.article,
  articleEnd: adsConfig.slots.article,
};

/**
 * Ads for the public site. Per spot: a code from the admin page first, then an AdSense unit from the
 * environment, then a placeholder when test mode is on (admin switch or NEXT_PUBLIC_ADS_TEST).
 */
export async function getPublicAds(): Promise<PublicAds> {
  "use cache";
  cacheTag(ADS_TAG);
  cacheLife("days");

  let saved = ADS_DEFAULTS;
  try {
    saved = await getAdsSettings();
  } catch {
    // Database unreachable (e.g. while building without one): fall back to no admin ads.
  }
  const test = saved.test || adsConfig.test;

  const unit = (spot: AdSpot): AdUnit | null => {
    const parsed = parseAdCode(saved[spot]);
    if (parsed.ok && parsed.ad && parsed.ad.kind !== "script") return { type: "code", ad: parsed.ad };
    if (adsConfig.client && ADSENSE_SLOT[spot]) {
      return { type: "adsense", client: adsConfig.client, slot: ADSENSE_SLOT[spot], test: adsConfig.test };
    }
    return test ? { type: "placeholder" } : null;
  };

  const social = parseAdCode(saved.socialBar);
  return {
    home: unit("home"),
    articleMiddle: unit("articleMiddle"),
    articleEnd: unit("articleEnd"),
    socialBar: social.ok && social.ad?.kind === "script" ? social.ad.src : null,
  };
}

/** Extra ads.txt lines from the admin page, cleaned up. */
export function adsTxtLines(raw: string) {
  return raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.replace(/[^\x20-\x7e]/g, ""));
}
