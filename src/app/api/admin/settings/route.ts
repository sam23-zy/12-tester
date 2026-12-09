import { z } from "zod";
import { corsPreflight, handle, ok, parseBody, requireAdmin } from "@/lib/api";
import { adsSettingsPatchSchema, getAdsSettings, saveAdsSettings } from "@/lib/ads-settings";
import { autoPublishPatchSchema, getAutoPublishSettings, saveAutoPublishSettings } from "@/lib/settings";

const patchSchema = z.object({
  autoPublish: autoPublishPatchSchema.optional(),
  ads: adsSettingsPatchSchema.optional(),
});

/** GET /api/admin/settings → { autoPublish: {...}, ads: {...} } */
export const GET = handle(async (request: Request) => {
  requireAdmin(request);
  const [autoPublish, ads] = await Promise.all([getAutoPublishSettings(), getAdsSettings()]);
  return ok({ autoPublish, ads });
});

/**
 * PATCH /api/admin/settings  { "autoPublish": { "minScore": 8 }, "ads": { "home": "<script ...>" } }
 * Only sent groups and fields change. Returns both groups as saved.
 */
export const PATCH = handle(async (request: Request) => {
  requireAdmin(request);
  const body = await parseBody(request, patchSchema);
  const ads = body.ads ? await saveAdsSettings(body.ads) : await getAdsSettings();
  const autoPublish = body.autoPublish ? await saveAutoPublishSettings(body.autoPublish) : await getAutoPublishSettings();
  return ok({ autoPublish, ads });
});

export const OPTIONS = corsPreflight;
