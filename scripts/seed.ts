/**
 * Adds the default news sources the first time (when there are no sources yet).
 * Safe to run on every deploy: sources you deleted in the admin app are not re-added.
 *   npm run db:seed
 * Add/remove sources later from the admin app (POST/PATCH/DELETE /api/admin/sources).
 */
import { db } from "../src/db";
import { sources } from "../src/db/schema";

const DEFAULT_SOURCES: { name: string; type: "rss" | "steam"; url: string }[] = [
  // Game news media (RSS)
  { name: "GameSpot", type: "rss", url: "https://www.gamespot.com/feeds/game-news/" },
  { name: "PC Gamer", type: "rss", url: "https://www.pcgamer.com/rss/" },
  { name: "Polygon", type: "rss", url: "https://www.polygon.com/rss/index.xml" },
  { name: "Eurogamer", type: "rss", url: "https://www.eurogamer.net/feed" },
  { name: "Gematsu", type: "rss", url: "https://www.gematsu.com/feed" },
  { name: "Pocket Gamer", type: "rss", url: "https://www.pocketgamer.com/news/index.rss" },
  { name: "Dot Esports", type: "rss", url: "https://dotesports.com/feed" },
  // Official platform blogs (RSS)
  { name: "PlayStation Blog", type: "rss", url: "https://blog.playstation.com/feed/" },
  { name: "Xbox Wire", type: "rss", url: "https://news.xbox.com/en-us/feed/" },
  // Official game news from Steam (app id)
  { name: "Counter-Strike 2 (Steam)", type: "steam", url: "730" },
  { name: "Dota 2 (Steam)", type: "steam", url: "570" },
  { name: "PUBG: Battlegrounds (Steam)", type: "steam", url: "578080" },
];

async function main() {
  const existing = await db.select({ id: sources.id }).from(sources).limit(1).all();
  if (existing.length > 0) {
    console.log("Sumber berita sudah ada, seed dilewati.");
    return;
  }
  let added = 0;
  for (const s of DEFAULT_SOURCES) {
    const row = await db
      .insert(sources)
      .values(s)
      .onConflictDoNothing({ target: sources.url })
      .returning()
      .get();
    if (row) added++;
  }
  console.log(`Sumber ditambahkan: ${added} (total default: ${DEFAULT_SOURCES.length})`);
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
