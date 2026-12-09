import { after } from "next/server";
import { ApiError, corsPreflight, handle, ok, requireAdmin } from "@/lib/api";
import { runPipeline, startPipeline } from "@/lib/pipeline";

export const maxDuration = 300;

/**
 * POST /api/admin/collect — run the AI collector now.
 *   default        waits for the result (1-3 minutes)
 *   ?background=1  answers right away with { started, runId }; poll GET /api/admin/runs for progress
 */
export const POST = handle(async (request: Request) => {
  requireAdmin(request);
  try {
    if (new URL(request.url).searchParams.get("background") === "1") {
      const started = await startPipeline("manual");
      if (started.skipped) return ok(started.result);
      after(async () => {
        try {
          await started.execute();
        } catch (err) {
          console.error("[collect] pipeline gagal", err);
        }
      });
      return ok({ started: true, runId: started.runId }, { status: 202 });
    }
    return ok(await runPipeline("manual"));
  } catch (err) {
    // Show the real reason (e.g. missing AI key) in the admin app; details are also in /api/admin/runs.
    throw new ApiError(500, err instanceof Error ? err.message : "Proses gagal.");
  }
});

export const OPTIONS = corsPreflight;
