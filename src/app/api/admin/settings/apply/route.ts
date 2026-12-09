import { applyRulesToPending } from "@/lib/autopublish";
import { corsPreflight, handle, ok, requireAdmin } from "@/lib/api";
import { getAutoPublishSettings } from "@/lib/settings";

/**
 * POST /api/admin/settings/apply[?dryRun=1]
 * Applies the saved auto-publish rules to articles waiting for review.
 */
export const POST = handle(async (request: Request) => {
  requireAdmin(request);
  const dryRun = new URL(request.url).searchParams.get("dryRun") === "1";
  const result = await applyRulesToPending(await getAutoPublishSettings(), dryRun);
  return ok({ dryRun, ...result });
});

export const OPTIONS = corsPreflight;
