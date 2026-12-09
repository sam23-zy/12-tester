"use client";

import { useCallback, useEffect, useState } from "react";
import { type Api, type Run, errorText, fmtTime } from "./api";
import { Icon } from "./icons";
import { Button, Notice } from "./ui";

const STATUS: Record<Run["status"], { label: string; dot: string }> = {
  running: { label: "Berjalan", dot: "bg-signal animate-pulse" },
  success: { label: "Berhasil", dot: "bg-good" },
  error: { label: "Gagal", dot: "bg-bad" },
};

export function RunsView({ api, version }: { api: Api; version: number }) {
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    api<Run[]>("/runs?limit=15")
      .then((r) => !cancelled && (setRuns(r), setError("")))
      .catch((err) => !cancelled && setError(errorText(err, "Gagal memuat")));
    return () => {
      cancelled = true;
    };
  }, [api, version, tick]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Setiap kali AI mengumpulkan berita, hasilnya dicatat di sini.</p>
        <Button onClick={reload} className="shrink-0">
          <Icon name="refresh" className="size-4" />
          <span className="hidden sm:inline">Muat ulang</span>
        </Button>
      </div>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {runs?.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-line p-10 text-center text-sm text-muted">
          Belum ada proses. Tekan Kumpulkan berita untuk memulai.
        </div>
      ) : null}
      <ul className="flex flex-col gap-2">
        {runs?.map((r) => (
          <li key={r.id}>
            <details className="group rounded-2xl bg-surface">
              <summary className="flex cursor-pointer list-none flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex items-center gap-2.5">
                  <span className={`size-2.5 rounded-full ${STATUS[r.status].dot}`} aria-hidden="true" />
                  <span className="font-semibold">{STATUS[r.status].label}</span>
                  <span className="text-sm text-muted">{fmtTime(r.startedAt)}</span>
                  <span className="rounded-md bg-[#eef0f4] px-1.5 py-0.5 text-xs text-muted">
                    {r.trigger === "cron" ? "Terjadwal" : "Manual"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm sm:ml-auto">
                  <span><b className="tabular-nums">{r.newItems}</b> <span className="text-muted">berita baru</span></span>
                  <span><b className="tabular-nums">{r.generatedArticles}</b> <span className="text-muted">artikel</span></span>
                  <span><b className="tabular-nums">{r.autoPublished}</b> <span className="text-muted">terbit otomatis</span></span>
                </div>
                <Icon name="back" className="hidden size-4 -rotate-90 text-muted transition group-open:rotate-90 sm:block" />
              </summary>
              <div className="border-t border-line px-4 pt-3 pb-4">
                {r.error ? <p className="mb-2 text-sm text-bad">{r.error}</p> : null}
                <pre className="max-h-96 overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap text-muted">
                  {r.log.join("\n") || "Log kosong."}
                </pre>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
