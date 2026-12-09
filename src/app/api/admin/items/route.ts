import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sourceItems, sources } from "@/db/schema";
import { ApiError, corsPreflight, handle, ok, requireAdmin } from "@/lib/api";

const querySchema = z.object({
  status: z.enum(["new", "skipped", "processed", "failed"]).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

/** GET /api/admin/items?status=skipped — raw news the AI collected (and what it did with them). */
export const GET = handle(async (request: Request) => {
  requireAdmin(request);
  const q = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!q.success) throw new ApiError(400, "Parameter tidak valid.");
  const items = await db
    .select({
      id: sourceItems.id,
      title: sourceItems.title,
      url: sourceItems.url,
      status: sourceItems.status,
      note: sourceItems.note,
      publishedAt: sourceItems.publishedAt,
      createdAt: sourceItems.createdAt,
      source: sources.name,
    })
    .from(sourceItems)
    .innerJoin(sources, eq(sources.id, sourceItems.sourceId))
    .where(and(q.data.status ? eq(sourceItems.status, q.data.status) : undefined))
    .orderBy(desc(sourceItems.id))
    .limit(q.data.limit)
    .all();
  return ok(items);
});

export const OPTIONS = corsPreflight;
