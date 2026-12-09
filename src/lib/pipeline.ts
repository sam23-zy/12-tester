import { and, desc, eq, gte, inArray, isNull, lt, or } from "drizzle-orm";
import { db } from "@/db";
import { articles, runs, sourceItems, sources, type Source } from "@/db/schema";
import { AiUnavailableError } from "./ai/errors";
import { triage, usedModel, writeArticle } from "./ai/writer";
import { collectRss } from "./collector/rss";
import { collectSteamApp, findSteamImage } from "./collector/steam";
import { readArticlePage } from "./collector/page";
import type { RawItem } from "./collector/types";
import { adminConfig, aiConfig } from "./config";
import { setStatus } from "./articles";
import { autoPublishBlockers, autoPublishedToday } from "./autopublish";
import { getAutoPublishSettings } from "./settings";
import { uniqueSlug } from "./slug";
import { normalizeTag } from "./text";

/** Headlines shown to the AI per run. The rest stay "new" for the next run (until they expire). */
const MAX_CANDIDATES = 120;

/**
 * Picks up to `max` items, taking the newest from each source in turn, so busy feeds
 * (dozens of posts a day) don't crowd out smaller ones. Input must be sorted newest first.
 */
export function fairShare<T extends { sourceId: number }>(items: T[], max: number): T[] {
  const bySource = new Map<number, T[]>();
  for (const it of items) {
    const list = bySource.get(it.sourceId);
    if (list) list.push(it);
    else bySource.set(it.sourceId, [it]);
  }
  const queues = [...bySource.values()];
  const picked: T[] = [];
  for (let round = 0; picked.length < max; round++) {
    let any = false;
    for (const q of queues) {
      if (round < q.length) {
        any = true;
        picked.push(q[round]);
        if (picked.length === max) break;
      }
    }
    if (!any) break;
  }
  return picked;
}

/** A run still marked "running" after this long is treated as dead. */
const RUN_STALE_MINUTES = 45;

/**
 * Runs started by this server process. The app runs as a single server (Render), so a run that
 * the database says is "running" but isn't in this set was cut off by a restart or redeploy.
 */
const activeRuns = new Set<number>();

async function collectSource(source: Source): Promise<RawItem[]> {
  return source.type === "steam"
    ? collectSteamApp(source.url)
    : collectRss(source.url);
}

/**
 * The full AI pipeline:
 *  1. collect   — read every enabled source (RSS feeds, Steam news) and store new items
 *  2. triage    — AI picks the most newsworthy items, skipping duplicates and topics already covered
 *  3. write     — AI reads each picked source page and writes an original article
 *  4. image     — official Steam art for the game when possible, else the source's image (credited)
 *  5. review    — article is saved with status "pending" for the admin app to publish or reject
 */
export type PipelineResult =
  | { skipped: true; reason: string; runId: number }
  | {
      skipped: false;
      runId: number;
      fetchedItems: number;
      newItems: number;
      selectedItems: number;
      generatedArticles: number;
      autoPublished: number;
      articles: { id: number; title: string; published: boolean }[];
    };

/** Marks runs left "running" by a restart/redeploy as interrupted. */
export async function closeOrphanedRuns() {
  const stuck = await db
    .select({ id: runs.id, startedAt: runs.startedAt })
    .from(runs)
    .where(eq(runs.status, "running"))
    .all();
  const staleBefore = Date.now() - RUN_STALE_MINUTES * 60_000;
  for (const r of stuck) {
    if (activeRuns.has(r.id) && r.startedAt.getTime() > staleBefore) continue;
    await db
      .update(runs)
      .set({
        status: "error",
        error: "Terputus (server restart atau deploy ulang saat proses berjalan).",
        finishedAt: new Date(),
      })
      .where(eq(runs.id, r.id));
  }
}

/**
 * Starts a run: checks that none is in progress, creates the run row, and returns the work to do.
 * Callers either await `execute()` or hand it to `after()` to run in the background.
 */
export async function startPipeline(trigger: "cron" | "manual") {
  await closeOrphanedRuns();
  const running = await db
    .select({ id: runs.id })
    .from(runs)
    .where(eq(runs.status, "running"))
    .get();
  if (running) {
    return {
      skipped: true as const,
      result: { skipped: true as const, reason: "Masih ada proses yang berjalan.", runId: running.id },
    };
  }
  const run = await db
    .insert(runs)
    .values({ trigger, log: [], startedAt: new Date() })
    .returning()
    .get();
  activeRuns.add(run.id);
  return {
    skipped: false as const,
    runId: run.id,
    execute: () => executeRun(run.id).finally(() => activeRuns.delete(run.id)),
  };
}

/** Starts and waits for a run. */
export async function runPipeline(trigger: "cron" | "manual"): Promise<PipelineResult> {
  const started = await startPipeline(trigger);
  return started.skipped ? started.result : started.execute();
}

async function executeRun(runId: number): Promise<PipelineResult> {
  const run = { id: runId };
  const log: string[] = [];
  const say = (msg: string) => {
    log.push(`${new Date().toISOString()} ${msg}`);
    console.log(`[pipeline] ${msg}`);
  };
  /** Saves log and counters so the admin page can show live progress. */
  const progress = () =>
    db.update(runs).set({ ...stats, log }).where(eq(runs.id, run.id)).catch(() => {});

  const stats = { fetchedItems: 0, newItems: 0, selectedItems: 0, generatedArticles: 0, autoPublished: 0 };
  const created: { id: number; title: string; published: boolean }[] = [];
  let lastAiError: string | null = null;

  try {
    const rules = await getAutoPublishSettings();
    let publishedToday = rules.enabled ? await autoPublishedToday() : 0;

    // ---- 1. collect ------------------------------------------------------
    const enabled = await db.select().from(sources).where(eq(sources.enabled, true)).all();
    say(`Membaca ${enabled.length} sumber...`);
    await progress();
    const minDate = new Date(Date.now() - aiConfig.maxItemAgeHours * 3600_000);

    const results = await Promise.allSettled(enabled.map((s) => collectSource(s)));
    for (const [i, result] of results.entries()) {
      const source = enabled[i];
      if (result.status === "rejected") {
        const message = result.reason instanceof Error ? result.reason.message : String(result.reason);
        say(`✗ ${source.name}: ${message}`);
        await db
          .update(sources)
          .set({ lastError: message, lastFetchedAt: new Date(), updatedAt: new Date() })
          .where(eq(sources.id, source.id));
        continue;
      }
      const fresh = result.value
        .filter((it) => !it.publishedAt || it.publishedAt >= minDate)
        .slice(0, aiConfig.maxItemsPerSource);
      stats.fetchedItems += fresh.length;

      let added = 0;
      for (const it of fresh) {
        const inserted = await db
          .insert(sourceItems)
          .values({
            sourceId: source.id,
            url: it.url,
            title: it.title,
            summary: it.summary,
            imageUrl: it.imageUrl,
            publishedAt: it.publishedAt,
          })
          .onConflictDoNothing({ target: sourceItems.url })
          .returning({ id: sourceItems.id })
          .get();
        if (inserted) added++;
      }
      stats.newItems += added;
      say(`✓ ${source.name}: ${fresh.length} item, ${added} baru`);
      await db
        .update(sources)
        .set({ lastError: null, lastFetchedAt: new Date(), updatedAt: new Date() })
        .where(eq(sources.id, source.id));
    }

    await progress();

    // ---- 2. triage -------------------------------------------------------
    const waiting = await db
      .select({
        id: sourceItems.id,
        title: sourceItems.title,
        summary: sourceItems.summary,
        source: sources.name,
        sourceId: sourceItems.sourceId,
      })
      .from(sourceItems)
      .innerJoin(sources, eq(sources.id, sourceItems.sourceId))
      .where(
        and(
          eq(sourceItems.status, "new"),
          or(isNull(sourceItems.publishedAt), gte(sourceItems.publishedAt, minDate)),
        ),
      )
      .orderBy(desc(sourceItems.publishedAt), desc(sourceItems.id))
      .limit(1000)
      .all();
    const candidates = fairShare(waiting, MAX_CANDIDATES);

    // Old unpicked items are dropped so the queue doesn't grow forever.
    await db
      .update(sourceItems)
      .set({ status: "skipped", note: "kedaluwarsa", updatedAt: new Date() })
      .where(and(eq(sourceItems.status, "new"), lt(sourceItems.publishedAt, minDate)));

    if (candidates.length === 0) {
      say("Tidak ada berita baru untuk diproses.");
    } else {
      const recent = await db
        .select({ title: articles.title })
        .from(articles)
        .where(inArray(articles.status, ["pending", "published"]))
        .orderBy(desc(articles.createdAt))
        .limit(60)
        .all();

      say(`AI memilih dari ${candidates.length} kandidat...`);
      await progress();
      const picks = await triage(
        candidates,
        recent.map((r) => r.title),
        aiConfig.maxArticlesPerRun,
      );
      stats.selectedItems = picks.length;
      say(`AI memilih ${picks.length} berita.`);
      await progress();

      const pickedIds = new Set(picks.map((p) => p.id));
      const notPicked = candidates.filter((c) => !pickedIds.has(c.id)).map((c) => c.id);
      if (notPicked.length) {
        await db
          .update(sourceItems)
          .set({ status: "skipped", note: "tidak dipilih AI", updatedAt: new Date() })
          .where(inArray(sourceItems.id, notPicked));
      }

      // ---- 3-5. write, image, save as pending ---------------------------
      for (const pick of picks) {
        const item = await db
          .select({
            id: sourceItems.id,
            url: sourceItems.url,
            title: sourceItems.title,
            summary: sourceItems.summary,
            imageUrl: sourceItems.imageUrl,
            publishedAt: sourceItems.publishedAt,
            sourceName: sources.name,
            sourceType: sources.type,
          })
          .from(sourceItems)
          .innerJoin(sources, eq(sources.id, sourceItems.sourceId))
          .where(eq(sourceItems.id, pick.id))
          .get();
        if (!item) continue;

        try {
          say(`Menulis: ${item.title}`);
          await progress();
          const page =
            item.sourceType === "rss"
              ? await readArticlePage(item.url)
              : { text: "", ogImage: null, siteName: null };
          const written = await writeArticle({
            title: item.title,
            url: item.url,
            sourceName: item.sourceName,
            summary: item.summary,
            pageText: page.text,
            publishedAt: item.publishedAt,
          });

          let image: { url: string; credit: string } | null = null;
          if (written.gameName) image = await findSteamImage(written.gameName);
          if (!image) {
            const fallback = item.imageUrl ?? page.ogImage;
            if (fallback) image = { url: fallback, credit: item.sourceName };
          }

          const tags = [...new Set(written.tags.map(normalizeTag).filter(Boolean))];
          const article = await db
            .insert(articles)
            .values({
              sourceItemId: item.id,
              slug: await uniqueSlug(written.title),
              title: written.title.trim(),
              excerpt: written.excerpt.trim(),
              content: written.content.trim(),
              category: written.category,
              tags,
              gameName: written.gameName,
              imageUrl: image?.url ?? null,
              imageCredit: image?.credit ?? null,
              sourceName: item.sourceName,
              sourceUrl: item.url,
              seoTitle: written.seoTitle,
              seoDescription: written.seoDescription,
              score: pick.score,
              status: "pending",
              aiModel: usedModel(),
            })
            .returning({
              id: articles.id,
              title: articles.title,
              score: articles.score,
              imageUrl: articles.imageUrl,
              category: articles.category,
              content: articles.content,
            })
            .get();

          await db
            .update(sourceItems)
            .set({ status: "processed", note: null, updatedAt: new Date() })
            .where(eq(sourceItems.id, item.id));
          stats.generatedArticles++;
          say(`✎ Artikel #${article.id}: ${article.title}`);

          // ---- 6. auto-publish when the admin's rules allow it ------------
          let published = false;
          if (rules.enabled) {
            const blockers = await autoPublishBlockers(article, rules, publishedToday);
            if (blockers.length === 0) {
              await setStatus(article.id, "published", { publishedBy: "auto" });
              published = true;
              publishedToday++;
              stats.autoPublished++;
              say(`🚀 Terbit otomatis #${article.id}`);
            } else {
              say(`⏸ Menunggu review #${article.id}: ${blockers.join(", ")}`);
            }
          }
          created.push({ id: article.id, title: article.title, published });
          await progress();
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          say(`✗ Gagal menulis "${item.title}": ${message}`);
          if (err instanceof AiUnavailableError && err.transient) {
            // AI is busy/rate-limited: keep this and the remaining picks for the next run.
            const remaining = picks.slice(picks.indexOf(pick)).map((p) => p.id);
            await db
              .update(sourceItems)
              .set({ status: "new", note: "AI sibuk, dicoba lagi nanti", updatedAt: new Date() })
              .where(inArray(sourceItems.id, remaining));
            say(`AI sedang sibuk, ${remaining.length} berita disimpan untuk proses berikutnya.`);
            lastAiError = message;
            await progress();
            break;
          }
          await db
            .update(sourceItems)
            .set({ status: "failed", note: message.slice(0, 500), updatedAt: new Date() })
            .where(eq(sourceItems.id, item.id));
          await progress();
        }
      }
    }

    say(
      `Selesai: ${stats.generatedArticles} artikel baru` +
        (stats.autoPublished ? `, ${stats.autoPublished} terbit otomatis` : "") +
        `, ${stats.generatedArticles - stats.autoPublished} menunggu review.`,
    );
    await db
      .update(runs)
      .set({
        ...stats,
        // AI busy before anything was written counts as a failed run, so the admin sees why.
        status: lastAiError && stats.generatedArticles === 0 ? "error" : "success",
        error: lastAiError,
        log,
        finishedAt: new Date(),
      })
      .where(eq(runs.id, run.id));

    if (created.length) await notifyAdmin(run.id, created);
    return { skipped: false as const, runId: run.id, ...stats, articles: created };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    say(`✗ Error: ${message}`);
    await db
      .update(runs)
      .set({ ...stats, status: "error", error: message, log, finishedAt: new Date() })
      .where(eq(runs.id, run.id));
    throw err;
  }
}

async function notifyAdmin(
  runId: number,
  created: { id: number; title: string; published: boolean }[],
) {
  if (!adminConfig.webhookUrl) return;
  const pending = created.filter((a) => !a.published);
  const published = created.filter((a) => a.published);
  try {
    await fetch(adminConfig.webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        event: "articles.pending",
        runId,
        count: pending.length,
        articles: pending.map(({ id, title }) => ({ id, title })),
        autoPublished: published.map(({ id, title }) => ({ id, title })),
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    console.error("[pipeline] webhook gagal", err);
  }
}
