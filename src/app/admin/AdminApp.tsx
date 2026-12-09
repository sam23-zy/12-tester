"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { SafeImage } from "@/components/SafeImage";
import { CATEGORIES, categoryLabel } from "@/lib/categories";

type Status = "pending" | "published" | "rejected" | "draft";

type Article = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  imageUrl: string | null;
  imageCredit: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  score: number | null;
  status: Status;
  rejectReason: string | null;
  createdAt: string;
  publishedAt: string | null;
};

type Run = {
  id: number;
  trigger: string;
  status: string;
  fetchedItems: number;
  newItems: number;
  generatedArticles: number;
  log: string[];
  error: string | null;
  startedAt: string;
};

type Source = {
  id: number;
  name: string;
  type: "rss" | "steam";
  url: string;
  enabled: boolean;
  lastFetchedAt: string | null;
  lastError: string | null;
};

type Stats = { byStatus: Record<Status, number>; publishedToday: number; lastRun: Run | null };

const KEY_STORAGE = "gameinfo-admin-key";
const TABS: { status: Status; label: string }[] = [
  { status: "pending", label: "Menunggu" },
  { status: "published", label: "Terbit" },
  { status: "draft", label: "Draft" },
  { status: "rejected", label: "Ditolak" },
];

class ApiFail extends Error {}

function useApi(apiKey: string | null) {
  return useCallback(
    async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
      const headers = new Headers(init.headers);
      headers.set("Authorization", `Bearer ${apiKey}`);
      if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
      const res = await fetch(`/api/admin${path}`, { ...init, headers });
      const json = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
      if (!json.ok) throw new ApiFail(json.error || "Gagal");
      return json.data as T;
    },
    [apiKey],
  );
}

const fmt = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : "";

export function AdminApp() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Restore the saved key once on the client.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setApiKey(localStorage.getItem(KEY_STORAGE));
    setReady(true);
  }, []);

  if (!ready) return null;
  if (!apiKey) {
    return (
      <Login
        onLogin={(k) => {
          localStorage.setItem(KEY_STORAGE, k);
          setApiKey(k);
        }}
      />
    );
  }
  return (
    <Dashboard
      apiKey={apiKey}
      onLogout={() => {
        localStorage.removeItem(KEY_STORAGE);
        setApiKey(null);
      }}
    />
  );
}

function Login({ onLogin }: { onLogin: (key: string) => void }) {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const api = useApi(key.trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/stats");
      onLogin(key.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-10 flex max-w-sm flex-col gap-3">
      <h1 className="text-2xl font-black">Admin</h1>
      <p className="text-sm text-zinc-400">Masukkan ADMIN_API_KEY (lihat di Render → Environment).</p>
      <input
        type="password"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        placeholder="ADMIN_API_KEY"
        autoComplete="current-password"
        className="rounded-lg border border-white/15 bg-zinc-900 px-3 py-2"
      />
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      <button disabled={busy || !key.trim()} className="rounded-lg bg-lime-400 px-4 py-2 font-bold text-zinc-950 disabled:opacity-50">
        {busy ? "Memeriksa..." : "Masuk"}
      </button>
    </form>
  );
}

function Dashboard({ apiKey, onLogout }: { apiKey: string; onLogout: () => void }) {
  const api = useApi(apiKey);
  const [tab, setTab] = useState<Status | "log" | "sources">("pending");
  const [stats, setStats] = useState<Stats | null>(null);
  const [items, setItems] = useState<Article[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [selected, setSelected] = useState<Article | null>(null);
  const [loading, setLoading] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [s, data] = await Promise.all([
        api<Stats>("/stats"),
        tab === "sources"
          ? Promise.resolve(null)
          : tab === "log"
            ? api<Run[]>("/runs?limit=10")
            : api<{ items: Article[] }>(`/articles?status=${tab}&sort=${tab === "pending" ? "score" : "newest"}&limit=50`),
      ]);
      setStats(s);
      if (tab === "log") setRuns(data as Run[]);
      else if (tab !== "sources") setItems((data as { items: Article[] }).items);
    } catch (err) {
      if (err instanceof ApiFail && /API key/i.test(err.message)) onLogout();
      setMessage({ text: err instanceof Error ? err.message : "Gagal memuat", error: true });
    } finally {
      setLoading(false);
    }
  }, [api, tab, onLogout]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  // Always call the latest refresh (the tab may change while a run is being watched).
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  const watching = useRef<number | null>(null);
  const watchRun = useCallback(
    async (runId: number) => {
      if (watching.current === runId) return;
      watching.current = runId;
      setCollecting(true);
      try {
        // Poll the run until it finishes, showing the latest log line.
        for (;;) {
          await new Promise((r) => setTimeout(r, 4000));
          const latest = await api<Run[]>("/runs?limit=5");
          const run = latest.find((r) => r.id === runId);
          if (!run) break;
          if (run.status === "running") {
            const last = run.log.at(-1)?.replace(/^\S+\s/, "") ?? "Memulai...";
            setMessage({ text: `⏳ AI bekerja: ${last}` });
            continue;
          }
          setMessage(
            run.status === "success"
              ? {
                  text: `Selesai: ${run.generatedArticles} artikel baru siap direview (${run.newItems} berita baru dari sumber).${run.error ? ` Catatan: ${run.error}` : ""}`,
                }
              : { text: `Gagal: ${run.error ?? "lihat Log AI"}`, error: true },
          );
          break;
        }
      } catch (err) {
        setMessage({ text: err instanceof Error ? err.message : "Gagal memantau proses", error: true });
      } finally {
        watching.current = null;
        setCollecting(false);
        await refreshRef.current();
      }
    },
    [api],
  );

  // If a run is already in progress when the page opens (scheduled run, or after a reload), follow it.
  const runningId = stats?.lastRun?.status === "running" ? stats.lastRun.id : null;
  useEffect(() => {
    // Polling the server is an external subscription, so starting it from an effect is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (runningId !== null) void watchRun(runningId);
  }, [runningId, watchRun]);

  async function collect() {
    setCollecting(true);
    setMessage({ text: "⏳ Memulai AI..." });
    try {
      const r = await api<{ started?: boolean; skipped?: boolean; reason?: string; runId: number }>(
        "/collect?background=1",
        { method: "POST" },
      );
      if (r.skipped) {
        // Another run is in progress (e.g. the scheduled one): follow it instead.
        setMessage({ text: `${r.reason} Menunggu proses itu selesai...` });
      }
      setTab("pending");
      await watchRun(r.runId);
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : "Gagal", error: true });
      setCollecting(false);
    }
  }

  if (selected) {
    return (
      <Editor
        api={api}
        article={selected}
        onClose={(msg) => {
          setSelected(null);
          if (msg) setMessage({ text: msg });
          void refresh();
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">Admin</h1>
        <div className="flex gap-2">
          <button onClick={collect} disabled={collecting} className="rounded-lg bg-lime-400 px-4 py-2 text-sm font-bold text-zinc-950 disabled:opacity-60">
            {collecting ? "⏳ AI bekerja..." : "⚡ Kumpulkan berita sekarang"}
          </button>
          <button onClick={onLogout} className="rounded-lg border border-white/15 px-3 py-2 text-sm">
            Keluar
          </button>
        </div>
      </div>

      {message ? (
        <p className={`rounded-lg px-4 py-3 text-sm ${message.error ? "bg-red-500/15 text-red-300" : "bg-lime-400/10 text-lime-200"}`}>
          {message.text}
        </p>
      ) : null}

      <nav className="flex gap-1 overflow-x-auto border-b border-white/10 text-sm">
        {TABS.map((t) => (
          <button
            key={t.status}
            onClick={() => setTab(t.status)}
            className={`whitespace-nowrap border-b-2 px-3 py-2 ${tab === t.status ? "border-lime-400 text-white" : "border-transparent text-zinc-400"}`}
          >
            {t.label}
            {stats ? <span className="ml-1 rounded bg-white/10 px-1.5 text-xs">{stats.byStatus[t.status]}</span> : null}
          </button>
        ))}
        <button
          onClick={() => setTab("log")}
          className={`whitespace-nowrap border-b-2 px-3 py-2 ${tab === "log" ? "border-lime-400 text-white" : "border-transparent text-zinc-400"}`}
        >
          Log AI
        </button>
        <button
          onClick={() => setTab("sources")}
          className={`whitespace-nowrap border-b-2 px-3 py-2 ${tab === "sources" ? "border-lime-400 text-white" : "border-transparent text-zinc-400"}`}
        >
          Sumber
        </button>
      </nav>

      {loading ? <p className="text-sm text-zinc-500">Memuat...</p> : null}

      {tab === "sources" ? (
        <Sources api={api} />
      ) : tab === "log" ? (
        <div className="flex flex-col gap-3">
          {runs.length === 0 && !loading ? <p className="text-zinc-400">Belum ada proses.</p> : null}
          {runs.map((r) => (
            <details key={r.id} className="rounded-lg border border-white/10 bg-zinc-900/60 p-3 text-sm">
              <summary className="cursor-pointer">
                <span className={r.status === "success" ? "text-lime-300" : r.status === "error" ? "text-red-400" : "text-yellow-300"}>
                  ● {r.status}
                </span>{" "}
                {fmt(r.startedAt)} · {r.trigger} · {r.newItems} baru · {r.generatedArticles} artikel
              </summary>
              {r.error ? <p className="mt-2 text-red-300">{r.error}</p> : null}
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs text-zinc-400">{r.log.join("\n")}</pre>
            </details>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.length === 0 && !loading ? (
            <p className="rounded-lg border border-dashed border-white/15 p-8 text-center text-zinc-400">
              {tab === "pending" ? "Tidak ada artikel menunggu. Klik “Kumpulkan berita sekarang”." : "Kosong."}
            </p>
          ) : null}
          {items.map((a) => (
            <button
              key={a.id}
              onClick={() => setSelected(a)}
              className="flex gap-3 rounded-lg border border-white/10 bg-zinc-900/60 p-3 text-left hover:border-lime-400/50"
            >
              <div className="size-20 shrink-0 overflow-hidden rounded bg-zinc-800">
                {a.imageUrl ? <SafeImage src={a.imageUrl} alt="" className="size-full object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-bold">{a.title}</p>
                <p className="mt-1 text-xs text-zinc-400">
                  {categoryLabel(a.category)} · {a.sourceName ?? "Manual"} · {fmt(a.createdAt)}
                  {a.score ? ` · skor ${a.score}/10` : ""}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Editor({
  api,
  article,
  onClose,
}: {
  api: ReturnType<typeof useApi>;
  article: Article;
  onClose: (message?: string) => void;
}) {
  const [form, setForm] = useState({
    title: article.title,
    excerpt: article.excerpt,
    content: article.content,
    category: article.category,
    tags: article.tags.join(", "),
    imageUrl: article.imageUrl ?? "",
    imageCredit: article.imageCredit ?? "",
  });
  const [preview, setPreview] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function run(label: string, fn: () => Promise<string | void>) {
    setBusy(label);
    setError("");
    try {
      const msg = await fn();
      if (msg) onClose(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal");
    } finally {
      setBusy(null);
    }
  }

  const save = () =>
    api(`/articles/${article.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        title: form.title,
        excerpt: form.excerpt,
        content: form.content,
        category: form.category,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        imageUrl: form.imageUrl.trim() || null,
        imageCredit: form.imageCredit.trim() || null,
      }),
    });

  async function upload(file: File) {
    await run("upload", async () => {
      const body = new FormData();
      body.append("file", file);
      const { url } = await api<{ url: string }>("/upload", { method: "POST", body });
      setForm((f) => ({ ...f, imageUrl: url, imageCredit: "" }));
    });
  }

  const input = "w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <button onClick={() => onClose()} className="self-start text-sm text-zinc-400">
        ← Kembali
      </button>

      {article.sourceUrl ? (
        <p className="text-sm text-zinc-400">
          Sumber:{" "}
          <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-lime-300 underline">
            {article.sourceName}
          </a>
          {article.score ? ` · skor AI ${article.score}/10` : ""}
        </p>
      ) : null}

      <label className="flex flex-col gap-1 text-sm">
        Judul
        <input value={form.title} onChange={set("title")} className={`${input} text-lg font-bold`} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Ringkasan
        <textarea value={form.excerpt} onChange={set("excerpt")} rows={2} className={input} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          Kategori
          <select value={form.category} onChange={set("category")} className={input}>
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Tag (pisahkan dengan koma)
          <input value={form.tags} onChange={set("tags")} className={input} />
        </label>
      </div>

      <div className="flex flex-col gap-2 text-sm">
        Gambar
        {form.imageUrl ? (
          <SafeImage key={form.imageUrl} src={form.imageUrl} alt="" className="max-h-60 min-h-32 rounded-lg border border-white/10 object-cover" />
        ) : null}
        <input value={form.imageUrl} onChange={set("imageUrl")} placeholder="URL gambar" className={input} />
        <div className="flex flex-wrap items-center gap-2">
          <label className="cursor-pointer rounded-lg border border-white/15 px-3 py-2">
            {busy === "upload" ? "Mengupload..." : "📷 Upload gambar"}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
          <input value={form.imageCredit} onChange={set("imageCredit")} placeholder="Kredit gambar" className={`${input} flex-1`} />
        </div>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span>Isi artikel</span>
        <button onClick={() => setPreview((p) => !p)} className="text-lime-300">
          {preview ? "✏️ Edit" : "👁 Pratinjau"}
        </button>
      </div>
      {preview ? (
        <div className="prose-article rounded-lg border border-white/10 p-4">
          <Markdown>{form.content}</Markdown>
        </div>
      ) : (
        <textarea value={form.content} onChange={set("content")} rows={18} className={`${input} font-mono text-sm`} />
      )}

      {error ? <p className="rounded-lg bg-red-500/15 px-4 py-3 text-sm text-red-300">{error}</p> : null}

      <div className="sticky bottom-0 -mx-4 flex flex-wrap gap-2 border-t border-white/10 bg-zinc-950/95 px-4 py-3">
        {article.status !== "published" ? (
          <button
            disabled={!!busy}
            onClick={() =>
              run("publish", async () => {
                await save();
                await api(`/articles/${article.id}/publish`, { method: "POST" });
                return `✅ Terbit: ${form.title}`;
              })
            }
            className="rounded-lg bg-lime-400 px-4 py-2 font-bold text-zinc-950 disabled:opacity-60"
          >
            {busy === "publish" ? "Menerbitkan..." : "✅ Publish"}
          </button>
        ) : null}
        <button
          disabled={!!busy}
          onClick={() => run("save", async () => (await save(), "💾 Perubahan disimpan."))}
          className="rounded-lg border border-white/15 px-4 py-2 disabled:opacity-60"
        >
          {busy === "save" ? "Menyimpan..." : "💾 Simpan"}
        </button>
        {article.status === "published" ? (
          <>
            <a href={`/berita/${article.slug}`} target="_blank" className="rounded-lg border border-white/15 px-4 py-2">
              Lihat ↗
            </a>
            <button
              disabled={!!busy}
              onClick={() =>
                run("unpublish", async () => {
                  await api(`/articles/${article.id}/unpublish`, { method: "POST" });
                  return "Artikel ditarik dari website (jadi draft).";
                })
              }
              className="rounded-lg border border-white/15 px-4 py-2 disabled:opacity-60"
            >
              Tarik dari website
            </button>
          </>
        ) : null}
        {article.status !== "rejected" && article.status !== "published" ? (
          <button
            disabled={!!busy}
            onClick={() =>
              run("reject", async () => {
                const reason = window.prompt("Alasan ditolak (opsional):");
                if (reason === null) return; // cancelled
                await api(`/articles/${article.id}/reject`, { method: "POST", body: JSON.stringify({ reason: reason || undefined }) });
                return "❌ Artikel ditolak.";
              })
            }
            className="rounded-lg border border-red-400/40 px-4 py-2 text-red-300 disabled:opacity-60"
          >
            ❌ Tolak
          </button>
        ) : null}
        <button
          disabled={!!busy}
          onClick={() =>
            window.confirm("Hapus artikel ini permanen?") &&
            run("delete", async () => {
              await api(`/articles/${article.id}`, { method: "DELETE" });
              return "🗑 Artikel dihapus.";
            })
          }
          className="ml-auto rounded-lg px-3 py-2 text-sm text-zinc-500 disabled:opacity-60"
        >
          Hapus
        </button>
      </div>
    </div>
  );
}

function Sources({ api }: { api: ReturnType<typeof useApi> }) {
  const [list, setList] = useState<Source[]>([]);
  const [form, setForm] = useState({ name: "", type: "rss" as "rss" | "steam", url: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setList(await api<Source[]>("/sources"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat");
    }
  }, [api]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function act(fn: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal");
    } finally {
      setBusy(false);
    }
  }

  const input = "rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-sm";

  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void act(async () => {
            await api("/sources", { method: "POST", body: JSON.stringify(form) });
            setForm({ name: "", type: "rss", url: "" });
          });
        }}
        className="flex flex-col gap-2 rounded-lg border border-white/10 bg-zinc-900/60 p-3"
      >
        <p className="text-sm font-bold">Tambah sumber</p>
        <div className="flex gap-2">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nama, mis. IGN" className={`${input} flex-1`} />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as "rss" | "steam" })} className={input}>
            <option value="rss">RSS</option>
            <option value="steam">Steam</option>
          </select>
        </div>
        <input
          value={form.url}
          onChange={(e) => setForm({ ...form, url: e.target.value })}
          placeholder={form.type === "rss" ? "URL RSS feed, mis. https://feeds.feedburner.com/ign/games-all" : "Steam app id, mis. 1245620"}
          className={input}
        />
        <button disabled={busy || !form.name || !form.url} className="self-start rounded-lg bg-lime-400 px-4 py-2 text-sm font-bold text-zinc-950 disabled:opacity-50">
          Tambah
        </button>
      </form>

      {error ? <p className="rounded-lg bg-red-500/15 px-4 py-3 text-sm text-red-300">{error}</p> : null}

      {list.map((src) => (
        <div key={src.id} className={`rounded-lg border border-white/10 p-3 text-sm ${src.enabled ? "bg-zinc-900/60" : "opacity-50"}`}>
          <div className="flex items-center gap-2">
            <span className="flex-1 font-bold">{src.name}</span>
            <span className="rounded bg-white/10 px-1.5 text-xs">{src.type}</span>
            <button
              disabled={busy}
              onClick={() => act(() => api(`/sources/${src.id}`, { method: "PATCH", body: JSON.stringify({ enabled: !src.enabled }) }))}
              className="rounded-lg border border-white/15 px-3 py-1"
            >
              {src.enabled ? "Matikan" : "Aktifkan"}
            </button>
            <button
              disabled={busy}
              onClick={() => window.confirm(`Hapus sumber ${src.name}?`) && act(() => api(`/sources/${src.id}`, { method: "DELETE" }))}
              className="px-2 text-zinc-500"
              aria-label={`Hapus ${src.name}`}
            >
              🗑
            </button>
          </div>
          <p className="mt-1 truncate text-xs text-zinc-500">{src.url}</p>
          {src.lastError ? <p className="mt-1 text-xs text-red-300">✗ {src.lastError}</p> : null}
        </div>
      ))}
    </div>
  );
}
