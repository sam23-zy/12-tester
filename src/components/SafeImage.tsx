"use client";

/* eslint-disable @next/next/no-img-element -- images come from many external hosts */
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/Logo";

/**
 * <img> for external images. Sends no referrer (many news sites block hotlinking by Referer)
 * and shows a placeholder when the image can't be loaded.
 */
export function SafeImage({
  src,
  alt,
  className,
  loading,
}: {
  src: string;
  alt: string;
  className?: string;
  loading?: "eager" | "lazy";
}) {
  const [broken, setBroken] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    // The image may have failed before React attached onError (server-rendered HTML).
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setBroken(true);
  }, [src]);

  if (broken) {
    return (
      <ImagePlaceholder className={className} label={alt} />
    );
  }
  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className={className}
    />
  );
}

export function ImagePlaceholder({ className = "", label }: { className?: string; label?: string }) {
  return (
    <div className={`grid place-items-center bg-mist ${className}`} role={label ? "img" : undefined} aria-label={label || undefined}>
      <LogoMark className="size-9 text-[#cdd3de]" mono cutout="#f2f4f8" />
    </div>
  );
}
