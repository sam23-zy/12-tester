import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleGrid, EmptyState, GridSkeleton } from "@/components/ArticleCard";
import { categoryDotClass } from "@/components/Category";
import { Pagination, pageFromSearch } from "@/components/Pagination";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { getLatestArticles } from "@/lib/queries";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/kategori/[slug]">): Promise<Metadata> {
  const category = getCategory((await params).slug);
  if (!category) return {};
  return {
    title: `Berita ${category.label}`,
    description: category.description,
    alternates: { canonical: `/kategori/${category.slug}` },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/kategori/[slug]">) {
  const category = getCategory((await params).slug);
  if (!category) notFound();
  return (
    <div>
      <header className="flex items-start gap-4">
        <span aria-hidden="true" className={`mt-1.5 size-5 shrink-0 rounded-full sm:mt-2 sm:size-7 ${categoryDotClass(category.slug)}`} />
        <div>
          <h1 className="font-wide text-3xl font-extrabold sm:text-5xl">{category.label}</h1>
          <p className="mt-1 text-muted sm:text-lg">{category.description}</p>
        </div>
      </header>
      <div className="mt-8 sm:mt-10">
        <Suspense fallback={<GridSkeleton />}>
          <CategoryList slug={category.slug} searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function CategoryList({ slug, searchParams }: { slug: string } & Pick<PageProps<"/kategori/[slug]">, "searchParams">) {
  const page = pageFromSearch((await searchParams).page);
  const { items, totalPages } = await getLatestArticles({ category: slug, page });
  if (items.length === 0) return <EmptyState />;
  return (
    <>
      <ArticleGrid items={items} />
      <Pagination page={page} totalPages={totalPages} basePath={`/kategori/${slug}`} />
    </>
  );
}
