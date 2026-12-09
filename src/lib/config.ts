function int(value: string | undefined, fallback: number) {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const siteConfig = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || "GameInfo",
  description:
    process.env.NEXT_PUBLIC_SITE_DESCRIPTION ||
    "Berita game terbaru: rilis, update, esports, mobile, PC dan konsol.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/$/,
    "",
  ),
  locale: process.env.NEXT_PUBLIC_SITE_LOCALE || "id-ID",
};

export const aiConfig = {
  /** Any AI Gateway model string, e.g. "anthropic/claude-sonnet-5.5" or "google/gemini-3-flash". */
  model: process.env.AI_MODEL || "anthropic/claude-sonnet-5.5",
  /** Cheaper/faster model used only to pick which news is worth writing. */
  triageModel:
    process.env.AI_TRIAGE_MODEL ||
    process.env.AI_MODEL ||
    "anthropic/claude-haiku-5.5",
  /** Language the articles are written in. */
  language: process.env.ARTICLE_LANGUAGE || "Bahasa Indonesia",
  /** Optional focus, e.g. "game mobile dan esports". Empty = all games. */
  focus: process.env.NEWS_FOCUS || "",
  /** Max articles written per collection run (keeps each run inside the function time limit). */
  maxArticlesPerRun: int(process.env.MAX_ARTICLES_PER_RUN, 5),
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
