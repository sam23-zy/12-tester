import { desc } from "drizzle-orm";
import { db } from "@/db";
import { runs } from "@/db/schema";
import { corsPreflight, handle, ok, requireAdmin } from "@/lib/api";
import { closeOrphanedRuns } from "@/lib/pipeline";

/** GET /api/admin/runs?limit=20 — history and logs of collector runs. */
export const GET = handle(async (request: Request) => {
  requireAdmin(request);
  await closeOrphanedRuns();
  const raw = Number(new URL(request.url).searchParams.get("limit") ?? 20);
  const limit = Math.min(100, Math.max(1, Number.isFinite(raw) ? raw : 20));
  return ok(await db.select().from(runs).orderBy(desc(runs.id)).limit(limit).all());
});

export const OPTIONS = corsPreflight;
