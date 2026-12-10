import Link from "next/link";
import { CategoryTag, categoryDotClass } from "@/components/Category";
import { ImagePlaceholder, SafeImage } from "@/components/SafeImage";
import { CATEGORIES } from "@/lib/categories";
import { formatDate } from "@/lib/format";
import type { ArticleCard as Card } from "@/lib/queries";

const href = (a: Card) => `/berita/${a.slug}`;

function Thumb({ article, className, eager }: { article: Card; className: string; eager?: boolean }) {
  return (
    <Link href={href(article)} tabIndex={-1} aria-hidden="true" className={`block overflow-hidden bg-mist ${className}`}>
      {article.imageUrl ? (
        <SafeImage src={article.imageUrl} alt="" loading={eager ? "eager" : "lazy"} className="size-full object-cover" />
      ) : (
        <ImagePlaceholder className="size-full" />
      )}
    </Link>
  );
}

function Time({ date, className = "text-muted" }: { date: Date | null; className?: string }) {
  if (!date) return null;
  return (
    <time dateTime={date.toISOString()} className={`text-[13px] ${className}`}>
      {formatDate(date)}
    </time>
  );
}

/** The top story: a dark cover panel with the picture beside the headline. */
export function LeadStory({ article }: { article: Card }) {
  return (
    <article className="group -mx-4 grid overflow-hidden bg-ink text-white sm:mx-0 sm:rounded-lg lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <Thumb article={article} eager className="aspect-[16/10] lg:order-2 lg:aspect-auto lg:h-full lg:min-h-[27rem]" />
      <div className="flex flex-col gap-4 px-4 pt-5 pb-7 sm:p-8 lg:justify-end lg:p-10">
        <CategoryTag slug={article.category} onDark />
        <h2 className="font-headline text-[1.75rem] leading-[1.08] text-balance sm:text-[2.5rem] lg:text-[2.75rem]">
          <Link href={href(article)} className="decoration-2 underline-offset-[6px] group-hover:underline">
            {article.title}
          </Link>
        </h2>
        <p className="line-clamp-3 font-serif text-[1.0625rem] leading-relaxed text-white/75 sm:text-lg">{article.excerpt}</p>
        <Time date={article.publishedAt} className="text-white/55" />
      </div>
    </article>
  );
}

/** Second-tier stories under the lead: picture on top from `sm`, a compact row on phones. */
export function StoryTiles({ items }: { items: Card[] }) {
  if (items.length === 0) return null;
  return (
    <div className="grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-8 lg:grid-cols-4">
      {items.map((a) => (
        <article
          key={a.id}
          className="group flex flex-row-reverse gap-4 border-t border-line py-4 first:border-t-0 first:pt-0 sm:flex-col sm:gap-3 sm:border-0 sm:py-0"
        >
          <Thumb article={a} className="aspect-[4/3] w-[6.75rem] shrink-0 rounded sm:aspect-[16/9] sm:w-full sm:rounded-md" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <CategoryTag slug={a.category} />
            <h3 className="line-clamp-3 text-[1.0625rem] leading-snug font-bold tracking-[-0.01em] sm:line-clamp-4">
              <Link href={href(a)} className="underline-offset-2 group-hover:underline">
                {a.title}
              </Link>
            </h3>
            <Time date={a.publishedAt} />
          </div>
        </article>
      ))}
    </div>
  );
}

/** The news river: one story per row, newest first. */
export function StoryRiver({ items }: { items: Card[] }) {
  return (
    <div>
      {items.map((a) => (
        <article
          key={a.id}
          className="group grid grid-cols-[minmax(0,1fr)_6.75rem] gap-4 border-t border-line py-5 first:border-t-0 first:pt-0 sm:grid-cols-[13.5rem_minmax(0,1fr)] sm:gap-6 sm:py-6"
        >
          <Thumb article={a} className="order-2 aspect-[4/3] rounded sm:order-1 sm:aspect-[16/10] sm:rounded-md" />
          <div className="order-1 flex min-w-0 flex-col gap-1.5 sm:order-2 sm:gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <CategoryTag slug={a.category} />
              <Time date={a.publishedAt} />
            </div>
            <h3 className="text-[1.0625rem] leading-snug font-bold tracking-[-0.012em] sm:text-[1.375rem] sm:leading-[1.2]">
              <Link href={href(a)} className="underline-offset-2 group-hover:underline">
                {a.title}
              </Link>
            </h3>
            <p className="hidden font-serif text-[1.0625rem] leading-relaxed text-muted sm:line-clamp-2">{a.excerpt}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

/** Small list with thumbnails, for side columns. */
export function CompactList({ items }: { items: Card[] }) {
  return (
    <ul className="flex flex-col">
      {items.map((a) => (
        <li key={a.id} className="group grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3.5 border-t border-line py-4 first:border-t-0 first:pt-0">
          <Thumb article={a} className="aspect-[4/3] rounded" />
          <div className="flex min-w-0 flex-col gap-1">
            <CategoryTag slug={a.category} />
            <Link href={href(a)} className="line-clamp-3 text-[15px] leading-snug font-bold underline-offset-2 group-hover:underline">
              {a.title}
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function SectionHeading({ children, as: Tag = "h2" }: { children: React.ReactNode; as?: "h1" | "h2" }) {
  return (
    <Tag className="font-headline mb-5 border-b-2 border-ink pb-2.5 text-[1.375rem] leading-tight sm:text-2xl">{children}</Tag>
  );
}

/** Category index for side columns. */
export function CategoryIndex({ current }: { current?: string }) {
  return (
    <nav aria-label="Semua kategori">
      <SectionHeading>Kategori</SectionHeading>
      <ul className="grid grid-cols-2 gap-x-6 lg:flex lg:flex-col">
        {CATEGORIES.map((c) => (
          <li key={c.slug} className="border-t border-line max-lg:[&:nth-child(-n+2)]:border-t-0 lg:first:border-t-0">
            <Link
              href={`/kategori/${c.slug}`}
              aria-current={current === c.slug ? "page" : undefined}
              className="group flex items-start gap-3 py-3"
            >
              <span aria-hidden="true" className={`mt-1 h-4 w-1 shrink-0 rounded-full ${categoryDotClass(c.slug)}`} />
              <span className="flex flex-col">
                <span className={`font-bold underline-offset-2 group-hover:underline ${current === c.slug ? "text-cobalt" : ""}`}>
                  {c.label}
                </span>
                <span className="hidden text-sm text-muted lg:block">{c.description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Main column plus a side column that sits below on phones. */
export function WithSidebar({ children, side }: { children: React.ReactNode; side: React.ReactNode }) {
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-14">
      <div className="min-w-0">{children}</div>
      <aside className="lg:sticky lg:top-20 lg:self-start">{side}</aside>
    </div>
  );
}

export function EmptyState({ text = "Belum ada berita di sini." }: { text?: string }) {
  return (
    <div className="rounded-lg bg-mist px-6 py-12 text-center">
      <p className="text-muted">{text}</p>
      <Link href="/" className="mt-3 inline-block font-bold text-cobalt underline underline-offset-4">
        Lihat berita terbaru
      </Link>
    </div>
  );
}

export function RiverSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-6">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_6.75rem] gap-4 sm:grid-cols-[13.5rem_minmax(0,1fr)] sm:gap-6">
          <div className="order-2 aspect-[4/3] animate-pulse rounded bg-mist sm:order-1 sm:aspect-[16/10]" />
          <div className="order-1 flex flex-col gap-2.5 sm:order-2">
            <div className="h-3 w-24 animate-pulse rounded bg-mist" />
            <div className="h-5 w-full animate-pulse rounded bg-mist" />
            <div className="h-5 w-2/3 animate-pulse rounded bg-mist" />
          </div>
        </div>
      ))}
    </div>
  );
}
