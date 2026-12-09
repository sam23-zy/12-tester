import Link from "next/link";
import { Suspense } from "react";
import {
  ArticleGrid,
  EmptyState,
  GridSkeleton,
  LatestList,
  LeadStory,
  SectionTitle,
} from "@/components/ArticleCard";
import { AdSlot } from "@/components/Ads";
import { Pagination, pageFromSearch } from "@/components/Pagination";
import { adsConfig } from "@/lib/ads";
import { getLatestArticles, getPopularTags } from "@/lib/queries";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex flex-col gap-12">
      <Suspense fallback={<HomeSkeleton />}>
        <Latest searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <PopularTags />
      </Suspense>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="aspect-[16/9] animate-pulse rounded-2xl bg-[#dde2ea] lg:col-span-8" />
        <div className="h-80 animate-pulse rounded-2xl bg-[#dde2ea] lg:col-span-4" />
      </div>
      <GridSkeleton />
    </div>
  );
}

async function Latest({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const page = pageFromSearch((await searchParams).page);
  const { items, totalPages } = await getLatestArticles({ page });
  if (items.length === 0) {
    return page === 1 ? (
      <div className="rounded-2xl border-2 border-dashed border-line p-12 text-center text-muted">
        Belum ada berita yang diterbitkan. Kembali lagi sebentar lagi.
      </div>
    ) : (
      <EmptyState text="Halaman ini kosong." />
    );
  }

  if (page > 1) {
    return (
      <section>
        <SectionTitle>Berita sebelumnya</SectionTitle>
        <ArticleGrid items={items} />
        <Pagination page={page} totalPages={totalPages} basePath="/" />
      </section>
    );
  }

  const [lead, ...others] = items;
  const side = others.slice(0, 4);
  const rest = others.slice(4);
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-8">
          <LeadStory article={lead} />
        </div>
        <div className="lg:col-span-4">
          <LatestList items={side} />
        </div>
      </div>
      <AdSlot client={adsConfig.client} slot={adsConfig.slots.home} test={adsConfig.test} />
      {rest.length ? (
        <section>
          <SectionTitle>Berita lainnya</SectionTitle>
          <ArticleGrid items={rest} />
        </section>
      ) : null}
      <Pagination page={page} totalPages={totalPages} basePath="/" />
    </>
  );
}

async function PopularTags() {
  const tags = await getPopularTags();
  if (tags.length === 0) return null;
  return (
    <section>
      <SectionTitle>Topik populer</SectionTitle>
      <ul className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <li key={t.tag}>
            <Link
              href={`/tag/${t.tag}`}
              className="block rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-medium hover:border-ink"
            >
              #{t.tag}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
