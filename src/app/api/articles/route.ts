import { handle, ok } from "@/lib/api";
import { getLatestArticles } from "@/lib/queries";

/** Public: GET /api/articles?page=1&category=pc&tag=elden-ring (published only). */
export const GET = handle(async (request: Request) => {
  const sp = new URL(request.url).searchParams;
  const page = Number(sp.get("page") ?? 1);
  return ok(
    await getLatestArticles({
      page: Number.isInteger(page) && page > 0 ? page : 1,
      category: sp.get("category") ?? undefined,
      tag: sp.get("tag") ?? undefined,
    }),
  );
});
