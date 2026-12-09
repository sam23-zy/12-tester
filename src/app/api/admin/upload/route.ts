import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { ApiError, corsPreflight, handle, ok, requireAdmin } from "@/lib/api";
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
 * Uses Vercel Blob when BLOB_READ_WRITE_TOKEN is set, otherwise the local .data/uploads folder (dev / own server).
 */
export const POST = handle(async (request: Request) => {
  requireAdmin(request);
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new ApiError(400, 'Kirim gambar di field "file".');
  const ext = TYPES[file.type];
  if (!ext) throw new ApiError(400, "Format gambar harus JPG, PNG, WEBP atau GIF.");
  if (file.size > MAX_BYTES) throw new ApiError(400, "Ukuran gambar maksimal 4 MB.");

  const name = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`articles/${name}`, file, { access: "public", contentType: file.type });
    return ok({ url: blob.url }, { status: 201 });
  }
  if (process.env.VERCEL) {
    throw new ApiError(503, "Hubungkan Vercel Blob (BLOB_READ_WRITE_TOKEN) untuk upload gambar.");
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return ok({ url: `${siteConfig.url}/uploads/${name}` }, { status: 201 });
});

export const OPTIONS = corsPreflight;
