import { corsPreflight, handle, ok, requireAdmin } from "@/lib/api";
import { runPipeline } from "@/lib/pipeline";

export const maxDuration = 300;

/** POST /api/admin/collect — run the AI collector now (instead of waiting for the schedule). */
export const POST = handle(async (request: Request) => {
  requireAdmin(request);
  return ok(await runPipeline("manual"));
});

export const OPTIONS = corsPreflight;
