import { z } from "zod";
import { corsPreflight, handle, ok, parseBody, requireAdmin } from "@/lib/api";
import { autoPublishPatchSchema, getAutoPublishSettings, saveAutoPublishSettings } from "@/lib/settings";

const patchSchema = z.object({ autoPublish: autoPublishPatchSchema });

/** GET /api/admin/settings → { autoPublish: {...} } */
export const GET = handle(async (request: Request) => {
  requireAdmin(request);
  return ok({ autoPublish: await getAutoPublishSettings() });
});

/** PATCH /api/admin/settings  { "autoPublish": { "enabled": true, "minScore": 8 } } — only sent fields change. */
export const PATCH = handle(async (request: Request) => {
  requireAdmin(request);
  const body = await parseBody(request, patchSchema);
  return ok({ autoPublish: await saveAutoPublishSettings(body.autoPublish) });
});

export const OPTIONS = corsPreflight;
