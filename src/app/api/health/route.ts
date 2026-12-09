import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

/** GET /api/health — quick check that the server and database work. */
export async function GET() {
  await connection();
  try {
    await db.run(sql`select 1`);
    return Response.json({ ok: true, db: true, time: new Date().toISOString() });
  } catch {
    return Response.json({ ok: false, db: false }, { status: 503 });
  }
}
