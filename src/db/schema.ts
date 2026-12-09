import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
};

/** Where the AI collects raw news from (RSS feeds, Steam game news). */
export const sources = sqliteTable("sources", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  /** "rss" = RSS/Atom feed URL, "steam" = Steam app id (official game news). */
  type: text("type", { enum: ["rss", "steam"] }).notNull(),
  /** Feed URL for rss, Steam app id for steam. */
  url: text("url").notNull().unique(),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  lastFetchedAt: integer("last_fetched_at", { mode: "timestamp_ms" }),
  lastError: text("last_error"),
  ...timestamps,
});

/** Raw items collected from sources, before AI selection. */
export const sourceItems = sqliteTable(
  "source_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sourceId: integer("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    url: text("url").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary"),
    imageUrl: text("image_url"),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    /**
     * new       = waiting for AI selection
     * skipped   = AI decided it is not worth an article (or a duplicate)
     * processed = an article was written from it
     * failed    = AI writing failed (see error)
     */
    status: text("status", {
      enum: ["new", "skipped", "processed", "failed"],
    })
      .notNull()
      .default("new"),
    note: text("note"),
    ...timestamps,
  },
  (t) => [index("source_items_status_idx").on(t.status, t.createdAt)],
);

export const ARTICLE_STATUSES = [
  "pending",
  "published",
  "rejected",
  "draft",
] as const;
export type ArticleStatus = (typeof ARTICLE_STATUSES)[number];

/** Articles written by the AI. They wait in "pending" until an admin publishes them. */
export const articles = sqliteTable(
  "articles",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sourceItemId: integer("source_item_id").references(() => sourceItems.id, {
      onDelete: "set null",
    }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull(),
    /** Markdown body. */
    content: text("content").notNull(),
    category: text("category").notNull(),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull(),
    gameName: text("game_name"),
    imageUrl: text("image_url"),
    imageCredit: text("image_credit"),
    sourceName: text("source_name"),
    sourceUrl: text("source_url"),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    /** AI's own importance score, 1-10. Helps the admin sort the review queue. */
    score: integer("score"),
    status: text("status", { enum: ARTICLE_STATUSES })
      .notNull()
      .default("pending"),
    aiModel: text("ai_model"),
    rejectReason: text("reject_reason"),
    /** Who published it: "admin" (manual) or "auto" (auto-publish rules). */
    publishedBy: text("published_by", { enum: ["admin", "auto"] }),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    ...timestamps,
  },
  (t) => [
    index("articles_status_idx").on(t.status, t.publishedAt),
    index("articles_category_idx").on(t.category, t.status),
  ],
);

/** One row per collection run, so the admin app can show logs. */
export const runs = sqliteTable("runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  trigger: text("trigger", { enum: ["cron", "manual"] }).notNull(),
  status: text("status", { enum: ["running", "success", "error"] })
    .notNull()
    .default("running"),
  fetchedItems: integer("fetched_items").notNull().default(0),
  newItems: integer("new_items").notNull().default(0),
  selectedItems: integer("selected_items").notNull().default(0),
  generatedArticles: integer("generated_articles").notNull().default(0),
  autoPublished: integer("auto_published").notNull().default(0),
  log: text("log", { mode: "json" }).$type<string[]>().notNull(),
  error: text("error"),
  startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
  finishedAt: integer("finished_at", { mode: "timestamp_ms" }),
});

/** App settings edited from the admin page (key → JSON value). */
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export type Source = typeof sources.$inferSelect;
export type SourceItem = typeof sourceItems.$inferSelect;
export type Article = typeof articles.$inferSelect;
export type Run = typeof runs.$inferSelect;
