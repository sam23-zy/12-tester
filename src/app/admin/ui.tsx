"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost" | "good";

const VARIANT: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-ink-soft",
  good: "bg-good text-white hover:brightness-110",
  secondary: "border border-line bg-surface text-ink hover:border-ink",
  danger: "border border-bad/30 bg-surface text-bad hover:border-bad",
  ghost: "text-muted hover:text-ink",
};

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT[variant]} ${className}`}
    />
  );
}

/** Accessible on/off switch. */
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
  size = "md",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  size?: "md" | "lg";
}) {
  const track = size === "lg" ? "h-8 w-14" : "h-6 w-11";
  const knob = size === "lg" ? "size-6 data-[on=true]:translate-x-6" : "size-4 data-[on=true]:translate-x-5";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex shrink-0 items-center rounded-full p-1 transition disabled:opacity-40 ${track} ${checked ? "bg-good" : "bg-[#c5ccd8]"}`}
    >
      <span data-on={checked} className={`block rounded-full bg-white shadow-sm transition-transform ${knob}`} />
    </button>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-surface p-4 sm:p-6 ${className}`}>{children}</section>;
}

export function Notice({ tone = "info", children, onClose }: { tone?: "info" | "error" | "good"; children: ReactNode; onClose?: () => void }) {
  const cls = {
    info: "bg-[#e3e9ff] text-[#1e3a8a]",
    good: "bg-[#ddf3e6] text-[#0b5e33]",
    error: "bg-[#fde4e4] text-[#8f1d21]",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm ${cls}`}>
      <div className="flex-1">{children}</div>
      {onClose ? (
        <button onClick={onClose} className="-my-1 px-1 text-lg leading-none opacity-60 hover:opacity-100" aria-label="Tutup pesan">
          ×
        </button>
      ) : null}
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] outline-none focus:border-ink focus-visible:outline-none";

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-semibold">{label}</span>
      {children}
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function ScoreBadge({ score }: { score: number | null }) {
  if (!score) return null;
  const tone = score >= 8 ? "bg-ink text-white" : score >= 6 ? "bg-[#dde2ea] text-ink" : "bg-[#eef0f4] text-muted";
  return (
    <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums ${tone}`} title="Skor AI">
      {score}/10
    </span>
  );
}

export function AutoBadge() {
  return (
    <span className="inline-flex items-center rounded-md bg-signal px-1.5 py-0.5 text-xs font-bold text-ink" title="Diterbitkan otomatis">
      Otomatis
    </span>
  );
}
