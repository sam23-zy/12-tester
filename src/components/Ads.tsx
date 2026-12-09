"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * One AdSense ad unit. Renders nothing unless both the client id and slot id are set; in test mode a
 * spot without them shows a placeholder instead. Reserves height so the page doesn't jump.
 */
export function AdSlot({
  client,
  slot,
  test = false,
  className = "",
}: {
  client: string;
  slot: string;
  test?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLModElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || el.dataset.adsbygoogleStatus) return; // already filled (e.g. React re-ran the effect)
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ad blockers or a missing script: leave the space empty.
    }
  }, []);

  if (!client || !slot) {
    if (!test) return null;
    return (
      <aside aria-label="Contoh tempat iklan" className={`flex flex-col items-center gap-1 ${className}`}>
        <span className="text-[11px] text-muted">Iklan</span>
        <div className="flex min-h-[250px] w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line bg-[repeating-linear-gradient(135deg,transparent_0_12px,rgb(0_0_0/0.025)_12px_24px)] px-4 text-center sm:min-h-[120px]">
          <p className="text-sm font-semibold text-ink-soft">Tempat iklan (mode uji)</p>
          <p className="text-xs text-muted">Iklan asli tampil di sini setelah AdSense aktif.</p>
        </div>
      </aside>
    );
  }
  return (
    <aside aria-label="Iklan" className={`flex flex-col items-center gap-1 ${className}`}>
      <span className="text-[11px] text-muted">Iklan</span>
      <ins
        ref={ref}
        className="adsbygoogle block min-h-[100px] w-full"
        style={{ display: "block" }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
        {...(test ? { "data-adtest": "on" } : {})}
      />
    </aside>
  );
}
