import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { CATEGORY_SLUGS } from "./categories";

/** Rules for publishing AI articles without manual review. */
const autoPublishFields = {
  /** Master switch. Off = every article waits for review. */
  enabled: z.boolean(),
  /** Minimum AI importance score (1-10). */
  minScore: z.number().int().min(1).max(10),
  /** Article must have an image. */
  requireImage: z.boolean(),
  /** The image must actually load (some sites block hotlinking). */
  checkImageLoads: z.boolean(),
  /** Only these categories are auto-published. Empty = all categories. */
  categories: z.array(z.enum(CATEGORY_SLUGS)),
  /** Minimum article length in words. */
  minWords: z.number().int().min(0).max(2000),
  /** At most this many auto-published articles per day (WIB). 0 = no limit. */
  maxPerDay: z.number().int().min(0).max(200),
};

export const autoPublishSchema = z.object(autoPublishFields);
/** For updates: every field optional, and no defaults filled in (they would overwrite saved values). */
export const autoPublishPatchSchema = z.object(autoPublishFields).partial();

export type AutoPublishSettings = z.infer<typeof autoPublishSchema>;

export const AUTO_PUBLISH_DEFAULTS: AutoPublishSettings = {
  enabled: false,
  minScore: 8,
  requireImage: true,
  checkImageLoads: true,
  categories: [],
  minWords: 200,
  maxPerDay: 10,
};

const KEY = "autoPublish";

export async function getAutoPublishSettings(): Promise<AutoPublishSettings> {
  const row = await db.select().from(settings).where(eq(settings.key, KEY)).get();
  const stored = autoPublishPatchSchema.safeParse(row?.value ?? {});
  return { ...AUTO_PUBLISH_DEFAULTS, ...(stored.success ? stored.data : {}) };
}

export async function saveAutoPublishSettings(input: Partial<AutoPublishSettings>) {
  const next = autoPublishSchema.parse({ ...(await getAutoPublishSettings()), ...input });
  await db
    .insert(settings)
    .values({ key: KEY, value: next, updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.key, set: { value: next, updatedAt: new Date() } });
  return next;
}
