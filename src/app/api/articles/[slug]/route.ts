import { ApiError, handle, ok } from "@/lib/api";
import { getArticleBySlug } from "@/lib/queries";

/** Public: GET /api/articles/:slug (published only). */
export const GET = handle(
  async (_request: Request, { params }: { params: Promise<{ slug: string }> }) => {
    const article = await getArticleBySlug((await params).slug);
    if (!article) throw new ApiError(404, "Artikel tidak ditemukan.");
    return ok(article);
  },
);
