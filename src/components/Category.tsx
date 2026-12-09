import Link from "next/link";
import { categoryLabel } from "@/lib/categories";

const DOT: Record<string, string> = {
  rilis: "bg-cat-rilis",
  update: "bg-cat-update",
  esports: "bg-cat-esports",
  mobile: "bg-cat-mobile",
  pc: "bg-cat-pc",
  konsol: "bg-cat-konsol",
  industri: "bg-cat-industri",
  review: "bg-cat-review",
};

export function categoryDotClass(slug: string) {
  return DOT[slug] ?? "bg-muted";
}

export function CategoryDot({ slug, className = "size-2.5" }: { slug: string; className?: string }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 rounded-full ${categoryDotClass(slug)} ${className}`} />;
}

/** Category name with its colored dot. Links to the category page unless `link` is false. */
export function CategoryTag({ slug, link = true, className = "" }: { slug: string; link?: boolean; className?: string }) {
  const content = (
    <>
      <CategoryDot slug={slug} />
      {categoryLabel(slug)}
    </>
  );
  const cls = `inline-flex items-center gap-1.5 text-xs font-semibold text-ink ${className}`;
  return link ? (
    <Link href={`/kategori/${slug}`} className={`${cls} hover:underline`}>
      {content}
    </Link>
  ) : (
    <span className={cls}>{content}</span>
  );
}
