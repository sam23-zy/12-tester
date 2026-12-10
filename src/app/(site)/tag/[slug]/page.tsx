import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryIndex, EmptyState, RiverSkeleton, StoryRiver, WithSidebar } from "@/components/ArticleCard";
import { Pagination, pageFromSearch } from "@/components/Pagination";
import { getLatestArticles } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/tag/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Berita ${decodeURIComponent(slug)}`, alternates: { canonical: `/tag/${slug}` } };
}

export default function TagPage({ params, searchParams }: PageProps<"/tag/[slug]">) {
  return (
    <Suspense fallback={<RiverSkeleton />}>
      <TagList params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function TagList({ params, searchParams }: PageProps<"/tag/[slug]">) {
  const tag = decodeURIComponent((await params).slug);
  const page = pageFromSearch((await searchParams).page);
  const { items, totalPages, total } = await getLatestArticles({ tag, page });
  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <header className="border-b-2 border-ink pb-6">
        <p className="text-sm font-bold text-muted">Topik</p>
        <h1 className="font-headline mt-1 text-[2.25rem] leading-none break-words sm:text-[3.25rem]">{tag}</h1>
        <p className="mt-3 text-muted sm:text-lg">{total} berita dengan topik ini</p>
      </header>
      <WithSidebar side={<CategoryIndex />}>
        {items.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <StoryRiver items={items} />
            <Pagination page={page} totalPages={totalPages} basePath={`/tag/${encodeURIComponent(tag)}`} />
          </>
        )}
      </WithSidebar>
    </div>
  );
}
