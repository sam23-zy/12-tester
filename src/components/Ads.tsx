"use client";

import { useEffect, useRef, useState } from "react";
import { type AdCode, adFrameHtml } from "@/lib/ad-code";
import type { AdUnit } from "@/lib/ads-settings";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** One ad spot on the public site. Renders nothing when the spot has no ad. */
export function AdView({ unit, className = "" }: { unit: AdUnit | null; className?: string }) {
  if (!unit) return null;
  if (unit.type === "placeholder") {
    return (
      <aside aria-label="Contoh tempat iklan" className={`flex flex-col items-center gap-1 ${className}`}>
        <span className="text-[11px] text-muted">Iklan</span>
        <div className="flex min-h-[250px] w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line bg-[repeating-linear-gradient(135deg,transparent_0_12px,rgb(0_0_0/0.025)_12px_24px)] px-4 text-center sm:min-h-[120px]">
          <p className="text-sm font-semibold text-ink-soft">Tempat iklan (mode uji)</p>
          <p className="text-xs text-muted">Iklan asli tampil di sini setelah kode iklan dipasang.</p>
        </div>
      </aside>
    );
  }
  return (
    <aside aria-label="Iklan" className={`flex flex-col items-center gap-1 ${className}`}>
      <span className="text-[11px] text-muted">Iklan</span>
      {unit.type === "adsense" ? (
        <AdSenseUnit client={unit.client} slot={unit.slot} test={unit.test} />
      ) : unit.ad.kind === "banner" ? (
        <BannerFrame ad={unit.ad} />
      ) : (
        <NativeFrame ad={unit.ad} />
      )}
    </aside>
  );
}

/** Fixed-size banner in its own frame, scaled down when the screen is narrower than the banner. */
function BannerFrame({ ad }: { ad: Extract<AdCode, { kind: "banner" }> }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = box.current?.parentElement;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / ad.width));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ad.width]);

  return (
    <div ref={box} style={{ width: ad.width * scale, height: ad.height * scale }} className="overflow-hidden">
      <iframe
        title="Iklan"
        srcDoc={adFrameHtml(ad)}
        width={ad.width}
        height={ad.height}
        loading="lazy"
        scrolling="no"
        style={{ transform: `scale(${scale})`, transformOrigin: "0 0", border: 0, display: "block" }}
      />
    </div>
  );
}

/** Native banner: fills the width; the frame grows to the height of what the ad network puts in it. */
function NativeFrame({ ad }: { ad: Extract<AdCode, { kind: "native" }> }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const iframe = frame.current;
    if (!iframe) return;
    let ro: ResizeObserver | null = null;
    const watch = () => {
      const body = iframe.contentDocument?.body;
      if (!body) return;
      const measure = () => setHeight(body.scrollHeight);
      measure();
      ro?.disconnect();
      ro = new ResizeObserver(measure);
      ro.observe(body);
    };
    iframe.addEventListener("load", watch);
    watch();
    return () => {
      iframe.removeEventListener("load", watch);
      ro?.disconnect();
    };
  }, []);

  return (
    <iframe
      ref={frame}
      title="Iklan"
      srcDoc={adFrameHtml(ad)}
      scrolling="no"
      className="block w-full border-0"
      style={{ height }}
    />
  );
}

/** One AdSense ad unit. Reserves height to avoid the page jumping when the ad loads. */
function AdSenseUnit({ client, slot, test }: { client: string; slot: string; test: boolean }) {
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

  return (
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
  );
}
