import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ApiError, corsPreflight, handle, ok, requireAdmin } from "@/lib/api";
import { cloudinaryConfig, uploadToCloudinary } from "@/lib/cloudinary";
import { siteConfig } from "@/lib/config";
import { UPLOAD_DIR } from "@/lib/uploads";

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/**
 * POST /api/admin/upload (multipart/form-data, field "file") → { url }
 * Then PATCH the article with { "imageUrl": url }.
 * Uses Cloudinary when configured, otherwise the local .data/uploads folder (development only:
 * on Render's free plan local files are wiped on every restart/deploy).
 */
export const POST = handle(async (request: Request) => {
  requireAdmin(request);
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new ApiError(400, 'Kirim gambar di field "file".');
  const ext = TYPES[file.type];
  if (!ext) throw new ApiError(400, "Format gambar harus JPG, PNG, WEBP atau GIF.");
  if (file.size > MAX_BYTES) throw new ApiError(400, "Ukuran gambar maksimal 4 MB.");

  let cloudinary: ReturnType<typeof cloudinaryConfig>;
  try {
    cloudinary = cloudinaryConfig();
  } catch (err) {
    throw new ApiError(503, err instanceof Error ? err.message : "CLOUDINARY_URL tidak valid.");
  }
  if (cloudinary) {
    try {
      return ok({ url: await uploadToCloudinary(file, cloudinary) }, { status: 201 });
    } catch (err) {
      throw new ApiError(502, err instanceof Error ? err.message : "Upload gagal.");
    }
  }
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_UPLOADS !== "1") {
    throw new ApiError(503, "Isi CLOUDINARY_URL di pengaturan server untuk upload gambar.");
  }

  const name = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return ok({ url: `${siteConfig.url}/uploads/${name}` }, { status: 201 });
});

export const OPTIONS = corsPreflight;
