function int(value: string | undefined, fallback: number) {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * The site's public address, used in the sitemap, RSS, canonical links and share previews.
 * On Render, RENDER_EXTERNAL_URL is the service's real address. It wins over a
 * NEXT_PUBLIC_SITE_URL that points to a different *.onrender.com host (a typo or the
 * README example left in place), but a custom domain in NEXT_PUBLIC_SITE_URL is kept.
 */
function siteUrl() {
  const clean = (v: string | undefined) => v?.trim().replace(/^["']|["']$/g, "").replace(/\/+$/, "") || "";
  const configured = clean(process.env.NEXT_PUBLIC_SITE_URL);
  const render = clean(process.env.RENDER_EXTERNAL_URL);
  if (render && (!configured || /\.onrender\.com$/i.test(hostOf(configured)))) return render;
  return configured || "http://localhost:3000";
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

export const siteConfig = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || "GameInfo",
  description:
    process.env.NEXT_PUBLIC_SITE_DESCRIPTION ||
    "Berita game terbaru: rilis, update, esports, mobile, PC dan konsol.",
  url: siteUrl(),
  locale: process.env.NEXT_PUBLIC_SITE_LOCALE || "id-ID",
};

export const aiConfig = {
  /** Language the articles are written in. */
  language: process.env.ARTICLE_LANGUAGE || "Bahasa Indonesia",
  /** Optional focus, e.g. "game mobile dan esports". Empty = all games. */
  focus: process.env.NEWS_FOCUS || "",
  /** Max articles written per collection run (keeps each run inside the function time limit). */
  maxArticlesPerRun: int(process.env.MAX_ARTICLES_PER_RUN, 10),
  /** Max raw items per source per run. */
  maxItemsPerSource: int(process.env.MAX_ITEMS_PER_SOURCE, 15),
  /** Only consider items newer than this many hours. */
  maxItemAgeHours: int(process.env.MAX_ITEM_AGE_HOURS, 48),
};

export const adminConfig = {
  apiKey: process.env.ADMIN_API_KEY || "",
  cronSecret: process.env.CRON_SECRET || "",
  /** Optional: POSTed after each run that produced new articles (e.g. to send a push notification to the admin app). */
  webhookUrl: process.env.ADMIN_WEBHOOK_URL || "",
};
