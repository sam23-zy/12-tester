/**
 * Google AdSense settings. Everything is optional: with no client id the site shows no ads
 * and loads no ad script. NEXT_PUBLIC_ values are read at build time (redeploy after changing).
 */
const clean = (v: string | undefined) => v?.trim().replace(/^["']|["']$/g, "") ?? "";

const rawClient = clean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT);
// Accept "ca-pub-123", "pub-123" or just the digits.
const digits = rawClient.match(/(\d{10,20})/)?.[1] ?? "";

export const adsConfig = {
  /** e.g. ca-pub-1234567890123456, or "" when ads are off */
  client: digits ? `ca-pub-${digits}` : "",
  /** e.g. pub-1234567890123456, for ads.txt */
  publisherId: digits ? `pub-${digits}` : "",
  /** Ad unit ids. Leave empty to rely on Auto ads chosen in the AdSense dashboard. */
  slots: {
    home: clean(process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME).replace(/\D/g, ""),
    article: clean(process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE).replace(/\D/g, ""),
  },
  /**
   * Test mode (NEXT_PUBLIC_ADS_TEST=1): ad spots without a unit id show a marked placeholder so the
   * layout can be checked, and real units are requested as test ads (no earnings, clicks not counted).
   * Turn it off once AdSense approves the site.
   */
  test: /^(1|true|on|yes)$/i.test(clean(process.env.NEXT_PUBLIC_ADS_TEST)),
};

export const adsEnabled = adsConfig.client !== "";
