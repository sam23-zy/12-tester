import { ApiError, corsPreflight, handle, ok, requireAdmin } from "@/lib/api";
import { runPipeline } from "@/lib/pipeline";

export const maxDuration = 300;

/** POST /api/admin/collect — run the AI collector now (instead of waiting for the schedule). */
export const POST = handle(async (request: Request) => {
  requireAdmin(request);
  try {
    return ok(await runPipeline("manual"));
  } catch (err) {
    // Show the real reason (e.g. missing AI key) in the admin app; details are also in /api/admin/runs.
    throw new ApiError(500, err instanceof Error ? err.message : "Proses gagal.");
  }
});

export const OPTIONS = corsPreflight;
