import { corsPreflight, handle, ok, parseBody, requireAdmin } from "@/lib/api";
import {
  createArticle,
  createArticleSchema,
  listArticles,
  listQuerySchema,
} from "@/lib/articles";
import { ApiError } from "@/lib/api";
import { z } from "zod";

/** GET /api/admin/articles?status=pending&page=1&limit=20&sort=score&q=elden */
export const GET = handle(async (request: Request) => {
  requireAdmin(request);
  const params = listQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!params.success) {
    throw new ApiError(400, "Parameter tidak valid.", z.flattenError(params.error));
  }
  return ok(await listArticles(params.data));
});

/** POST /api/admin/articles — write an article manually from the admin app. */
export const POST = handle(async (request: Request) => {
  requireAdmin(request);
  const input = await parseBody(request, createArticleSchema);
  return ok(await createArticle(input), { status: 201 });
});

export const OPTIONS = corsPreflight;
