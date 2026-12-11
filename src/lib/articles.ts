import { revalidateTag } from "next/cache";
import { and, count, desc, eq, gte, inArray, like, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { ARTICLE_STATUSES, articles, type Article } from "@/db/schema";
import { ApiError } from "./api";
import { CATEGORY_SLUGS } from "./categories";
import { ARTICLES_TAG, articleTag } from "./cache-tags";
import { uniqueSlug } from "./slug";
import { normalizeTag, slugify } from "./text";
import { startOfTodayWib } from "./time";

/** Makes the public website show changes immediately (no stale page after publishing). */
export function refreshSite(article?: Pick<Article, "slug">) {
  try {
    revalidateTag(ARTICLES_TAG, { expire: 0 });
    if (article) revalidateTag(articleTag(article.slug), { expire: 0 });
  } catch (err) {
    // Outside a Next.js request (e.g. `npm run collect`) there is no cache to refresh.
    console.warn("[articles] cache tidak diperbarui:", err instanceof Error ? err.message : err);
  }
}

export const listQuerySchema = z.object({
  status: z.enum(ARTICLE_STATUSES).optional(),
  category: z.enum(CATEGORY_SLUGS).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(["newest", "score"]).default("newest"),
});

export async function listArticles(params: z.infer<typeof listQuerySchema>) {
  const where = and(
    params.status ? eq(articles.status, params.status) : undefined,
    params.category ? eq(articles.category, params.category) : undefined,
    params.q
      ? or(like(articles.title, `%${params.q}%`), like(articles.excerpt, `%${params.q}%`))
      : undefined,
  );
  const order =
    params.sort === "score"
      ? [desc(articles.score), desc(articles.createdAt)]
      : [desc(articles.createdAt)];

  const [items, [{ total }]] = await Promise.all([
    db
      .select()
      .from(articles)
      .where(where)
      .orderBy(...order)
      .limit(params.limit)
      .offset((params.page - 1) * params.limit)
      .all(),
    db.select({ total: count() }).from(articles).where(where).all(),
  ]);
  return {
    items,
    page: params.page,
    limit: params.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

export async function getArticle(id: number) {
  const article = await db.select().from(articles).where(eq(articles.id, id)).get();
  if (!article) throw new ApiError(404, "Artikel tidak ditemukan.");
  return article;
}

export const updateArticleSchema = z
  .object({
    title: z.string().trim().min(5).max(200),
    slug: z.string().trim().min(3).max(100),
    excerpt: z.string().trim().min(10).max(400),
    content: z.string().trim().min(50),
    category: z.enum(CATEGORY_SLUGS),
    tags: z.array(z.string().trim().min(1).max(40)).max(12),
    gameName: z.string().trim().max(120).nullable(),
    imageUrl: z.url({ protocol: /^https?$/ }).nullable(),
    imageCredit: z.string().trim().max(120).nullable(),
    seoTitle: z.string().trim().max(120).nullable(),
    seoDescription: z.string().trim().max(300).nullable(),
  })
  .partial();

export async function updateArticle(id: number, input: z.infer<typeof updateArticleSchema>) {
  const current = await getArticle(id);
  const patch: Partial<Article> = { ...input, updatedAt: new Date() };
  if (input.tags) patch.tags = [...new Set(input.tags.map(normalizeTag).filter(Boolean))];
  // Until an article has been published once, its URL follows the (edited) title.
  if (input.title && input.slug === undefined && !current.publishedAt) {
    patch.slug = await uniqueSlug(input.title, id);
  }
  if (input.slug !== undefined) {
    const wanted = slugify(input.slug);
    if (!wanted) throw new ApiError(400, "Slug tidak valid.");
    const taken = await db
      .select({ id: articles.id })
      .from(articles)
      .where(eq(articles.slug, wanted))
      .get();
    if (taken && taken.id !== id) throw new ApiError(409, "Slug sudah dipakai artikel lain.");
    patch.slug = wanted;
  }
  const updated = await db
    .update(articles)
    .set(patch)
    .where(eq(articles.id, id))
    .returning()
    .get();
  if (current.status === "published") {
    refreshSite(current);
    if (updated.slug !== current.slug) refreshSite(updated);
  }
  return updated;
}

export async function setStatus(
  id: number,
  status: "published" | "rejected" | "draft" | "pending",
  extra: { rejectReason?: string | null; publishedBy?: "admin" | "auto" } = {},
) {
  const current = await getArticle(id);
  const updated = await db
    .update(articles)
    .set({
      status,
      updatedAt: new Date(),
      rejectReason: status === "rejected" ? (extra.rejectReason ?? null) : null,
      // Keep the first publish date when re-publishing.
      publishedAt:
        status === "published" ? (current.publishedAt ?? new Date()) : current.publishedAt,
      publishedBy:
        status === "published" ? (extra.publishedBy ?? "admin") : current.publishedBy,
    })
    .where(eq(articles.id, id))
    .returning()
    .get();
  if (status === "published" || current.status === "published") refreshSite(updated);
  return updated;
}

export async function deleteArticle(id: number) {
  const current = await getArticle(id);
  await db.delete(articles).where(eq(articles.id, id));
  if (current.status === "published") refreshSite(current);
}

export const bulkSchema = z.object({
  action: z.enum(["publish", "reject", "delete"]),
  ids: z.array(z.number().int().positive()).min(1).max(200),
  reason: z.string().trim().max(300).optional(),
});

/**
 * Publishes, rejects or deletes many articles in one go. Already-published articles are left as they
 * are by "publish". Returns how many articles changed.
 */
export async function bulkAction({ action, ids, reason }: z.infer<typeof bulkSchema>) {
  const unique = [...new Set(ids)];
  const now = new Date();
  const touchedPublished = await db
    .select({ id: articles.id })
    .from(articles)
    .where(and(inArray(articles.id, unique), eq(articles.status, "published")))
    .all();

  let changed: { id: number }[];
  if (action === "delete") {
    changed = await db.delete(articles).where(inArray(articles.id, unique)).returning({ id: articles.id }).all();
  } else if (action === "publish") {
    changed = await db
      .update(articles)
      .set({
        status: "published",
        updatedAt: now,
        rejectReason: null,
        publishedAt: sql`coalesce(${articles.publishedAt}, ${now.getTime()})`,
        publishedBy: "admin",
      })
      .where(and(inArray(articles.id, unique), ne(articles.status, "published")))
      .returning({ id: articles.id })
      .all();
  } else {
    changed = await db
      .update(articles)
      .set({ status: "rejected", updatedAt: now, rejectReason: reason || null })
      .where(and(inArray(articles.id, unique), ne(articles.status, "rejected")))
      .returning({ id: articles.id })
      .all();
  }

  if (action === "publish" ? changed.length > 0 : touchedPublished.length > 0) refreshSite();
  return { action, changed: changed.length, requested: unique.length };
}

/** Manually-written article from the admin app (goes straight to the chosen status). */
export const createArticleSchema = z.object({
  title: z.string().trim().min(5).max(200),
  excerpt: z.string().trim().min(10).max(400),
  content: z.string().trim().min(50),
  category: z.enum(CATEGORY_SLUGS),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  gameName: z.string().trim().max(120).nullable().default(null),
  imageUrl: z.url({ protocol: /^https?$/ }).nullable().default(null),
  imageCredit: z.string().trim().max(120).nullable().default(null),
  seoTitle: z.string().trim().max(120).nullable().default(null),
  seoDescription: z.string().trim().max(300).nullable().default(null),
  status: z.enum(["pending", "draft", "published"]).default("draft"),
});

export async function createArticle(input: z.infer<typeof createArticleSchema>) {
  const article = await db
    .insert(articles)
    .values({
      ...input,
      slug: await uniqueSlug(input.title),
      tags: [...new Set(input.tags.map(normalizeTag).filter(Boolean))],
      aiModel: null,
      publishedAt: input.status === "published" ? new Date() : null,
      publishedBy: input.status === "published" ? "admin" : null,
    })
    .returning()
    .get();
  if (article.status === "published") refreshSite(article);
  return article;
}

export async function articleStats() {
  const rows = await db
    .select({ status: articles.status, total: count() })
    .from(articles)
    .groupBy(articles.status)
    .all();
  const byStatus = Object.fromEntries(ARTICLE_STATUSES.map((s) => [s, 0])) as Record<
    (typeof ARTICLE_STATUSES)[number],
    number
  >;
  for (const r of rows) byStatus[r.status] = r.total;
  const [{ today, autoToday }] = await db
    .select({
      today: count(),
      autoToday: sql<number>`coalesce(sum(case when ${articles.publishedBy} = 'auto' then 1 else 0 end), 0)`,
    })
    .from(articles)
    .where(and(eq(articles.status, "published"), gte(articles.publishedAt, startOfTodayWib())))
    .all();
  return { byStatus, publishedToday: today, autoPublishedToday: Number(autoToday) };
}
