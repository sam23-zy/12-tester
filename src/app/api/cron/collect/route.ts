import { after } from "next/server";
import { handle, ok, requireCron } from "@/lib/api";
import { runPipeline } from "@/lib/pipeline";

export const maxDuration = 300;

/**
 * Called by the scheduler (cron-job.org or any cron service) every few hours with
 * `Authorization: Bearer <CRON_SECRET>`.
 *
 * Responds right away and runs the AI in the background, because cron services
 * usually give up after ~30 seconds while a run takes 1-3 minutes.
 * Add `?wait=1` to wait for the result instead.
 */
async function run(request: Request) {
  requireCron(request);
  if (new URL(request.url).searchParams.get("wait") === "1") {
    return ok(await runPipeline("cron"));
  }
  after(async () => {
    try {
      await runPipeline("cron");
    } catch (err) {
      console.error("[cron] pipeline gagal", err);
    }
  });
  return ok({ started: true }, { status: 202 });
}

export const GET = handle(run);
export const POST = handle(run);
