import path from "node:path";

/** Local upload folder, used only when Vercel Blob is not configured. */
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), ".data", "uploads");
