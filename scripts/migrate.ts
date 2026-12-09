/**
 * Creates/updates the database tables (runs the SQL files in ./drizzle).
 *   npm run db:migrate
 * Used instead of `drizzle-kit migrate`, which hides connection errors.
 */
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { databaseEnv } from "../src/db/env";

function fail(message: string, hints: string[] = []): never {
  console.error(`\n✗ Migrasi database gagal: ${message}`);
  for (const h of hints) console.error(`  • ${h}`);
  console.error("");
  process.exit(1);
}

async function main() {
  const { url, authToken } = databaseEnv();
  const onHosting = Boolean(process.env.RENDER || process.env.CI);

  if (url.startsWith("file:")) {
    if (onHosting) {
      fail("DATABASE_URL belum diisi.", [
        "Isi DATABASE_URL dengan URL database Turso (diawali libsql://) di menu Environment.",
      ]);
    }
    console.log(`Database lokal: ${url}`);
  } else {
    if (!/^(libsql|https|wss?):\/\//.test(url)) {
      fail(`DATABASE_URL tidak valid ("${url.slice(0, 12)}...").`, [
        "Formatnya harus seperti libsql://nama-db-akun.aws-ap-northeast-1.turso.io",
        "Salin dari dashboard Turso → database → URL.",
      ]);
    }
    if (!authToken) {
      fail("DATABASE_AUTH_TOKEN belum diisi.", [
        "Buat token di dashboard Turso → database → Create Token, lalu isi DATABASE_AUTH_TOKEN.",
      ]);
    }
    let host = url;
    try {
      host = new URL(url).host;
    } catch {
      fail("DATABASE_URL tidak valid.", ["Salin ulang URL dari dashboard Turso."]);
    }
    console.log(`Database: ${host}`);
  }

  const client = createClient({ url, authToken });
  try {
    await client.execute("select 1");
  } catch (err) {
    const cause = err instanceof Error && err.cause instanceof Error ? `: ${err.cause.message}` : "";
    const msg = `${err instanceof Error ? err.message : String(err)}${cause}`;
    const hints: string[] = [];
    if (/401|unauthori[sz]ed|jwt|token/i.test(msg)) {
      hints.push("Token salah atau kedaluwarsa. Buat token baru di Turso lalu ganti DATABASE_AUTH_TOKEN.");
      hints.push("Pastikan token dibuat untuk database yang sama dengan DATABASE_URL.");
    } else if (/ENOTFOUND|getaddrinfo|404|not found/i.test(msg)) {
      hints.push("Database tidak ditemukan. Cek ejaan DATABASE_URL, salin ulang dari Turso.");
    } else {
      hints.push("Cek DATABASE_URL dan DATABASE_AUTH_TOKEN (tanpa spasi atau tanda kutip).");
    }
    fail(`tidak bisa terhubung ke database (${msg}).`, hints);
  }

  try {
    await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  } catch (err) {
    fail(err instanceof Error ? err.message : String(err));
  }
  console.log("✓ Tabel database siap.");
}

main().then(
  () => process.exit(0),
  (err) => fail(err instanceof Error ? err.message : String(err)),
);
