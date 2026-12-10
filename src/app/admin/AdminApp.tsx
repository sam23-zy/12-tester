"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/Logo";
import { type Api, type Article, type AutoPublishSettings, type Run, type Stats, errorText, useApi } from "./api";
import { AdsView } from "./AdsView";
import { ArticlesView } from "./ArticlesView";
import { Editor } from "./Editor";
import { Icon, type IconName } from "./icons";
import { RunsView } from "./RunsView";
import { SettingsView } from "./SettingsView";
import { SourcesView } from "./SourcesView";
import { Button, Notice, inputClass } from "./ui";

const KEY_STORAGE = "gameinfo-admin-key";

type Section = "artikel" | "log" | "sumber" | "iklan" | "pengaturan";
const SECTIONS: { id: Section; label: string; icon: IconName }[] = [
  { id: "artikel", label: "Artikel", icon: "articles" },
  { id: "log", label: "Log AI", icon: "log" },
  { id: "sumber", label: "Sumber", icon: "sources" },
  { id: "iklan", label: "Iklan", icon: "ads" },
  { id: "pengaturan", label: "Pengaturan", icon: "settings" },
];
const isSection = (v: string): v is Section => SECTIONS.some((s) => s.id === v);

export type Message = { text: string; tone?: "info" | "error" | "good" };

export function AdminApp({ siteName }: { siteName: string }) {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Restore the saved key once on the client.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setApiKey(localStorage.getItem(KEY_STORAGE));
    setReady(true);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(KEY_STORAGE);
    setApiKey(null);
  }, []);

  if (!ready) return null;
  if (!apiKey) {
    return (
      <Login
        siteName={siteName}
        onLogin={(k) => {
          localStorage.setItem(KEY_STORAGE, k);
          setApiKey(k);
        }}
      />
    );
  }
  return <Dashboard apiKey={apiKey} siteName={siteName} onLogout={logout} />;
}

function Login({ siteName, onLogin }: { siteName: string; onLogin: (key: string) => void }) {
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
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-ink px-4">
      <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4 rounded-3xl bg-surface p-6 sm:p-8">
        <LogoMark className="size-10" />
        <div>
          <h1 className="font-wide text-2xl font-extrabold">Admin {siteName}</h1>
          <p className="mt-1 text-sm text-muted">Masukkan ADMIN_API_KEY dari menu Environment di Render.</p>
        </div>
        <input
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="ADMIN_API_KEY"
          autoComplete="current-password"
          aria-label="Kunci admin"
          className={inputClass}
        />
        {error ? <Notice tone="error">{error}</Notice> : null}
        <Button variant="primary" disabled={busy || !key.trim()} className="py-3">
          {busy ? "Memeriksa..." : "Masuk"}
        </Button>
      </form>
    </main>
  );
}

function Dashboard({ apiKey, siteName, onLogout }: { apiKey: string; siteName: string; onLogout: () => void }) {
  const baseApi = useApi(apiKey);
  // Log out when the key stops working (e.g. it was rotated on the server).
  const api: Api = useCallback(
    async (path, init) => {
      try {
        return await baseApi(path, init);
      } catch (err) {
        if (/API key/i.test(errorText(err))) onLogout();
        throw err;
      }
    },
    [baseApi, onLogout],
  ) as Api;

  const [section, setSectionState] = useState<Section>("artikel");
  const [stats, setStats] = useState<Stats | null>(null);
  const [autoPublish, setAutoPublish] = useState<AutoPublishSettings | null>(null);
  const [version, setVersion] = useState(0);
  const [selected, setSelected] = useState<Article | null>(null);
  const [collecting, setCollecting] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const bump = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    // Remember the open section in the URL hash so a reload keeps it.
    const fromHash = location.hash.slice(1);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isSection(fromHash)) setSectionState(fromHash);
  }, []);
  const setSection = (s: Section) => {
    setSectionState(s);
    setSelected(null);
    history.replaceState(null, "", `#${s}`);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([api<Stats>("/stats"), api<{ autoPublish: AutoPublishSettings }>("/settings")])
      .then(([s, settings]) => {
        if (cancelled) return;
        setStats(s);
        setAutoPublish(settings.autoPublish);
      })
      .catch((err) => !cancelled && setMessage({ text: errorText(err, "Gagal memuat"), tone: "error" }));
    return () => {
      cancelled = true;
    };
  }, [api, version]);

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
            setMessage({ text: `AI sedang bekerja: ${last}` });
            continue;
          }
          setMessage(runSummary(run));
          break;
        }
      } catch (err) {
        setMessage({ text: errorText(err, "Gagal memantau proses"), tone: "error" });
      } finally {
        watching.current = null;
        setCollecting(false);
        bump();
      }
    },
    [api, bump],
  );

  // If a run is already going when the page opens (scheduled run, or after a reload), follow it.
  const runningId = stats?.lastRun?.status === "running" ? stats.lastRun.id : null;
  useEffect(() => {
    // Polling the server is an external subscription, so starting it from an effect is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (runningId !== null) void watchRun(runningId);
  }, [runningId, watchRun]);

  async function collect() {
    setCollecting(true);
    setMessage({ text: "Memulai AI..." });
    try {
      const r = await api<{ skipped?: boolean; reason?: string; runId: number }>("/collect?background=1", {
        method: "POST",
      });
      if (r.skipped) setMessage({ text: `${r.reason} Menunggu proses itu selesai...` });
      await watchRun(r.runId);
    } catch (err) {
      setMessage({ text: errorText(err), tone: "error" });
      setCollecting(false);
    }
  }

  const pending = stats?.byStatus.pending ?? 0;
  const current = SECTIONS.find((s) => s.id === section)!;

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-dvh flex-col bg-ink p-4 text-white lg:flex">
        <div className="flex items-center gap-2.5 px-2 py-2">
          <LogoMark />
          <div className="leading-tight">
            <p className="font-wide font-extrabold">{siteName}</p>
            <p className="text-xs text-white/60">Ruang redaksi</p>
          </div>
        </div>
        <nav className="mt-6 flex flex-col gap-1" aria-label="Menu admin">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSection(s.id)}
              aria-current={section === s.id ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                section === s.id ? "bg-white text-ink" : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon name={s.icon} />
              <span className="flex-1">{s.label}</span>
              {s.id === "artikel" && pending > 0 ? (
                <span className="rounded-full bg-signal px-2 text-xs font-bold text-ink">{pending}</span>
              ) : null}
            </button>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-1 border-t border-white/10 pt-4 text-sm">
          <a href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-white/75 hover:bg-white/10 hover:text-white">
            <Icon name="external" />
            Buka website
          </a>
          <button onClick={onLogout} className="flex items-center gap-3 rounded-xl px-3 py-2 text-left text-white/75 hover:bg-white/10 hover:text-white">
            <Icon name="logout" />
            Keluar
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
            <LogoMark className="size-7 lg:hidden" />
            <div className="min-w-0 flex-1">
              <h1 className="font-wide truncate text-lg font-extrabold sm:text-xl">{selected ? "Edit artikel" : current.label}</h1>
              <AutoStatus settings={autoPublish} onClick={() => setSection("pengaturan")} />
            </div>
            <Button variant="primary" onClick={collect} disabled={collecting} className="shrink-0">
              <Icon name={collecting ? "spinner" : "bolt"} className={collecting ? "animate-spin" : ""} />
              <span className="hidden sm:inline">{collecting ? "AI bekerja..." : "Kumpulkan berita"}</span>
              <span className="sm:hidden">{collecting ? "Proses" : "Kumpulkan"}</span>
            </Button>
            <button onClick={onLogout} className="rounded-full p-2 text-muted hover:text-ink lg:hidden" aria-label="Keluar">
              <Icon name="logout" />
            </button>
          </div>
        </header>

        <main className="flex flex-col gap-5 px-4 pt-5 pb-28 sm:px-6 sm:pt-6 lg:pb-10">
          {message ? (
            <Notice tone={message.tone} onClose={collecting ? undefined : () => setMessage(null)}>
              {message.text}
            </Notice>
          ) : null}

          {selected ? (
            <Editor
              api={api}
              article={selected}
              onClose={(msg) => {
                setSelected(null);
                if (msg) setMessage(msg);
                bump();
              }}
            />
          ) : section === "artikel" ? (
            <ArticlesView api={api} stats={stats} version={version} onOpen={setSelected} onChanged={bump} onMessage={setMessage} />
          ) : section === "log" ? (
            <RunsView api={api} version={version} />
          ) : section === "sumber" ? (
            <SourcesView api={api} />
          ) : section === "iklan" ? (
            <AdsView api={api} />
          ) : (
            <SettingsView
              api={api}
              stats={stats}
              onSaved={(s) => setAutoPublish(s)}
              onPublished={(msg) => {
                setMessage(msg);
                bump();
              }}
            />
          )}
        </main>
      </div>

      {/* Bottom tabs (phone and tablet) */}
      {!selected ? (
        <nav
          aria-label="Menu admin"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSection(s.id)}
              aria-current={section === s.id ? "page" : undefined}
              className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${section === s.id ? "text-ink" : "text-muted"}`}
            >
              <span className={`rounded-full px-3 py-1 ${section === s.id ? "bg-[#dde2ea]" : ""}`}>
                <Icon name={s.icon} />
              </span>
              {s.label}
              {s.id === "artikel" && pending > 0 ? (
                <span className="absolute top-1.5 left-1/2 ml-3 rounded-full bg-bad px-1.5 text-[10px] leading-4 font-bold text-white">
                  {pending}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
      ) : null}
    </div>
  );
}

function AutoStatus({ settings, onClick }: { settings: AutoPublishSettings | null; onClick: () => void }) {
  if (!settings) return <p className="h-4" />;
  return (
    <button onClick={onClick} className="flex max-w-full items-center gap-1.5 text-xs text-muted hover:text-ink">
      <span className={`size-2 shrink-0 rounded-full ${settings.enabled ? "bg-good" : "bg-[#b4bccb]"}`} aria-hidden="true" />
      <span className="truncate">
        {settings.enabled ? `Terbit otomatis aktif, skor ${settings.minScore}+` : "Terbit otomatis mati"}
      </span>
    </button>
  );
}

function runSummary(run: Run): Message {
  if (run.status === "error") return { text: `Gagal: ${run.error ?? "lihat Log AI"}`, tone: "error" };
  const waiting = run.generatedArticles - run.autoPublished;
  const parts = [`${run.generatedArticles} artikel baru dari ${run.newItems} berita sumber`];
  if (run.autoPublished) parts.push(`${run.autoPublished} langsung terbit`);
  if (waiting) parts.push(`${waiting} menunggu review`);
  return {
    text: `Selesai: ${parts.join(", ")}.${run.error ? ` Catatan: ${run.error}` : ""}`,
    tone: run.generatedArticles ? "good" : "info",
  };
}
