/* eslint-disable @next/next/no-img-element -- images come from many external hosts */
import Link from "next/link";
import { categoryLabel } from "@/lib/categories";
import { formatDate } from "@/lib/format";
import type { ArticleCard as Card } from "@/lib/queries";

export function ArticleCard({ article, large = false }: { article: Card; large?: boolean }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-zinc-900/60 transition hover:border-lime-400/50">
      <Link href={`/berita/${article.slug}`} className="block">
        <div className={`relative overflow-hidden bg-zinc-800 ${large ? "aspect-[16/8]" : "aspect-video"}`}>
          {article.imageUrl ? (
            <img
              src={article.imageUrl}
              alt=""
              loading={large ? "eager" : "lazy"}
              className="size-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="grid size-full place-items-center text-4xl text-zinc-700">🎮</div>
          )}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-2 text-xs">
          <Link
            href={`/kategori/${article.category}`}
            className="rounded bg-lime-400/15 px-2 py-0.5 font-semibold text-lime-300 hover:bg-lime-400/25"
          >
            {categoryLabel(article.category)}
          </Link>
          <time className="text-zinc-500">{formatDate(article.publishedAt)}</time>
        </div>
        <h2 className={`font-bold leading-snug ${large ? "text-2xl sm:text-3xl" : "text-lg"}`}>
          <Link href={`/berita/${article.slug}`} className="hover:text-lime-300">
            {article.title}
          </Link>
        </h2>
        <p className={`text-zinc-400 ${large ? "text-base" : "line-clamp-3 text-sm"}`}>
          {article.excerpt}
        </p>
      </div>
    </article>
  );
}

export function ArticleGrid({ items }: { items: Card[] }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((a) => (
        <ArticleCard key={a.id} article={a} />
      ))}
    </div>
  );
}

export function EmptyState({ text = "Belum ada berita di sini." }: { text?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-white/15 p-10 text-center text-zinc-400">
      {text}
    </div>
  );
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-72 animate-pulse rounded-xl bg-zinc-900" />
      ))}
    </div>
  );
}
