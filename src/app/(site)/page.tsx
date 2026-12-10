import Link from "next/link";
import { Suspense } from "react";
import {
  CategoryIndex,
  EmptyState,
  LeadStory,
  RiverSkeleton,
  SectionHeading,
  StoryRiver,
  StoryTiles,
  WithSidebar,
} from "@/components/ArticleCard";
import { AdView } from "@/components/Ads";
import { Pagination, pageFromSearch } from "@/components/Pagination";
import { getPublicAds } from "@/lib/ads-settings";
import { getLatestArticles, getPopularTags } from "@/lib/queries";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <Suspense fallback={<div className="h-6" />}>
        <TrendingTopics />
      </Suspense>
      <Suspense fallback={<HomeSkeleton />}>
        <Latest searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-10">
      <div className="-mx-4 h-[26rem] animate-pulse bg-mist sm:mx-0 sm:rounded-lg" />
      <RiverSkeleton count={3} />
    </div>
  );
}

/** Most-used topics of the last weeks, as a scrollable row under the menu. */
async function TrendingTopics() {
  const tags = await getPopularTags(12);
  if (tags.length === 0) return null;
  return (
    <div className="-mx-4 flex items-center gap-3 overflow-hidden px-4 sm:mx-0 sm:px-0">
      <span className="shrink-0 text-sm font-bold">Lagi ramai</span>
      <ul className="no-scrollbar flex gap-2 overflow-x-auto">
        {tags.map((t) => (
          <li key={t.tag} className="shrink-0">
            <Link
              href={`/tag/${t.tag}`}
              className="block rounded-full bg-mist px-3 py-1 text-sm font-medium text-ink-soft transition-colors hover:bg-ink hover:text-white"
            >
              {t.tag}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

async function Latest({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const page = pageFromSearch((await searchParams).page);
  const [{ items, totalPages }, ads] = await Promise.all([getLatestArticles({ page }), getPublicAds()]);
  if (items.length === 0) {
    return page === 1 ? (
      <EmptyState text="Belum ada berita yang diterbitkan. Kembali lagi sebentar lagi." />
    ) : (
      <EmptyState text="Halaman ini kosong." />
    );
  }

  if (page > 1) {
    return (
      <WithSidebar side={<CategoryIndex />}>
        <SectionHeading as="h1">Berita sebelumnya</SectionHeading>
        <StoryRiver items={items} />
        <Pagination page={page} totalPages={totalPages} basePath="/" />
      </WithSidebar>
    );
  }

  const [lead, ...others] = items;
  const tiles = others.slice(0, 4);
  const rest = others.slice(4);
  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <h1 className="sr-only">Berita game terbaru</h1>
      <div className="flex flex-col gap-6 sm:gap-8">
        <LeadStory article={lead} />
        <StoryTiles items={tiles} />
      </div>
      <AdView unit={ads.home} />
      {rest.length ? (
        <WithSidebar side={<CategoryIndex />}>
          <SectionHeading>Berita lainnya</SectionHeading>
          <StoryRiver items={rest} />
          <Pagination page={page} totalPages={totalPages} basePath="/" />
        </WithSidebar>
      ) : null}
    </div>
  );
}
