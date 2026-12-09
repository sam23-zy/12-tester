import { cacheLife, cacheTag } from "next/cache";
import { and, count, desc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { ARTICLES_TAG, articleTag } from "./cache-tags";

/** Public (published-only) reads for the website. Cached, refreshed instantly on publish. */

const published = eq(articles.status, "published");
const hasTag = (tag: string) =>
  sql`exists (select 1 from json_each(${articles.tags}) where json_each.value = ${tag})`;

const cardFields = {
  id: articles.id,
  slug: articles.slug,
  title: articles.title,
  excerpt: articles.excerpt,
  category: articles.category,
  tags: articles.tags,
  imageUrl: articles.imageUrl,
  publishedAt: articles.publishedAt,
};

export type ArticleCard = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  imageUrl: string | null;
  publishedAt: Date | null;
};

export const PAGE_SIZE = 12;

export async function getLatestArticles(opts: {
  page?: number;
  category?: string;
  tag?: string;
} = {}) {
  "use cache";
  cacheTag(ARTICLES_TAG);
  cacheLife("hours");

  const page = Math.max(1, opts.page ?? 1);
  const where = and(
    published,
    opts.category ? eq(articles.category, opts.category) : undefined,
    opts.tag ? hasTag(opts.tag) : undefined,
  );
  const [items, [{ total }]] = await Promise.all([
    db
      .select(cardFields)
      .from(articles)
      .where(where)
      .orderBy(desc(articles.publishedAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE)
      .all(),
    db.select({ total: count() }).from(articles).where(where).all(),
  ]);
  return {
    items: items as ArticleCard[],
    page,
    total,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getArticleBySlug(slug: string) {
  "use cache";
  cacheTag(ARTICLES_TAG, articleTag(slug));
  cacheLife("hours");

  const article = await db
    .select()
    .from(articles)
    .where(and(published, eq(articles.slug, slug)))
    .get();
  return article ?? null;
}

export async function getRelatedArticles(id: number, category: string) {
  "use cache";
  cacheTag(ARTICLES_TAG);
  cacheLife("hours");

  return (await db
    .select(cardFields)
    .from(articles)
    .where(and(published, eq(articles.category, category), ne(articles.id, id)))
    .orderBy(desc(articles.publishedAt))
    .limit(4)
    .all()) as ArticleCard[];
}

export async function getPopularTags(limit = 15) {
  "use cache";
  cacheTag(ARTICLES_TAG);
  cacheLife("hours");

  const rows = await db.all<{ tag: string; total: number }>(sql`
    select json_each.value as tag, count(*) as total
    from ${articles}, json_each(${articles.tags})
    where ${articles.status} = 'published'
    group by json_each.value
    order by total desc
    limit ${limit}
  `);
  return rows;
}

export async function getAllPublishedForSitemap() {
  "use cache";
  cacheTag(ARTICLES_TAG);
  cacheLife("hours");

  return db
    .select({
      slug: articles.slug,
      title: articles.title,
      excerpt: articles.excerpt,
      category: articles.category,
      publishedAt: articles.publishedAt,
      updatedAt: articles.updatedAt,
    })
    .from(articles)
    .where(published)
    .orderBy(desc(articles.publishedAt))
    .limit(5000)
    .all();
}
