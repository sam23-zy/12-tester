"use client";

import { useCallback } from "react";

export type Status = "pending" | "published" | "rejected" | "draft";

export type Article = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  imageUrl: string | null;
  imageCredit: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  score: number | null;
  status: Status;
  publishedBy: "admin" | "auto" | null;
  rejectReason: string | null;
  createdAt: string;
  publishedAt: string | null;
};

export type AdsSettings = {
  test: boolean;
  home: string;
  articleMiddle: string;
  articleEnd: string;
  socialBar: string;
  adsTxt: string;
};

export type Run = {
  id: number;
  trigger: string;
  status: "running" | "success" | "error";
  fetchedItems: number;
  newItems: number;
  generatedArticles: number;
  autoPublished: number;
  log: string[];
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
};

export type Source = {
  id: number;
  name: string;
  type: "rss" | "steam";
  url: string;
  enabled: boolean;
  lastFetchedAt: string | null;
  lastError: string | null;
};

export type Stats = {
  byStatus: Record<Status, number>;
  publishedToday: number;
  autoPublishedToday: number;
  lastRun: Run | null;
};

export type AutoPublishSettings = {
  enabled: boolean;
  minScore: number;
  requireImage: boolean;
  checkImageLoads: boolean;
  categories: string[];
  minWords: number;
  maxPerDay: number;
};

export type ApplyResult = {
  dryRun: boolean;
  checked: number;
  published: { id: number; title: string }[];
  waiting: { id: number; title: string; reasons: string[] }[];
};

export const STATUS_LABEL: Record<Status, string> = {
  pending: "Menunggu",
  published: "Terbit",
  draft: "Draft",
  rejected: "Ditolak",
};

export class ApiFail extends Error {}

export type Api = <T>(path: string, init?: RequestInit) => Promise<T>;

export function useApi(apiKey: string | null): Api {
  return useCallback(
    async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
      const headers = new Headers(init.headers);
      headers.set("Authorization", `Bearer ${apiKey}`);
      if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
      const res = await fetch(`/api/admin${path}`, { ...init, headers });
      const json = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
      if (!json.ok) throw new ApiFail(json.error || "Gagal");
      return json.data as T;
    },
    [apiKey],
  );
}

export const errorText = (err: unknown, fallback = "Gagal") => (err instanceof Error ? err.message : fallback);

export const fmtTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : "";

export const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;
