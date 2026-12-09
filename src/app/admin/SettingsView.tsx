"use client";

import { useEffect, useState } from "react";
import { CategoryDot } from "@/components/Category";
import { CATEGORIES } from "@/lib/categories";
import type { Message } from "./AdminApp";
import { type Api, type ApplyResult, type AutoPublishSettings, type Stats, errorText } from "./api";
import { Button, Notice, Panel, Toggle } from "./ui";

export function SettingsView({
  api,
  stats,
  onSaved,
  onPublished,
}: {
  api: Api;
  stats: Stats | null;
  onSaved: (s: AutoPublishSettings) => void;
  onPublished: (m: Message) => void;
}) {
  const [saved, setSaved] = useState<AutoPublishSettings | null>(null);
  const [form, setForm] = useState<AutoPublishSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    api<{ autoPublish: AutoPublishSettings }>("/settings")
      .then(({ autoPublish }) => {
        if (cancelled) return;
        setSaved(autoPublish);
        setForm(autoPublish);
      })
      .catch((err) => !cancelled && setError(errorText(err, "Gagal memuat")));
    return () => {
      cancelled = true;
    };
  }, [api]);

  if (!form || !saved) {
    return error ? <Notice tone="error">{error}</Notice> : <div className="h-96 animate-pulse rounded-2xl bg-[#dde2ea]" />;
  }

  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const update = <K extends keyof AutoPublishSettings>(key: K, value: AutoPublishSettings[K]) =>
    setForm((f) => (f ? { ...f, [key]: value } : f));

  async function save() {
    setBusy(true);
    setError("");
    try {
      const { autoPublish } = await api<{ autoPublish: AutoPublishSettings }>("/settings", {
        method: "PATCH",
        body: JSON.stringify({ autoPublish: form }),
      });
      setSaved(autoPublish);
      setForm(autoPublish);
      onSaved(autoPublish);
      setNotice(autoPublish.enabled ? "Disimpan. Artikel baru dari AI akan diperiksa dengan aturan ini." : "Disimpan. Terbit otomatis mati, semua artikel menunggu review.");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const toggleCategory = (slug: string) =>
    update(
      "categories",
      form.categories.includes(slug) ? form.categories.filter((c) => c !== slug) : [...form.categories, slug],
    );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="flex flex-col gap-4">
        {error ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}
        {notice && !dirty ? <Notice tone="good" onClose={() => setNotice("")}>{notice}</Notice> : null}

        <Panel className={form.enabled ? "ring-2 ring-good" : ""}>
          <div className="flex items-start gap-4">
            <div className="flex-1">
              <h2 className="font-wide text-xl font-extrabold">Terbit otomatis</h2>
              <p className="mt-1 text-sm text-muted">
                Artikel dari AI langsung tayang di website kalau memenuhi semua syarat di bawah. Yang tidak memenuhi tetap
                masuk antrean untuk kamu review.
              </p>
            </div>
            <Toggle size="lg" checked={form.enabled} onChange={(v) => update("enabled", v)} label="Terbit otomatis" />
          </div>
        </Panel>

        <Panel className="flex flex-col divide-y divide-line py-1 sm:py-2">
          {!form.enabled ? (
            <p className="pb-4 text-sm text-muted">Aturan tetap bisa diatur, tapi baru dipakai setelah terbit otomatis dinyalakan.</p>
          ) : null}

          <Rule title="Skor AI minimal" description="AI memberi skor 1 sampai 10 untuk seberapa penting beritanya. Berita besar biasanya 8 ke atas.">
            <div className="flex w-full items-center gap-4 sm:w-64">
              <input
                type="range"
                min={1}
                max={10}
                value={form.minScore}
                onChange={(e) => update("minScore", Number(e.target.value))}
                aria-label="Skor AI minimal"
                className="h-2 flex-1 cursor-pointer accent-ink"
              />
              <output className="font-wide w-14 text-right text-2xl font-extrabold tabular-nums">{form.minScore}</output>
            </div>
          </Rule>

          <Rule inline title="Wajib ada gambar" description="Artikel tanpa gambar selalu menunggu review.">
            <Toggle checked={form.requireImage} onChange={(v) => update("requireImage", v)} label="Wajib ada gambar" />
          </Rule>

          <Rule
            title="Pastikan gambar bisa dibuka"
            description="Beberapa situs memblokir gambarnya dipakai di situs lain. Server mengecek dulu sebelum menerbitkan."
            nested
            inline
          >
            <Toggle
              checked={form.requireImage && form.checkImageLoads}
              disabled={!form.requireImage}
              onChange={(v) => update("checkImageLoads", v)}
              label="Pastikan gambar bisa dibuka"
            />
          </Rule>

          <Rule title="Kategori" description="Pilih kategori yang boleh terbit otomatis. Tidak memilih apa pun berarti semua kategori." stacked>
            <div className="flex flex-wrap gap-2">
              <Chip active={form.categories.length === 0} onClick={() => update("categories", [])}>
                Semua kategori
              </Chip>
              {CATEGORIES.map((c) => (
                <Chip key={c.slug} active={form.categories.includes(c.slug)} onClick={() => toggleCategory(c.slug)}>
                  <CategoryDot slug={c.slug} className="size-2" />
                  {c.label}
                </Chip>
              ))}
            </div>
          </Rule>

          <Rule title="Panjang artikel minimal" description="Artikel yang terlalu pendek biasanya kurang informasi.">
            <NumberInput value={form.minWords} min={0} max={2000} step={50} unit="kata" label="Panjang minimal" onChange={(v) => update("minWords", v)} />
          </Rule>

          <Rule
            title="Batas per hari"
            description={`Maksimal artikel yang terbit otomatis per hari (WIB). Isi 0 untuk tanpa batas.${
              stats ? ` Hari ini sudah ${stats.autoPublishedToday}.` : ""
            }`}
          >
            <NumberInput value={form.maxPerDay} min={0} max={200} step={1} unit="artikel" label="Batas per hari" onChange={(v) => update("maxPerDay", v)} />
          </Rule>
        </Panel>

        <div className="hidden justify-end gap-2 lg:flex">
          <Button variant="ghost" disabled={!dirty || busy} onClick={() => setForm(saved)}>
            Batalkan perubahan
          </Button>
          <Button variant="primary" disabled={!dirty || busy} onClick={save} className="px-6">
            {busy ? "Menyimpan..." : "Simpan pengaturan"}
          </Button>
        </div>
      </div>

      <ApplyPanel api={api} dirty={dirty} pending={stats?.byStatus.pending ?? 0} onPublished={onPublished} />

      {/* Save bar on phones and tablets, shown only with unsaved changes */}
      {dirty ? (
        <div className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex items-center gap-3 rounded-2xl bg-ink p-3 pl-4 text-sm text-white shadow-lg lg:hidden">
          <span className="flex-1">Ada perubahan</span>
          <button onClick={() => setForm(saved)} className="px-2 text-white/70 hover:text-white">
            Batal
          </button>
          <Button onClick={save} disabled={busy} className="bg-white">
            {busy ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function ApplyPanel({
  api,
  dirty,
  pending,
  onPublished,
}: {
  api: Api;
  dirty: boolean;
  pending: number;
  onPublished: (m: Message) => void;
}) {
  const [preview, setPreview] = useState<ApplyResult | null>(null);
  const [busy, setBusy] = useState<"check" | "apply" | null>(null);
  const [error, setError] = useState("");

  async function check() {
    setBusy("check");
    setError("");
    try {
      setPreview(await api<ApplyResult>("/settings/apply?dryRun=1", { method: "POST" }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  async function apply() {
    setBusy("apply");
    setError("");
    try {
      const r = await api<ApplyResult>("/settings/apply", { method: "POST" });
      setPreview(null);
      onPublished({
        text: r.published.length ? `${r.published.length} artikel dari antrean diterbitkan.` : "Tidak ada artikel yang memenuhi syarat.",
        tone: r.published.length ? "good" : "info",
      });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Panel className="flex flex-col gap-4 lg:sticky lg:top-24">
      <div>
        <h2 className="font-wide text-lg font-extrabold">Terapkan ke antrean</h2>
        <p className="mt-1 text-sm text-muted">
          Cek {pending} artikel yang sedang menunggu dengan aturan yang tersimpan. Kamu lihat hasilnya dulu sebelum ada yang
          terbit.
        </p>
      </div>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {dirty ? <p className="text-xs text-bad">Simpan pengaturan dulu sebelum mengecek antrean.</p> : null}

      {preview ? (
        <div className="flex flex-col gap-3 text-sm">
          <div>
            <p className="font-semibold">
              {preview.published.length} dari {preview.checked} artikel akan terbit
            </p>
            {preview.published.length ? (
              <ul className="mt-2 flex flex-col gap-1.5">
                {preview.published.map((a) => (
                  <li key={a.id} className="flex gap-2">
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-good" aria-hidden="true" />
                    <span className="line-clamp-2">{a.title}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {preview.waiting.length ? (
            <details className="rounded-xl bg-paper p-3">
              <summary className="cursor-pointer font-semibold">{preview.waiting.length} tetap menunggu</summary>
              <ul className="mt-2 flex flex-col gap-2.5">
                {preview.waiting.map((a) => (
                  <li key={a.id}>
                    <p className="line-clamp-1">{a.title}</p>
                    <p className="text-xs text-muted">{a.reasons.join(", ")}</p>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
          <div className="flex gap-2">
            <Button variant="good" disabled={!!busy || preview.published.length === 0} onClick={apply} className="flex-1">
              {busy === "apply" ? "Menerbitkan..." : `Terbitkan ${preview.published.length} artikel`}
            </Button>
            <Button variant="ghost" disabled={!!busy} onClick={() => setPreview(null)}>
              Batal
            </Button>
          </div>
        </div>
      ) : (
        <Button disabled={dirty || !!busy || pending === 0} onClick={check}>
          {busy === "check" ? "Mengecek gambar dan aturan..." : "Cek antrean"}
        </Button>
      )}
    </Panel>
  );
}

function Rule({
  title,
  description,
  children,
  nested,
  stacked,
  inline,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  nested?: boolean;
  stacked?: boolean;
  /** Small control (a switch): stays on the right, also on phones. */
  inline?: boolean;
}) {
  const layout = stacked
    ? "flex-col"
    : inline
      ? "flex-row items-center gap-4 sm:gap-6"
      : "flex-col sm:flex-row sm:items-center sm:gap-6";
  return (
    <div className={`flex gap-3 py-4 ${layout} ${nested ? "pl-4 sm:pl-6" : ""}`}>
      <div className="flex-1">
        <p className={`font-semibold ${nested ? "text-sm" : ""}`}>{title}</p>
        <p className="mt-0.5 text-sm text-muted">{description}</p>
      </div>
      <div className={stacked ? "" : "shrink-0"}>{children}</div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
        active ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink"
      }`}
    >
      {children}
    </button>
  );
}

function NumberInput({
  value,
  min,
  max,
  step,
  unit,
  label,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  label: string;
  onChange: (v: number) => void;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v)));
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(clamp(value - step))}
        className="size-10 shrink-0 rounded-full border border-line bg-surface text-lg font-semibold hover:border-ink"
        aria-label={`Kurangi ${label}`}
      >
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value) || 0))}
        aria-label={label}
        className="h-10 w-20 shrink-0 rounded-xl border border-line bg-surface text-center text-[15px] font-semibold tabular-nums outline-none focus:border-ink"
      />
      <button
        type="button"
        onClick={() => onChange(clamp(value + step))}
        className="size-10 shrink-0 rounded-full border border-line bg-surface text-lg font-semibold hover:border-ink"
        aria-label={`Tambah ${label}`}
      >
        +
      </button>
      <span className="text-sm text-muted">{unit}</span>
    </div>
  );
}
