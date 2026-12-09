/* eslint-disable @next/next/no-img-element -- images come from many external hosts */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Markdown from "react-markdown";
import { ArticleGrid } from "@/components/ArticleCard";
import { categoryLabel } from "@/lib/categories";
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
    <Suspense fallback={<div className="mx-auto h-96 max-w-3xl animate-pulse rounded-xl bg-zinc-900" />}>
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
        <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
          <Link href={`/kategori/${article.category}`} className="rounded bg-lime-400/15 px-2 py-0.5 font-semibold text-lime-300">
            {categoryLabel(article.category)}
          </Link>
          <time dateTime={article.publishedAt?.toISOString()} className="text-zinc-400">
            {formatDateTime(article.publishedAt)}
          </time>
          <span className="text-zinc-500">· {readingMinutes(article.content)} menit baca</span>
        </div>
        <h1 className="text-3xl font-black leading-tight sm:text-4xl">{article.title}</h1>
        <p className="mt-4 text-lg text-zinc-400">{article.excerpt}</p>

        {article.imageUrl ? (
          <figure className="mt-6">
            <img src={article.imageUrl} alt={article.title} className="w-full rounded-xl border border-white/10" />
            {article.imageCredit ? (
              <figcaption className="mt-2 text-xs text-zinc-500">Gambar: {article.imageCredit}</figcaption>
            ) : null}
          </figure>
        ) : null}

        <div className="prose-article mt-8">
          <Markdown
            components={{
              a: ({ href, children }) => (
                <a href={href} target="_blank" rel="noopener nofollow ugc">{children}</a>
              ),
              img: () => null,
            }}
          >
            {article.content}
          </Markdown>
        </div>

        {article.sourceUrl ? (
          <p className="mt-8 rounded-lg border border-white/10 bg-zinc-900/60 p-4 text-sm text-zinc-400">
            Sumber:{" "}
            <a href={article.sourceUrl} target="_blank" rel="noopener nofollow" className="text-lime-300 underline">
              {article.sourceName ?? new URL(article.sourceUrl).hostname}
            </a>
          </p>
        ) : null}

        {article.tags.length ? (
          <ul className="mt-6 flex flex-wrap gap-2">
            {article.tags.map((t) => (
              <li key={t}>
                <Link href={`/tag/${t}`} className="rounded-full border border-white/15 px-3 py-1 text-sm text-zinc-300 hover:border-lime-400 hover:text-lime-300">
                  #{t}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </article>

      {related.length ? (
        <section className="mt-14">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-zinc-400">Berita Terkait</h2>
          <ArticleGrid items={related} />
        </section>
      ) : null}
    </>
  );
}
