import { timingSafeEqual } from "node:crypto";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { adminConfig } from "./config";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function bearer(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() ?? request.headers.get("x-api-key")?.trim() ?? "";
}

/** Admin endpoints: `Authorization: Bearer <ADMIN_API_KEY>` (or `X-API-Key`). */
export function requireAdmin(request: Request) {
  if (!adminConfig.apiKey || adminConfig.apiKey.length < 16) {
    throw new ApiError(
      503,
      "ADMIN_API_KEY belum diset di server (minimal 16 karakter).",
    );
  }
  if (!safeEqual(bearer(request), adminConfig.apiKey)) {
    throw new ApiError(401, "API key tidak valid.");
  }
}

/** Scheduler endpoint: `Authorization: Bearer <CRON_SECRET>`. */
export function requireCron(request: Request) {
  if (!adminConfig.cronSecret || adminConfig.cronSecret.length < 16) {
    throw new ApiError(503, "CRON_SECRET belum diset di server.");
  }
  if (!safeEqual(bearer(request), adminConfig.cronSecret)) {
    throw new ApiError(401, "Unauthorized");
  }
}

export async function parseBody<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.infer<T>> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    throw new ApiError(400, "Body harus JSON yang valid.");
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new ApiError(400, "Data tidak valid.", z.flattenError(result.error));
  }
  return result.data;
}

export function parseId(raw: string) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "ID tidak valid.");
  return id;
}

export function ok(data: unknown, init?: ResponseInit) {
  return Response.json({ ok: true, data }, init);
}

type Handler<C> = (request: Request, context: C) => Promise<Response>;

/** Wraps a route handler with consistent JSON errors and CORS for the admin app. */
export function handle<C>(fn: Handler<C>): Handler<C> {
  return async (request, context) => {
    try {
      const res = await fn(request, context);
      return withCors(res);
    } catch (err) {
      // Let Next.js handle its own control-flow errors (prerender bail-out, notFound, ...).
      unstable_rethrow(err);
      if (err instanceof ApiError) {
        return withCors(
          Response.json(
            { ok: false, error: err.message, details: err.details },
            { status: err.status },
          ),
        );
      }
      console.error(err);
      return withCors(
        Response.json(
          { ok: false, error: "Terjadi kesalahan di server." },
          { status: 500 },
        ),
      );
    }
  };
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": process.env.ADMIN_CORS_ORIGIN || "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, X-API-Key",
  "Access-Control-Max-Age": "86400",
};

function withCors(res: Response) {
  for (const [k, v] of Object.entries(CORS_HEADERS)) res.headers.set(k, v);
  return res;
}

export function corsPreflight() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}
