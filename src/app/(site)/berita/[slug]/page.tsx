import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Markdown from "react-markdown";
import { AdSlot } from "@/components/Ads";
import { ArticleGrid, SectionTitle } from "@/components/ArticleCard";
import { CategoryTag } from "@/components/Category";
import { SafeImage } from "@/components/SafeImage";
import { adsConfig } from "@/lib/ads";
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
    <Suspense fallback={<div className="mx-auto h-[70vh] max-w-3xl animate-pulse rounded-2xl bg-[#dde2ea]" />}>
      <ArticleBody params={params} />
    </Suspense>
  );
}

async function ArticleBody({ params }: Pick<PageProps<"/berita/[slug]">, "params">) {
  const article = await getArticleBySlug((await params).slug);
  if (!article) notFound();
  const related = await getRelatedArticles(article.id, article.category);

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

  return (
    <>
      <article className="mx-auto max-w-3xl">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <CategoryTag slug={article.category} className="text-sm" />
        <h1 className="font-wide mt-3 text-[1.9rem] leading-[1.08] font-extrabold text-balance sm:text-5xl">
          {article.title}
        </h1>
        <p className="mt-4 text-lg text-muted sm:text-xl">{article.excerpt}</p>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1 border-y border-line py-3 text-sm text-muted">
          <time dateTime={article.publishedAt?.toISOString()}>{formatDateTime(article.publishedAt)}</time>
          <span>{readingMinutes(article.content)} menit baca</span>
          {article.sourceName ? <span>Sumber: {article.sourceName}</span> : null}
        </div>

        {article.imageUrl ? (
          <figure className="mt-6 -mx-4 sm:mx-0">
            <SafeImage
              src={article.imageUrl}
              alt={article.title}
              loading="eager"
              className="aspect-video w-full object-cover sm:rounded-2xl"
            />
            {article.imageCredit ? (
              <figcaption className="mt-2 px-4 text-xs text-muted sm:px-0">Gambar: {article.imageCredit}</figcaption>
            ) : null}
          </figure>
        ) : null}

        <ArticleText content={article.content} />
        <AdSlot client={adsConfig.client} slot={adsConfig.slots.article} test={adsConfig.test} className="mt-10" />

        {article.sourceUrl ? (
          <aside className="mt-10 rounded-2xl bg-surface p-5 text-sm">
            <p className="font-semibold">Baca sumber aslinya</p>
            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener nofollow"
              className="mt-1 block break-words text-link underline underline-offset-4"
            >
              {article.sourceName ?? new URL(article.sourceUrl).hostname}
            </a>
          </aside>
        ) : null}

        {article.tags.length ? (
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tag">
            {article.tags.map((t) => (
              <li key={t}>
                <Link
                  href={`/tag/${t}`}
                  className="block rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-medium hover:border-ink"
                >
                  #{t}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </article>

      {related.length ? (
        <section className="mt-16 border-t border-line pt-10">
          <SectionTitle>Berita terkait</SectionTitle>
          <ArticleGrid items={related} />
        </section>
      ) : null}
    </>
  );
}

const markdownComponents = {
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) => (
    <a href={href} target="_blank" rel="noopener nofollow ugc">{children}</a>
  ),
  img: () => null,
};

/** Article body. Long articles get one ad between paragraphs, after the third block (also in test mode). */
function ArticleText({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/);
  const slot = adsConfig.slots.article;
  const showAd = (adsConfig.client && slot) || adsConfig.test;
  if (!showAd || blocks.length < 7) {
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
      <AdSlot client={adsConfig.client} slot={slot} test={adsConfig.test} className="my-8" />
      <div className="prose-article">
        <Markdown components={markdownComponents}>{blocks.slice(cut).join("\n\n")}</Markdown>
      </div>
    </>
  );
}
