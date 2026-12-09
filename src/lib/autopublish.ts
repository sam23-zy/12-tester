import { and, count, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { articles, type Article } from "@/db/schema";
import { categoryLabel } from "./categories";
import { setStatus } from "./articles";
import { startOfTodayWib } from "./time";
import type { AutoPublishSettings } from "./settings";

export async function autoPublishedToday() {
  const [{ total }] = await db
    .select({ total: count() })
    .from(articles)
    .where(
      and(
        eq(articles.status, "published"),
        eq(articles.publishedBy, "auto"),
        gte(articles.publishedAt, startOfTodayWib()),
      ),
    )
    .all();
  return total;
}

/** Checks that an image URL answers with an image (no Referer, like the website sends). */
export async function imageLoads(url: string) {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; GameNewsBot/1.0)", range: "bytes=0-1023" },
      referrerPolicy: "no-referrer",
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const type = res.headers.get("content-type") ?? "";
    await res.body?.cancel().catch(() => {});
    return res.ok && type.startsWith("image/");
  } catch {
    return false;
  }
}

const words = (markdown: string) => markdown.split(/\s+/).filter(Boolean).length;

/**
 * Returns the reasons an article can't be auto-published (empty list = OK to publish).
 * `publishedToday` is the number of articles already auto-published today.
 */
export async function autoPublishBlockers(
  article: Pick<Article, "score" | "imageUrl" | "category" | "content">,
  rules: AutoPublishSettings,
  publishedToday: number,
) {
  const reasons: string[] = [];
  if (!rules.enabled) reasons.push("auto-publish mati");
  if ((article.score ?? 0) < rules.minScore) reasons.push(`skor ${article.score ?? 0} di bawah ${rules.minScore}`);
  if (rules.categories.length && !rules.categories.includes(article.category as never)) {
    reasons.push(`kategori ${categoryLabel(article.category)} tidak dipilih`);
  }
  const n = words(article.content);
  if (n < rules.minWords) reasons.push(`${n} kata, minimal ${rules.minWords}`);
  if (rules.maxPerDay > 0 && publishedToday >= rules.maxPerDay) {
    reasons.push(`batas ${rules.maxPerDay} artikel otomatis per hari tercapai`);
  }
  if (rules.requireImage) {
    if (!article.imageUrl) reasons.push("tidak ada gambar");
    else if (reasons.length === 0 && rules.checkImageLoads && !(await imageLoads(article.imageUrl))) {
      // Only checked when everything else passes, to save requests.
      reasons.push("gambar tidak bisa dimuat");
    }
  }
  return reasons;
}

export type ApplyResult = {
  checked: number;
  published: { id: number; title: string }[];
  waiting: { id: number; title: string; reasons: string[] }[];
};

/**
 * Runs the rules over articles already waiting for review, highest score first.
 * The master switch is ignored here: the admin asked for it explicitly.
 * With `dryRun`, nothing is published; the result shows what would happen.
 */
export async function applyRulesToPending(rules: AutoPublishSettings, dryRun = false): Promise<ApplyResult> {
  const pending = await db
    .select({
      id: articles.id,
      title: articles.title,
      score: articles.score,
      imageUrl: articles.imageUrl,
      category: articles.category,
      content: articles.content,
    })
    .from(articles)
    .where(eq(articles.status, "pending"))
    .orderBy(desc(articles.score), desc(articles.createdAt))
    .limit(100)
    .all();

  const active = { ...rules, enabled: true };
  let today = await autoPublishedToday();
  const result: ApplyResult = { checked: pending.length, published: [], waiting: [] };
  for (const article of pending) {
    const reasons = await autoPublishBlockers(article, active, today);
    if (reasons.length) {
      result.waiting.push({ id: article.id, title: article.title, reasons });
      continue;
    }
    if (!dryRun) await setStatus(article.id, "published", { publishedBy: "auto" });
    today++;
    result.published.push({ id: article.id, title: article.title });
  }
  return result;
}
