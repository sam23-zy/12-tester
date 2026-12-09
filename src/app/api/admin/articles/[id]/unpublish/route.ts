import { corsPreflight, handle, ok, parseId, requireAdmin } from "@/lib/api";
import { setStatus } from "@/lib/articles";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/articles/:id/unpublish — removes it from the website (back to draft). */
export const POST = handle(async (request: Request, { params }: Ctx) => {
  requireAdmin(request);
  return ok(await setStatus(parseId((await params).id), "draft"));
});

export const OPTIONS = corsPreflight;
