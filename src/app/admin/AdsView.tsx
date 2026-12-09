"use client";

import { useEffect, useState } from "react";
import { AD_KIND_LABEL, parseAdCode } from "@/lib/ad-code";
import { type AdsSettings, type Api, errorText } from "./api";
import { Button, Notice, Panel, Toggle } from "./ui";

type CodeKey = "home" | "articleMiddle" | "articleEnd" | "socialBar";

const SPOTS: { key: CodeKey; title: string; description: string }[] = [
  {
    key: "home",
    title: "Beranda",
    description: "Di bawah berita utama. Cocok: Native Banner, atau Banner 300×250 / 728×90.",
  },
  {
    key: "articleMiddle",
    title: "Tengah artikel",
    description: "Di antara paragraf, hanya di artikel yang cukup panjang. Cocok: Native Banner atau Banner 300×250.",
  },
  {
    key: "articleEnd",
    title: "Akhir artikel",
    description: "Setelah isi artikel, sebelum link sumber. Cocok: Native Banner atau Banner 300×250.",
  },
];

export function AdsView({ api }: { api: Api }) {
  const [saved, setSaved] = useState<AdsSettings | null>(null);
  const [form, setForm] = useState<AdsSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    api<{ ads: AdsSettings }>("/settings")
      .then(({ ads }) => {
        if (cancelled) return;
        setSaved(ads);
        setForm(ads);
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
  const update = <K extends keyof AdsSettings>(key: K, value: AdsSettings[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));
  const invalid = (["home", "articleMiddle", "articleEnd", "socialBar"] as const).some((k) => !parseAdCode(form[k]).ok);

  async function save() {
    setBusy(true);
    setError("");
    try {
      const { ads } = await api<{ ads: AdsSettings }>("/settings", { method: "PATCH", body: JSON.stringify({ ads: form }) });
      setSaved(ads);
      setForm(ads);
      setNotice("Disimpan. Iklan di website langsung berubah (muat ulang halaman untuk melihat).");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="flex flex-col gap-4">
        {error ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}
        {notice && !dirty ? <Notice tone="good" onClose={() => setNotice("")}>{notice}</Notice> : null}

        <Panel>
          <div className="flex items-start gap-4">
            <div className="flex-1">
              <h2 className="font-wide text-xl font-extrabold">Mode uji</h2>
              <p className="mt-1 text-sm text-muted">
                Tampilkan kotak &quot;Tempat iklan (mode uji)&quot; di setiap tempat yang belum punya kode, supaya kamu bisa
                melihat letaknya. Matikan sebelum situs ditinjau jaringan iklan.
              </p>
            </div>
            <Toggle size="lg" checked={form.test} onChange={(v) => update("test", v)} label="Mode uji" />
          </div>
        </Panel>

        <Panel className="flex flex-col gap-1">
          <h2 className="font-wide text-lg font-extrabold">Tempat iklan</h2>
          <p className="text-sm text-muted">
            Tempel kode iklan dari Adsterra, satu kode per kolom. Kosongkan kolom untuk mematikan iklan di tempat itu.
          </p>
          <div className="mt-2 flex flex-col divide-y divide-line">
            {SPOTS.map((s) => (
              <CodeField
                key={s.key}
                title={s.title}
                description={s.description}
                value={form[s.key]}
                onChange={(v) => update(s.key, v)}
                expect="slot"
              />
            ))}
          </div>
        </Panel>

        <Panel className="flex flex-col gap-1">
          <CodeField
            title="Social Bar"
            description="Iklan mengambang di pojok layar, tampil di semua halaman publik. Opsional, lebih mengganggu pembaca."
            value={form.socialBar}
            onChange={(v) => update("socialBar", v)}
            expect="script"
          />
        </Panel>

        <Panel className="flex flex-col gap-2">
          <div>
            <h2 className="font-semibold">Baris ads.txt tambahan</h2>
            <p className="mt-0.5 text-sm text-muted">
              Hanya kalau jaringan iklan memintanya. Tampil di <span className="font-mono">/ads.txt</span>, satu baris per
              entri.
            </p>
          </div>
          <textarea
            value={form.adsTxt}
            onChange={(e) => update("adsTxt", e.target.value)}
            rows={3}
            spellCheck={false}
            placeholder="contoh: adsterra.com, 1234567, DIRECT"
            aria-label="Baris ads.txt tambahan"
            className="w-full rounded-xl border border-line bg-paper px-3 py-2 font-mono text-xs outline-none focus:border-ink"
          />
        </Panel>

        <div className="hidden justify-end gap-2 lg:flex">
          <Button variant="ghost" disabled={!dirty || busy} onClick={() => setForm(saved)}>
            Batalkan perubahan
          </Button>
          <Button variant="primary" disabled={!dirty || busy || invalid} onClick={save} className="px-6">
            {busy ? "Menyimpan..." : "Simpan iklan"}
          </Button>
        </div>
      </div>

      <Guide />

      {dirty ? (
        <div className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex items-center gap-3 rounded-2xl bg-ink p-3 pl-4 text-sm text-white shadow-lg lg:hidden">
          <span className="flex-1">{invalid ? "Ada kode yang belum benar" : "Ada perubahan"}</span>
          <button onClick={() => setForm(saved)} className="px-2 text-white/70 hover:text-white">
            Batal
          </button>
          <Button onClick={save} disabled={busy || invalid} className="bg-white">
            {busy ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function CodeField({
  title,
  description,
  value,
  onChange,
  expect,
}: {
  title: string;
  description: string;
  value: string;
  onChange: (v: string) => void;
  /** slot: a banner or native banner; script: a single script (Social Bar) */
  expect: "slot" | "script";
}) {
  const result = parseAdCode(value);
  let status: { text: string; tone: "muted" | "good" | "bad" };
  if (!result.ok) status = { text: result.error, tone: "bad" };
  else if (!result.ad) status = { text: "Kosong, tidak ada iklan di sini.", tone: "muted" };
  else if (expect === "slot" && result.ad.kind === "script")
    status = { text: "Ini kode Social Bar/skrip biasa. Tempel di kolom Social Bar.", tone: "bad" };
  else if (expect === "script" && result.ad.kind !== "script")
    status = { text: "Ini kode banner. Tempel di salah satu tempat iklan di atas.", tone: "bad" };
  else {
    const size = result.ad.kind === "banner" ? ` ${result.ad.width}×${result.ad.height}` : "";
    status = { text: `Terbaca: ${AD_KIND_LABEL[result.ad.kind]}${size}`, tone: "good" };
  }
  const toneClass = { muted: "text-muted", good: "text-good", bad: "text-bad" }[status.tone];

  return (
    <div className="flex flex-col gap-2 py-4 first:pt-2 last:pb-1">
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-sm text-muted">{description}</p>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={value ? 5 : 2}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        placeholder="Tempel kode iklan di sini"
        aria-label={`Kode iklan ${title}`}
        className={`w-full rounded-xl border bg-paper px-3 py-2 font-mono text-xs outline-none focus:border-ink ${
          status.tone === "bad" ? "border-bad" : "border-line"
        }`}
      />
      <p className={`text-xs font-medium ${toneClass}`}>{status.text}</p>
    </div>
  );
}

function Guide() {
  return (
    <Panel className="flex flex-col gap-3 text-sm lg:sticky lg:top-24">
      <h2 className="font-wide text-lg font-extrabold">Ambil kode di Adsterra</h2>
      <ol className="flex list-decimal flex-col gap-2 pl-5 text-ink-soft">
        <li>
          Masuk ke Adsterra sebagai <b>Publisher</b>, buka <b>Websites</b>, lalu tambahkan situs ini.
        </li>
        <li>
          Pilih format <b>Native Banner</b> (paling rapi untuk situs berita) atau <b>Banner 300×250</b>. Buat satu unit untuk
          setiap tempat iklan.
        </li>
        <li>
          Ketuk <b>Get code</b>, salin seluruh kodenya, lalu tempel di kolom yang sesuai di halaman ini.
        </li>
        <li>Simpan. Iklan langsung tampil di website tanpa deploy ulang.</li>
      </ol>
      <p className="rounded-xl bg-paper p-3 text-xs text-muted">
        Popunder tidak disediakan di sini: membuka tab baru tanpa diminta mengganggu pembaca dan bisa merugikan peringkat
        di Google. Jangan klik iklan di situs sendiri.
      </p>
    </Panel>
  );
}
