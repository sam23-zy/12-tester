"use client";

import { useEffect, useRef, useState } from "react";
import { CategoryTag } from "@/components/Category";
import { ImagePlaceholder, SafeImage } from "@/components/SafeImage";
import type { Message } from "./AdminApp";
import { type Api, type Article, type Stats, type Status, STATUS_LABEL, errorText, fmtTime } from "./api";
import { Icon } from "./icons";
import { AutoBadge, Button, Notice, ScoreBadge, inputClass } from "./ui";

const ORDER: Status[] = ["pending", "published", "draft", "rejected"];

export function ArticlesView({
  api,
  stats,
  version,
  onOpen,
  onChanged,
  onMessage,
}: {
  api: Api;
  stats: Stats | null;
  version: number;
  onOpen: (a: Article) => void;
  onChanged: () => void;
  onMessage: (m: Message) => void;
}) {
  const [status, setStatus] = useState<Status>("pending");
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Article[] | null>(null);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState<BulkAction | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Debounce the search box.
  useEffect(() => {
    const t = setTimeout(() => setQ(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ status, sort: status === "pending" ? "score" : "newest", limit: String(PAGE_LIMIT) });
    if (q) params.set("q", q);
    api<{ items: Article[]; total: number }>(`/articles?${params}`)
      .then((d) => {
        if (cancelled) return;
        setItems(d.items);
        setTotal(d.total);
        // Keep only selections that are still in the list.
        const ids = new Set(d.items.map((a) => a.id));
        setSelected((prev) => new Set([...prev].filter((id) => ids.has(id))));
        setError("");
      })
      .catch((err) => !cancelled && setError(errorText(err, "Gagal memuat")));
    return () => {
      cancelled = true;
    };
  }, [api, status, q, version]);

  async function quickPublish(a: Article) {
    setBusyId(a.id);
    try {
      await api(`/articles/${a.id}/publish`, { method: "POST" });
      onMessage({ text: `Terbit: ${a.title}`, tone: "good" });
      onChanged();
    } catch (err) {
      onMessage({ text: errorText(err), tone: "error" });
    } finally {
      setBusyId(null);
    }
  }

  const clearSelection = () => {
    setSelected(new Set());
    setConfirmDelete(false);
  };

  function toggle(id: number) {
    setConfirmDelete(false);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const allSelected = !!items?.length && items.every((a) => selected.has(a.id));
  function toggleAll() {
    setConfirmDelete(false);
    setSelected(allSelected || !items ? new Set() : new Set(items.map((a) => a.id)));
  }

  async function runBulk(action: BulkAction) {
    const ids = [...selected];
    setBulkBusy(action);
    try {
      const r = await api<{ changed: number }>("/articles/bulk", { method: "POST", body: JSON.stringify({ action, ids }) });
      onMessage({ text: `${r.changed} artikel ${BULK_DONE[action]}.`, tone: action === "delete" ? "info" : "good" });
      clearSelection();
      onChanged();
    } catch (err) {
      onMessage({ text: errorText(err), tone: "error" });
    } finally {
      setBulkBusy(null);
      setConfirmDelete(false);
    }
  }

  return (
    <div className={`flex flex-col gap-4 ${selected.size ? "pb-24" : ""}`}>
      {stats ? (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Menunggu review" value={stats.byStatus.pending} highlight={stats.byStatus.pending > 0} />
          <Stat label="Terbit hari ini" value={stats.publishedToday} />
          <Stat label="Otomatis hari ini" value={stats.autoPublishedToday} />
          <Stat
            label="Proses terakhir"
            value={stats.lastRun ? fmtTime(stats.lastRun.startedAt) : "Belum ada"}
            small
            tone={stats.lastRun?.status === "error" ? "bad" : undefined}
          />
        </dl>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div role="tablist" aria-label="Status artikel" className="no-scrollbar flex gap-1 overflow-x-auto rounded-full bg-[#dde2ea] p-1">
          {ORDER.map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={status === s}
              onClick={() => {
                setItems(null);
                clearSelection();
                setStatus(s);
              }}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                status === s ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              {STATUS_LABEL[s]}
              {stats ? <span className="text-xs tabular-nums opacity-70">{stats.byStatus[s]}</span> : null}
            </button>
          ))}
        </div>
        <label className="relative flex-1 sm:max-w-xs sm:ml-auto">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              clearSelection();
            }}
            placeholder="Cari judul"
            aria-label="Cari artikel"
            className={`${inputClass} rounded-full py-2 pl-9`}
          />
        </label>
      </div>

      {error ? <Notice tone="error">{error}</Notice> : null}

      {items === null ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-[#dde2ea]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-line p-10 text-center text-sm text-muted">
          {q
            ? `Tidak ada artikel "${q}" di ${STATUS_LABEL[status].toLowerCase()}.`
            : status === "pending"
              ? "Antrean kosong. Tekan Kumpulkan berita untuk meminta AI mencari berita baru."
              : `Belum ada artikel ${STATUS_LABEL[status].toLowerCase()}.`}
        </div>
      ) : (
        <>
        <div className="flex items-center gap-3 px-1 text-sm">
          <label className="flex cursor-pointer items-center gap-3 py-1 font-semibold">
            <Checkbox checked={allSelected} indeterminate={selected.size > 0 && !allSelected} onChange={toggleAll} label="Pilih semua" />
            {allSelected ? "Batalkan pilihan" : `Pilih semua (${items.length})`}
          </label>
          {total > items.length ? (
            <span className="ml-auto text-xs text-muted">Menampilkan {items.length} dari {total}</span>
          ) : null}
        </div>
        <ul className="flex flex-col gap-2">
          {items.map((a) => (
            <li
              key={a.id}
              className={`flex items-stretch gap-1 rounded-2xl bg-surface p-2 pr-3 transition hover:ring-1 hover:ring-line sm:gap-2 ${
                selected.has(a.id) ? "ring-2 ring-ink hover:ring-2 hover:ring-ink" : ""
              }`}
            >
              <label className="-my-2 -ml-2 flex cursor-pointer items-center py-2 pr-1 pl-3">
                <Checkbox checked={selected.has(a.id)} onChange={() => toggle(a.id)} label={`Pilih: ${a.title}`} />
              </label>
              <button onClick={() => onOpen(a)} className="flex min-w-0 flex-1 items-start gap-3 rounded-xl p-1 text-left">
                <div className="size-20 shrink-0 overflow-hidden rounded-xl sm:h-20 sm:w-32">
                  {a.imageUrl ? (
                    <SafeImage src={a.imageUrl} alt="" className="size-full object-cover" />
                  ) : (
                    <ImagePlaceholder className="size-full" />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <p className="font-semiwide line-clamp-2 text-[15px] leading-snug font-bold sm:text-base">{a.title}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    <CategoryTag slug={a.category} link={false} />
                    <span>{a.sourceName ?? "Manual"}</span>
                    <span>{fmtTime(a.status === "published" ? a.publishedAt : a.createdAt)}</span>
                    <ScoreBadge score={a.score} />
                    {a.status === "published" && a.publishedBy === "auto" ? <AutoBadge /> : null}
                    {!a.imageUrl ? <span className="text-bad">Tanpa gambar</span> : null}
                  </div>
                  {a.status === "rejected" && a.rejectReason ? (
                    <p className="text-xs text-bad">Alasan: {a.rejectReason}</p>
                  ) : null}
                </div>
              </button>
              {a.status === "pending" ? (
                <div className="hidden items-center sm:flex">
                  <Button variant="good" disabled={busyId !== null} onClick={() => quickPublish(a)}>
                    <Icon name="check" className="size-4" />
                    {busyId === a.id ? "Menerbitkan..." : "Terbitkan"}
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        </>
      )}

      {selected.size ? (
        <div className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex flex-wrap items-center gap-2 rounded-2xl bg-ink p-2.5 pl-3 text-sm text-white shadow-lg lg:right-6 lg:bottom-6 lg:left-[calc(248px+1.5rem)]">
          {confirmDelete ? (
            <>
              <span className="flex-1 font-semibold">Hapus {selected.size} artikel? Tidak bisa dibatalkan.</span>
              <button onClick={() => setConfirmDelete(false)} className="px-2 text-white/70 hover:text-white" disabled={!!bulkBusy}>
                Batal
              </button>
              <Button variant="danger" disabled={!!bulkBusy} onClick={() => runBulk("delete")} className="border-0 bg-bad text-white hover:border-0 hover:brightness-110">
                {bulkBusy === "delete" ? "Menghapus..." : "Ya, hapus"}
              </Button>
            </>
          ) : (
            <>
              <button
                onClick={clearSelection}
                className="-ml-1 grid size-8 place-items-center rounded-full text-lg leading-none text-white/70 hover:bg-white/10 hover:text-white"
                disabled={!!bulkBusy}
                aria-label="Batalkan pilihan"
              >
                ×
              </button>
              <span className="mr-auto font-semibold">{selected.size} dipilih</span>
              {status !== "published" ? (
                <Button variant="good" disabled={!!bulkBusy} onClick={() => runBulk("publish")}>
                  {bulkBusy === "publish" ? "Menerbitkan..." : "Terbitkan"}
                </Button>
              ) : null}
              {status === "pending" || status === "draft" ? (
                <Button disabled={!!bulkBusy} onClick={() => runBulk("reject")} className="border-white/30 bg-transparent text-white hover:border-white">
                  {bulkBusy === "reject" ? "Menolak..." : "Tolak"}
                </Button>
              ) : null}
              <Button
                disabled={!!bulkBusy}
                onClick={() => setConfirmDelete(true)}
                aria-label="Hapus"
                className="border-white/30 bg-transparent px-3 text-white hover:border-bad hover:text-[#ff9b9e] sm:px-4"
              >
                <Icon name="trash" className="size-4" />
                <span className="hidden sm:inline">Hapus</span>
              </Button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

type BulkAction = "publish" | "reject" | "delete";
const BULK_DONE: Record<BulkAction, string> = { publish: "diterbitkan", reject: "ditolak", delete: "dihapus" };
/** Enough for the whole review queue on one screen. */
const PAGE_LIMIT = 100;

function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={label}
      className="size-5 shrink-0 cursor-pointer accent-ink"
    />
  );
}

function Stat({
  label,
  value,
  small,
  highlight,
  tone,
}: {
  label: string;
  value: number | string;
  small?: boolean;
  highlight?: boolean;
  tone?: "bad";
}) {
  return (
    <div className={`rounded-2xl px-4 py-3 ${highlight ? "bg-ink text-white" : "bg-surface"}`}>
      <dt className={`text-xs ${highlight ? "text-white/70" : "text-muted"}`}>{label}</dt>
      <dd
        className={`font-wide mt-0.5 font-extrabold ${small ? "text-sm sm:text-base" : "text-2xl tabular-nums"} ${tone === "bad" ? "text-bad" : ""}`}
      >
        {value}
      </dd>
    </div>
  );
}
