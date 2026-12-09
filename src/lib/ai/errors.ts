import { APICallError, RetryError } from "ai";

function innermost(err: unknown): unknown {
  return RetryError.isInstance(err) ? (err.lastError ?? err) : err;
}

function status(err: unknown) {
  const e = innermost(err);
  return APICallError.isInstance(e) ? e.statusCode : undefined;
}

function text(err: unknown) {
  const e = innermost(err);
  return e instanceof Error ? e.message : String(e);
}

/** Wrong/blocked API key: no point trying other models. */
export function isAuthError(err: unknown) {
  const s = status(err);
  return s === 401 || s === 403 || /api key not valid|invalid api key|permission denied|unauthenticated/i.test(text(err));
}

/** Busy, rate-limited, timed out or temporarily failing: worth retrying later. */
export function isTransientError(err: unknown) {
  const s = status(err);
  if (s !== undefined && [408, 429, 500, 502, 503, 504, 529].includes(s)) return true;
  return /high demand|overloaded|unavailable|rate limit|quota|resource.?exhausted|timeout|timed out|aborted|fetch failed|ECONNRESET/i.test(
    text(err),
  );
}

/** Model doesn't exist / isn't available for this key. */
export function isModelMissing(err: unknown) {
  const s = status(err);
  return s === 404 || /not found|is not supported|no longer available|deprecated/i.test(text(err));
}

/** Short Indonesian explanation for the admin page and run log. */
export function explainAiError(err: unknown) {
  const msg = text(err);
  if (isAuthError(err)) return `API key AI ditolak. Cek GOOGLE_GENERATIVE_AI_API_KEY di pengaturan server. (${msg})`;
  if (/quota|resource.?exhausted|rate limit/i.test(msg) || status(err) === 429)
    return `Kuota AI sedang habis atau terlalu banyak request. Coba lagi nanti, atau kecilkan MAX_ARTICLES_PER_RUN. (${msg})`;
  if (isTransientError(err))
    return `Server AI sedang sibuk (bukan kesalahan Anda). Coba lagi beberapa menit lagi; jadwal otomatis juga akan mencoba lagi. (${msg})`;
  return msg;
}

export class AiUnavailableError extends Error {
  constructor(
    message: string,
    public transient: boolean,
  ) {
    super(message);
  }
}
