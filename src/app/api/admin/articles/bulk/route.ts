import { corsPreflight, handle, ok, parseBody, requireAdmin } from "@/lib/api";
import { bulkAction, bulkSchema } from "@/lib/articles";

/**
 * POST /api/admin/articles/bulk  { "action": "publish" | "reject" | "delete", "ids": [1, 2, 3], "reason"?: "..." }
 * → { action, changed, requested }
 */
export const POST = handle(async (request: Request) => {
  requireAdmin(request);
  return ok(await bulkAction(await parseBody(request, bulkSchema)));
});

export const OPTIONS = corsPreflight;
