import { eq } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { slugify } from "./text";

/** Builds a URL slug from a title that no other article uses. */
export async function uniqueSlug(title: string, excludeId?: number) {
  const base = slugify(title) || "berita";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    const existing = await db
      .select({ id: articles.id })
      .from(articles)
      .where(eq(articles.slug, candidate))
      .get();
    if (!existing || existing.id === excludeId) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}
