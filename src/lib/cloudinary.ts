import { createHash } from "node:crypto";

type CloudinaryConfig = { cloudName: string; apiKey: string; apiSecret: string };

/**
 * Reads Cloudinary credentials from either
 *   CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>   (copy from the Cloudinary dashboard)
 * or CLOUDINARY_CLOUD_NAME + CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET.
 */
export function cloudinaryConfig(): CloudinaryConfig | null {
  // Tolerates values pasted as `CLOUDINARY_URL=cloudinary://...` or wrapped in quotes.
  const url = process.env.CLOUDINARY_URL?.trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^CLOUDINARY_URL=/, "")
    .replace(/^["']|["']$/g, "")
    .trim();
  if (url) {
    const m = url.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
    if (m) {
      if (/^\*+$/.test(m[2])) {
        throw new Error(
          "CLOUDINARY_URL masih berisi ********. Di dashboard Cloudinary, klik ikon mata untuk menampilkan API secret, lalu salin ulang.",
        );
      }
      return { apiKey: m[1], apiSecret: m[2], cloudName: m[3] };
    }
  }
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET) {
    return {
      cloudName: CLOUDINARY_CLOUD_NAME,
      apiKey: CLOUDINARY_API_KEY,
      apiSecret: CLOUDINARY_API_SECRET,
    };
  }
  return null;
}

/** Signed upload through Cloudinary's REST API. Returns the public https URL. */
export async function uploadToCloudinary(file: File, config: CloudinaryConfig) {
  const folder = process.env.CLOUDINARY_FOLDER || "gameinfo";
  const timestamp = Math.floor(Date.now() / 1000).toString();
  // Signature = sha1 of the sorted params (excluding file/api_key) + api secret.
  const signature = createHash("sha1")
    .update(`folder=${folder}&timestamp=${timestamp}${config.apiSecret}`)
    .digest("hex");

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", config.apiKey);
  form.append("timestamp", timestamp);
  form.append("folder", folder);
  form.append("signature", signature);

  let res: Response;
  try {
    res = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`,
      { method: "POST", body: form, signal: AbortSignal.timeout(30000) },
    );
  } catch (err) {
    throw new Error(
      `Tidak bisa menghubungi Cloudinary (${err instanceof Error ? err.message : "network error"}).`,
    );
  }
  const data = (await res.json().catch(() => ({}))) as {
    secure_url?: string;
    error?: { message?: string };
  };
  if (!res.ok || !data.secure_url) {
    throw new Error(`Upload Cloudinary gagal: ${data.error?.message ?? `HTTP ${res.status}`}`);
  }
  return data.secure_url;
}
