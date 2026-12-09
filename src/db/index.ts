import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

/**
 * Local development uses a SQLite file (no setup needed).
 * In production set DATABASE_URL to a Turso database (libsql://...) and DATABASE_AUTH_TOKEN.
 */
const url = process.env.DATABASE_URL || "file:local.db";

const globalForDb = globalThis as unknown as {
  libsql?: ReturnType<typeof createClient>;
};

const client =
  globalForDb.libsql ??
  createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });

if (process.env.NODE_ENV !== "production") globalForDb.libsql = client;

export const db = drizzle(client, { schema });
export { schema };
