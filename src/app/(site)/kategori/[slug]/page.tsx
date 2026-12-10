import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryIndex, EmptyState, RiverSkeleton, StoryRiver, WithSidebar } from "@/components/ArticleCard";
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
    <div className="flex flex-col gap-8 sm:gap-10">
      <header className="border-b-2 border-ink pb-6">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className={`h-8 w-1.5 rounded-full sm:h-11 sm:w-2 ${categoryDotClass(category.slug)}`} />
          <h1 className="font-headline text-[2.25rem] leading-none sm:text-[3.25rem]">{category.label}</h1>
        </div>
        <p className="mt-3 text-muted sm:text-lg">{category.description}</p>
      </header>
      <WithSidebar side={<CategoryIndex current={category.slug} />}>
        <Suspense fallback={<RiverSkeleton />}>
          <CategoryList slug={category.slug} searchParams={searchParams} />
        </Suspense>
      </WithSidebar>
    </div>
  );
}

async function CategoryList({ slug, searchParams }: { slug: string } & Pick<PageProps<"/kategori/[slug]">, "searchParams">) {
  const page = pageFromSearch((await searchParams).page);
  const { items, totalPages } = await getLatestArticles({ category: slug, page });
  if (items.length === 0) return <EmptyState />;
  return (
    <>
      <StoryRiver items={items} />
      <Pagination page={page} totalPages={totalPages} basePath={`/kategori/${slug}`} />
    </>
  );
}
