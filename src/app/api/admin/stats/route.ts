import { desc } from "drizzle-orm";
import { db } from "@/db";
import { runs } from "@/db/schema";
import { corsPreflight, handle, ok, requireAdmin } from "@/lib/api";
import { articleStats } from "@/lib/articles";
import { closeOrphanedRuns } from "@/lib/pipeline";

/** GET /api/admin/stats — counts for the admin app's dashboard. */
export const GET = handle(async (request: Request) => {
  requireAdmin(request);
  await closeOrphanedRuns();
  const [stats, lastRun] = await Promise.all([
    articleStats(),
    db.select().from(runs).orderBy(desc(runs.id)).limit(1).get(),
  ]);
  return ok({ ...stats, lastRun: lastRun ?? null });
});

export const OPTIONS = corsPreflight;
