import { asc } from "drizzle-orm";
import { db } from "@/db";
import { sources } from "@/db/schema";
import { corsPreflight, handle, ok, parseBody, requireAdmin } from "@/lib/api";
import { sourceInputSchema, validateSource } from "@/lib/sources";

/** GET /api/admin/sources */
export const GET = handle(async (request: Request) => {
  requireAdmin(request);
  return ok(await db.select().from(sources).orderBy(asc(sources.id)).all());
});

/** POST /api/admin/sources  { "name": "PC Gamer", "type": "rss", "url": "https://..." } */
export const POST = handle(async (request: Request) => {
  requireAdmin(request);
  const input = validateSource(await parseBody(request, sourceInputSchema));
  const created = await db.insert(sources).values(input).returning().get();
  return ok(created, { status: 201 });
});

export const OPTIONS = corsPreflight;
