import { handle, ok, requireCron } from "@/lib/api";
import { runPipeline } from "@/lib/pipeline";

export const maxDuration = 300;

/**
 * Called by the scheduler (Vercel Schedules in vercel.json, or any external cron service)
 * with `Authorization: Bearer <CRON_SECRET>`.
 */
async function run(request: Request) {
  requireCron(request);
  return ok(await runPipeline("cron"));
}

export const GET = handle(run);
export const POST = handle(run);
