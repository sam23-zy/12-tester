"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * One AdSense ad unit. Renders nothing unless both the client id and slot id are set.
 * Reserves height to avoid the page jumping when the ad loads.
 */
export function AdSlot({ client, slot, className = "" }: { client: string; slot: string; className?: string }) {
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

  if (!client || !slot) return null;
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
      />
    </aside>
  );
}
