import Link from "next/link";
import { Suspense } from "react";
import { ArticleCard, ArticleGrid, EmptyState, GridSkeleton } from "@/components/ArticleCard";
import { Pagination, pageFromSearch } from "@/components/Pagination";
import { getLatestArticles, getPopularTags } from "@/lib/queries";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex flex-col gap-10">
      <Suspense fallback={<GridSkeleton />}>
        <Latest searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <PopularTags />
      </Suspense>
    </div>
  );
}

async function Latest({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const page = pageFromSearch((await searchParams).page);
  const { items, totalPages } = await getLatestArticles({ page });
  if (items.length === 0) return <EmptyState text="Belum ada berita yang diterbitkan." />;

  const [first, ...rest] = page === 1 ? items : [null, ...items];
  return (
    <section className="flex flex-col gap-8">
      {first ? <ArticleCard article={first} large /> : null}
      <div>
        <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-zinc-400">Berita Terbaru</h2>
        <ArticleGrid items={rest.filter((a) => a !== null)} />
      </div>
      <Pagination page={page} totalPages={totalPages} basePath="/" />
    </section>
  );
}

async function PopularTags() {
  const tags = await getPopularTags();
  if (tags.length === 0) return null;
  return (
    <section>
      <h2 className="mb-3 text-sm font-bold uppercase tracking-widest text-zinc-400">Topik Populer</h2>
      <ul className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <li key={t.tag}>
            <Link href={`/tag/${t.tag}`} className="rounded-full border border-white/15 px-3 py-1 text-sm text-zinc-300 hover:border-lime-400 hover:text-lime-300">
              #{t.tag}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
