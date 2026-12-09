import Link from "next/link";
import { CategoryTag } from "@/components/Category";
import { ImagePlaceholder, SafeImage } from "@/components/SafeImage";
import { formatDate } from "@/lib/format";
import type { ArticleCard as Card } from "@/lib/queries";

function Thumb({ article, className, eager }: { article: Card; className: string; eager?: boolean }) {
  return (
    <Link href={`/berita/${article.slug}`} tabIndex={-1} aria-hidden="true" className={`block overflow-hidden bg-[#dde2ea] ${className}`}>
      {article.imageUrl ? (
        <SafeImage src={article.imageUrl} alt="" loading={eager ? "eager" : "lazy"} className="size-full object-cover" />
      ) : (
        <ImagePlaceholder className="size-full" />
      )}
    </Link>
  );
}

/** The top story on the home page. */
export function LeadStory({ article }: { article: Card }) {
  return (
    <article className="group flex flex-col gap-4">
      <Thumb article={article} eager className="aspect-[16/9] rounded-2xl" />
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <CategoryTag slug={article.category} />
          <time className="text-xs text-muted">{formatDate(article.publishedAt)}</time>
        </div>
        <h2 className="font-wide text-[1.6rem] leading-[1.1] font-extrabold text-balance sm:text-[2.5rem]">
          <Link href={`/berita/${article.slug}`} className="group-hover:underline decoration-2 underline-offset-4">
            {article.title}
          </Link>
        </h2>
        <p className="max-w-[62ch] text-base text-muted sm:text-lg">{article.excerpt}</p>
      </div>
    </article>
  );
}

/** Headline-only list for the side column. */
export function LatestList({ items, title = "Terbaru" }: { items: Card[]; title?: string }) {
  if (items.length === 0) return null;
  return (
    <section aria-label={title} className="rounded-2xl bg-surface p-5">
      <h2 className="font-wide text-lg font-extrabold">{title}</h2>
      <ul className="mt-2 divide-y divide-line">
        {items.map((a) => (
          <li key={a.id} className="flex flex-col gap-1.5 py-3.5 last:pb-0">
            <div className="flex items-center gap-3">
              <CategoryTag slug={a.category} />
              <time className="text-xs text-muted">{formatDate(a.publishedAt)}</time>
            </div>
            <Link href={`/berita/${a.slug}`} className="font-semiwide leading-snug font-bold hover:underline">
              {a.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Compact row on phones, vertical card from `sm` up. */
export function ArticleCard({ article }: { article: Card }) {
  return (
    <article className="group flex gap-4 sm:flex-col sm:gap-0 sm:overflow-hidden sm:rounded-2xl sm:bg-surface">
      <Thumb article={article} className="aspect-square w-28 shrink-0 rounded-xl sm:aspect-video sm:w-full sm:rounded-none" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:gap-2 sm:p-4">
        <CategoryTag slug={article.category} />
        <h3 className="font-semiwide line-clamp-3 leading-snug font-bold sm:text-lg">
          <Link href={`/berita/${article.slug}`} className="group-hover:underline">
            {article.title}
          </Link>
        </h3>
        <p className="hidden text-sm text-muted sm:line-clamp-2">{article.excerpt}</p>
        <time className="text-xs text-muted sm:mt-auto sm:pt-1">{formatDate(article.publishedAt)}</time>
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

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-wide mb-5 text-xl font-extrabold sm:text-2xl">{children}</h2>;
}

export function EmptyState({ text = "Belum ada berita di sini." }: { text?: string }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line p-10 text-center text-muted">
      <p>{text}</p>
      <Link href="/" className="mt-3 inline-block font-semibold text-ink underline underline-offset-4">
        Lihat semua berita
      </Link>
    </div>
  );
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#dde2ea] sm:h-72" />
      ))}
    </div>
  );
}
