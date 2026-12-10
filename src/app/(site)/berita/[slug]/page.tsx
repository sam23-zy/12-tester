import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Markdown from "react-markdown";
import { AdView } from "@/components/Ads";
import { CompactList, SectionHeading } from "@/components/ArticleCard";
import { CategoryTag } from "@/components/Category";
import { SafeImage } from "@/components/SafeImage";
import { ShareLinks } from "@/components/ShareLinks";
import { type AdUnit, getPublicAds } from "@/lib/ads-settings";
import { siteConfig } from "@/lib/config";
import { formatDateTime, readingMinutes } from "@/lib/format";
import { getArticleBySlug, getRelatedArticles } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/berita/[slug]">): Promise<Metadata> {
  const article = await getArticleBySlug((await params).slug);
  if (!article) return { title: "Berita tidak ditemukan" };
  const description = article.seoDescription || article.excerpt;
  return {
    title: article.seoTitle || article.title,
    description,
    keywords: article.tags,
    alternates: { canonical: `/berita/${article.slug}` },
    openGraph: {
      type: "article",
      title: article.title,
      description,
      publishedTime: article.publishedAt?.toISOString(),
      tags: article.tags,
      images: article.imageUrl ? [{ url: article.imageUrl }] : undefined,
    },
    twitter: { card: "summary_large_image", title: article.title, description },
  };
}

export default function ArticlePage({ params }: PageProps<"/berita/[slug]">) {
  return (
    <Suspense fallback={<div className="h-[70vh] max-w-[46rem] animate-pulse rounded-lg bg-mist" />}>
      <ArticleBody params={params} />
    </Suspense>
  );
}

async function ArticleBody({ params }: Pick<PageProps<"/berita/[slug]">, "params">) {
  const article = await getArticleBySlug((await params).slug);
  if (!article) notFound();
  const [related, ads] = await Promise.all([getRelatedArticles(article.id, article.category), getPublicAds()]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt,
    image: article.imageUrl ? [article.imageUrl] : undefined,
    datePublished: article.publishedAt?.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    keywords: article.tags.join(", "),
    publisher: { "@type": "Organization", name: siteConfig.name },
    mainEntityOfPage: `${siteConfig.url}/berita/${article.slug}`,
  };

  const url = `${siteConfig.url}/berita/${article.slug}`;
  const sourceLabel = article.sourceUrl ? (article.sourceName ?? new URL(article.sourceUrl).hostname) : null;

  return (
    <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-16">
      <article className="min-w-0">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <header className="max-w-[46rem]">
          <CategoryTag slug={article.category} className="text-sm" />
          <h1 className="font-headline mt-3 text-[2rem] leading-[1.06] text-balance sm:text-[2.75rem] lg:text-[3.125rem]">
            {article.title}
          </h1>
          <p className="mt-4 font-serif text-[1.1875rem] leading-snug text-[#394155] sm:text-[1.375rem]">{article.excerpt}</p>
          <div className="mt-6 flex flex-col gap-3 border-y border-line py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
              <time dateTime={article.publishedAt?.toISOString()}>{formatDateTime(article.publishedAt)}</time>
              <span>{readingMinutes(article.content)} menit baca</span>
              {sourceLabel ? <span>Sumber: <span className="font-semibold text-ink">{sourceLabel}</span></span> : null}
            </div>
            <ShareLinks url={url} title={article.title} />
          </div>
        </header>

        {article.imageUrl ? (
          <figure className="-mx-4 mt-6 sm:mx-0">
            <SafeImage
              src={article.imageUrl}
              alt={article.title}
              loading="eager"
              className="aspect-video w-full object-cover sm:rounded-lg"
            />
            {article.imageCredit ? (
              <figcaption className="mt-2 px-4 text-[13px] text-muted sm:px-0">Gambar: {article.imageCredit}</figcaption>
            ) : null}
          </figure>
        ) : null}

        <div className="max-w-[42rem]">
          <ArticleText content={article.content} ad={ads.articleMiddle} />
          <AdView unit={ads.articleEnd} className="mt-10" />

          {article.sourceUrl ? (
            <aside className="mt-10 rounded-lg border-l-4 border-cobalt bg-mist px-5 py-4">
              <p className="text-sm font-bold">Sumber asli</p>
              <a
                href={article.sourceUrl}
                target="_blank"
                rel="noopener nofollow"
                className="mt-0.5 block break-words font-semibold text-cobalt underline underline-offset-4"
              >
                {sourceLabel}
              </a>
              <p className="mt-1 text-[13px] text-muted">Artikel ini ditulis ulang dengan bantuan AI dari laporan tersebut.</p>
            </aside>
          ) : null}

          {article.tags.length ? (
            <div className="mt-8">
              <p className="text-sm font-bold">Topik</p>
              <ul className="mt-2.5 flex flex-wrap gap-2" aria-label="Topik">
                {article.tags.map((t) => (
                  <li key={t}>
                    <Link
                      href={`/tag/${t}`}
                      className="block rounded-full bg-mist px-3 py-1 text-sm font-medium text-ink-soft transition-colors hover:bg-ink hover:text-white"
                    >
                      {t}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-6">
            <p className="text-sm font-bold">Bagikan berita ini</p>
            <ShareLinks url={url} title={article.title} />
          </div>
        </div>
      </article>

      {related.length ? (
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <SectionHeading>Berita terkait</SectionHeading>
          <CompactList items={related} />
        </aside>
      ) : null}
    </div>
  );
}

const markdownComponents = {
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) => (
    <a href={href} target="_blank" rel="noopener nofollow ugc">{children}</a>
  ),
  img: () => null,
};

/** Article body. Long articles get one ad between paragraphs, after the third block. */
function ArticleText({ content, ad }: { content: string; ad: AdUnit | null }) {
  const blocks = content.split(/\n{2,}/);
  if (!ad || blocks.length < 7) {
    return (
      <div className="prose-article mt-8">
        <Markdown components={markdownComponents}>{content}</Markdown>
      </div>
    );
  }
  // Don't split right before a heading's text: cut after a paragraph, not after a "## Title" line.
  let cut = 3;
  while (cut < blocks.length - 2 && /^#{1,6}\s/.test(blocks[cut - 1].trim())) cut++;
  return (
    <>
      <div className="prose-article mt-8">
        <Markdown components={markdownComponents}>{blocks.slice(0, cut).join("\n\n")}</Markdown>
      </div>
      <AdView unit={ad} className="my-8" />
      <div className="prose-article">
        <Markdown components={markdownComponents}>{blocks.slice(cut).join("\n\n")}</Markdown>
      </div>
    </>
  );
}
