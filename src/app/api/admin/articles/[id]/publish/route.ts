import { corsPreflight, handle, ok, parseId, requireAdmin } from "@/lib/api";
import { setStatus } from "@/lib/articles";
import { siteConfig } from "@/lib/config";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/admin/articles/:id/publish — goes live on the website immediately. */
export const POST = handle(async (request: Request, { params }: Ctx) => {
  requireAdmin(request);
  const article = await setStatus(parseId((await params).id), "published");
  return ok({ ...article, url: `${siteConfig.url}/berita/${article.slug}` });
});

export const OPTIONS = corsPreflight;
