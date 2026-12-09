/**
 * Adds the default news sources. Safe to run on every deploy (it runs in the Render build).
 *
 * Sources come in numbered batches. The database remembers the last batch it received
 * (settings key "seedVersion"), so a new batch reaches existing sites on the next deploy,
 * while sources you deleted or disabled in the admin page are left alone.
 *   npm run db:seed
 */
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { settings, sources } from "../src/db/schema";

type DefaultSource = { batch: number; name: string; type: "rss" | "steam"; url: string };

const DEFAULT_SOURCES: DefaultSource[] = [
  // ---- Batch 1 ---------------------------------------------------------------
  { batch: 1, name: "GameSpot", type: "rss", url: "https://www.gamespot.com/feeds/game-news/" },
  { batch: 1, name: "PC Gamer", type: "rss", url: "https://www.pcgamer.com/rss/" },
  { batch: 1, name: "Polygon", type: "rss", url: "https://www.polygon.com/rss/index.xml" },
  { batch: 1, name: "Eurogamer", type: "rss", url: "https://www.eurogamer.net/feed" },
  { batch: 1, name: "Gematsu", type: "rss", url: "https://www.gematsu.com/feed" },
  { batch: 1, name: "Pocket Gamer", type: "rss", url: "https://www.pocketgamer.com/news/index.rss" },
  { batch: 1, name: "PlayStation Blog", type: "rss", url: "https://blog.playstation.com/feed/" },
  { batch: 1, name: "Xbox Wire", type: "rss", url: "https://news.xbox.com/en-us/feed/" },
  { batch: 1, name: "Counter-Strike 2 (Steam)", type: "steam", url: "730" },
  { batch: 1, name: "Dota 2 (Steam)", type: "steam", url: "570" },
  { batch: 1, name: "PUBG: Battlegrounds (Steam)", type: "steam", url: "578080" },

  // ---- Batch 2 ---------------------------------------------------------------
  // General game news (all platforms)
  { batch: 2, name: "IGN", type: "rss", url: "https://feeds.feedburner.com/ign/games-all" },
  { batch: 2, name: "Kotaku", type: "rss", url: "https://kotaku.com/rss" },
  { batch: 2, name: "GamesRadar+", type: "rss", url: "https://www.gamesradar.com/rss/" },
  { batch: 2, name: "VGC", type: "rss", url: "https://www.videogameschronicle.com/feed/" },
  { batch: 2, name: "The Verge Games", type: "rss", url: "https://www.theverge.com/rss/games/index.xml" },
  { batch: 2, name: "Destructoid", type: "rss", url: "https://www.destructoid.com/feed/" },
  { batch: 2, name: "Siliconera", type: "rss", url: "https://www.siliconera.com/feed/" },
  // PC
  { batch: 2, name: "Rock Paper Shotgun", type: "rss", url: "https://www.rockpapershotgun.com/feed" },
  { batch: 2, name: "PCGamesN", type: "rss", url: "https://www.pcgamesn.com/mainrss.xml" },
  // Console
  { batch: 2, name: "Push Square (PlayStation)", type: "rss", url: "https://www.pushsquare.com/feeds/latest" },
  { batch: 2, name: "Pure Xbox", type: "rss", url: "https://www.purexbox.com/feeds/latest" },
  { batch: 2, name: "Nintendo Life", type: "rss", url: "https://www.nintendolife.com/feeds/latest" },
  // Mobile (Android / iOS)
  { batch: 2, name: "Pocket Tactics", type: "rss", url: "https://www.pockettactics.com/mainrss.xml" },
  { batch: 2, name: "GamingonPhone", type: "rss", url: "https://gamingonphone.com/feed/" },
  { batch: 2, name: "Droid Gamers", type: "rss", url: "https://www.droidgamers.com/feed/" },
  // Esports
  { batch: 2, name: "Dexerto", type: "rss", url: "https://www.dexerto.com/feed/" },
  { batch: 2, name: "Esports Insider", type: "rss", url: "https://esportsinsider.com/feed" },
  // Industry
  { batch: 2, name: "GamesIndustry.biz", type: "rss", url: "https://www.gamesindustry.biz/feed" },
  { batch: 2, name: "Game Developer", type: "rss", url: "https://www.gamedeveloper.com/rss.xml" },
  { batch: 2, name: "PocketGamer.biz", type: "rss", url: "https://www.pocketgamer.biz/rss/" },
  // Indonesian game media
  { batch: 2, name: "Jagat Play", type: "rss", url: "https://jagatplay.com/feed/" },
  { batch: 2, name: "Gamebrott", type: "rss", url: "https://gamebrott.com/feed" },
  { batch: 2, name: "Gamedaim", type: "rss", url: "https://gamedaim.com/feed/" },
  // Official news of popular games on Steam (app id)
  { batch: 2, name: "Apex Legends (Steam)", type: "steam", url: "1172470" },
  { batch: 2, name: "Marvel Rivals (Steam)", type: "steam", url: "2767030" },
  { batch: 2, name: "Monster Hunter Wilds (Steam)", type: "steam", url: "2246340" },
  { batch: 2, name: "Black Myth: Wukong (Steam)", type: "steam", url: "2358720" },
  { batch: 2, name: "Path of Exile 2 (Steam)", type: "steam", url: "2694490" },
];

const VERSION_KEY = "seedVersion";

async function main() {
  const latest = Math.max(...DEFAULT_SOURCES.map((s) => s.batch));
  const row = await db.select().from(settings).where(eq(settings.key, VERSION_KEY)).get();
  let current = typeof row?.value === "number" ? row.value : null;
  if (current === null) {
    // Sites set up before batches existed already received batch 1.
    const any = await db.select({ id: sources.id }).from(sources).limit(1).all();
    current = any.length > 0 ? 1 : 0;
  }
  if (current >= latest) {
    console.log(`Sumber berita sudah lengkap (batch ${current}).`);
    return;
  }

  let added = 0;
  for (const { batch, ...s } of DEFAULT_SOURCES) {
    if (batch <= current) continue;
    const inserted = await db
      .insert(sources)
      .values(s)
      .onConflictDoNothing({ target: sources.url })
      .returning()
      .get();
    if (inserted) added++;
  }
  await db
    .insert(settings)
    .values({ key: VERSION_KEY, value: latest, updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.key, set: { value: latest, updatedAt: new Date() } });
  console.log(`Sumber ditambahkan: ${added} (batch ${current + 1} sampai ${latest}).`);
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
