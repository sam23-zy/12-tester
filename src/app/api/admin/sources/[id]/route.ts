import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sources } from "@/db/schema";
import { ApiError, corsPreflight, handle, ok, parseBody, parseId, requireAdmin } from "@/lib/api";
import { sourceInputSchema, validateSource } from "@/lib/sources";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/admin/sources/:id  e.g. { "enabled": false } */
export const PATCH = handle(async (request: Request, { params }: Ctx) => {
  requireAdmin(request);
  const id = parseId((await params).id);
  const current = await db.select().from(sources).where(eq(sources.id, id)).get();
  if (!current) throw new ApiError(404, "Sumber tidak ditemukan.");
  const patch = await parseBody(request, sourceInputSchema.partial());
  const merged = validateSource({ ...current, ...patch });
  const updated = await db
    .update(sources)
    .set({ ...merged, updatedAt: new Date() })
    .where(eq(sources.id, id))
    .returning()
    .get();
  return ok(updated);
});

/** DELETE /api/admin/sources/:id */
export const DELETE = handle(async (request: Request, { params }: Ctx) => {
  requireAdmin(request);
  const id = parseId((await params).id);
  const deleted = await db.delete(sources).where(eq(sources.id, id)).returning().get();
  if (!deleted) throw new ApiError(404, "Sumber tidak ditemukan.");
  return ok({ deleted: true });
});

export const OPTIONS = corsPreflight;
