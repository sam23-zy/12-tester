import { corsPreflight, handle, ok, parseBody, parseId, requireAdmin } from "@/lib/api";
import {
  deleteArticle,
  getArticle,
  updateArticle,
  updateArticleSchema,
} from "@/lib/articles";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/admin/articles/:id */
export const GET = handle(async (request: Request, { params }: Ctx) => {
  requireAdmin(request);
  return ok(await getArticle(parseId((await params).id)));
});

/** PATCH /api/admin/articles/:id — edit title, content, tags, image, etc. */
export const PATCH = handle(async (request: Request, { params }: Ctx) => {
  requireAdmin(request);
  const id = parseId((await params).id);
  const input = await parseBody(request, updateArticleSchema);
  return ok(await updateArticle(id, input));
});

/** DELETE /api/admin/articles/:id */
export const DELETE = handle(async (request: Request, { params }: Ctx) => {
  requireAdmin(request);
  await deleteArticle(parseId((await params).id));
  return ok({ deleted: true });
});

export const OPTIONS = corsPreflight;
