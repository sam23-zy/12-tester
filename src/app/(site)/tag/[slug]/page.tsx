import type { Metadata } from "next";
import { Suspense } from "react";
import { ArticleGrid, EmptyState, GridSkeleton } from "@/components/ArticleCard";
import { Pagination, pageFromSearch } from "@/components/Pagination";
import { getLatestArticles } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/tag/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: `#${decodeURIComponent(slug)}`, alternates: { canonical: `/tag/${slug}` } };
}

export default function TagPage({ params, searchParams }: PageProps<"/tag/[slug]">) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <TagList params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function TagList({ params, searchParams }: PageProps<"/tag/[slug]">) {
  const tag = decodeURIComponent((await params).slug);
  const page = pageFromSearch((await searchParams).page);
  const { items, totalPages, total } = await getLatestArticles({ tag, page });
  return (
    <div>
      <h1 className="font-wide text-3xl font-extrabold break-words sm:text-5xl">#{tag}</h1>
      <p className="mt-1 text-muted">{total} berita dengan topik ini</p>
      <div className="mt-8 sm:mt-10">
        {items.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <ArticleGrid items={items} />
            <Pagination page={page} totalPages={totalPages} basePath={`/tag/${encodeURIComponent(tag)}`} />
          </>
        )}
      </div>
    </div>
  );
}
