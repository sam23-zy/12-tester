import { z } from "zod";
import { ApiError, corsPreflight, handle, ok, parseId, requireAdmin } from "@/lib/api";
import { setStatus } from "@/lib/articles";

type Ctx = { params: Promise<{ id: string }> };

const bodySchema = z.object({ reason: z.string().trim().max(300).optional() });

/** POST /api/admin/articles/:id/reject  body (optional): { "reason": "..." } */
export const POST = handle(async (request: Request, { params }: Ctx) => {
  requireAdmin(request);
  const id = parseId((await params).id);
  const text = await request.text();
  let reason: string | undefined;
  if (text.trim()) {
    try {
      const parsed = bodySchema.safeParse(JSON.parse(text));
      reason = parsed.success ? parsed.data.reason : undefined;
    } catch {
      throw new ApiError(400, "Body harus JSON yang valid.");
    }
  }
  return ok(await setStatus(id, "rejected", { rejectReason: reason ?? null }));
});

export const OPTIONS = corsPreflight;
