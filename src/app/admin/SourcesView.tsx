"use client";

import { useCallback, useEffect, useState } from "react";
import { type Api, type Source, errorText, fmtTime } from "./api";
import { Icon } from "./icons";
import { Button, Field, Notice, Panel, Toggle, inputClass } from "./ui";

export function SourcesView({ api }: { api: Api }) {
  const [list, setList] = useState<Source[] | null>(null);
  const [form, setForm] = useState({ name: "", type: "rss" as "rss" | "steam", url: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setList(await api<Source[]>("/sources"));
    } catch (err) {
      setError(errorText(err, "Gagal memuat"));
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
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="flex flex-col gap-2">
        {error ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}
        {list?.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-line p-10 text-center text-sm text-muted">
            Belum ada sumber. Tambahkan RSS feed media game atau Steam app id.
          </div>
        ) : null}
        {list?.map((src) => (
          <div key={src.id} className={`flex items-start gap-3 rounded-2xl bg-surface p-4 ${src.enabled ? "" : "opacity-60"}`}>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="font-semibold">{src.name}</p>
                <span className="rounded-md bg-[#eef0f4] px-1.5 py-0.5 text-xs text-muted">
                  {src.type === "rss" ? "RSS" : "Steam"}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-muted">{src.url}</p>
              {src.lastError ? (
                <p className="mt-1.5 text-xs text-bad">Gagal terakhir: {src.lastError}</p>
              ) : src.lastFetchedAt ? (
                <p className="mt-1.5 text-xs text-muted">Diambil {fmtTime(src.lastFetchedAt)}</p>
              ) : null}
            </div>
            <Toggle
              checked={src.enabled}
              disabled={busy}
              label={`${src.enabled ? "Matikan" : "Aktifkan"} ${src.name}`}
              onChange={(enabled) => act(() => api(`/sources/${src.id}`, { method: "PATCH", body: JSON.stringify({ enabled }) }))}
            />
            <button
              disabled={busy}
              onClick={() => window.confirm(`Hapus sumber ${src.name}?`) && act(() => api(`/sources/${src.id}`, { method: "DELETE" }))}
              className="rounded-full p-1 text-muted hover:text-bad"
              aria-label={`Hapus ${src.name}`}
            >
              <Icon name="trash" className="size-4" />
            </button>
          </div>
        ))}
      </div>

      <Panel className="lg:sticky lg:top-24">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void act(async () => {
              await api("/sources", { method: "POST", body: JSON.stringify(form) });
              setForm({ name: "", type: "rss", url: "" });
            });
          }}
          className="flex flex-col gap-4"
        >
          <h2 className="font-wide text-lg font-extrabold">Tambah sumber</h2>
          <Field label="Nama">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Mis. IGN" className={inputClass} />
          </Field>
          <Field label="Jenis">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as "rss" | "steam" })} className={inputClass}>
              <option value="rss">RSS feed</option>
              <option value="steam">Berita game Steam</option>
            </select>
          </Field>
          <Field label={form.type === "rss" ? "URL feed" : "Steam app id"} hint={form.type === "rss" ? "Contoh: https://feeds.feedburner.com/ign/games-all" : "Angka di URL halaman Steam, mis. 1245620"}>
            <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className={inputClass} />
          </Field>
          <Button variant="primary" disabled={busy || !form.name || !form.url}>
            Tambah sumber
          </Button>
        </form>
      </Panel>
    </div>
  );
}
