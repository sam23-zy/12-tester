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

/** Darker versions of the category colors, readable as small text on white. */
const TEXT: Record<string, string> = {
  rilis: "text-[#c4282d]",
  update: "text-[#0b7a3b]",
  esports: "text-[#6236e0]",
  mobile: "text-[#a65300]",
  pc: "text-[#1857c4]",
  konsol: "text-[#bb1f58]",
  industri: "text-[#4a5465]",
  review: "text-[#08777a]",
};

export function categoryDotClass(slug: string) {
  return DOT[slug] ?? "bg-muted";
}

export function categoryTextClass(slug: string) {
  return TEXT[slug] ?? "text-muted";
}

export function CategoryDot({ slug, className = "size-2.5" }: { slug: string; className?: string }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 rounded-full ${categoryDotClass(slug)} ${className}`} />;
}

/** Category name in its color. Links to the category page unless `link` is false. */
export function CategoryTag({
  slug,
  link = true,
  className = "",
  onDark = false,
}: {
  slug: string;
  link?: boolean;
  className?: string;
  /** On a dark background: white text with a colored bar. */
  onDark?: boolean;
}) {
  const cls = onDark
    ? `inline-flex items-center gap-2 text-[13px] font-bold text-white ${className}`
    : `inline-flex items-center text-[13px] font-bold ${categoryTextClass(slug)} ${className}`;
  const content = onDark ? (
    <>
      <span aria-hidden="true" className={`h-3.5 w-1 rounded-full ${categoryDotClass(slug)}`} />
      {categoryLabel(slug)}
    </>
  ) : (
    categoryLabel(slug)
  );
  return link ? (
    <Link href={`/kategori/${slug}`} className={`${cls} hover:underline underline-offset-2`}>
      {content}
    </Link>
  ) : (
    <span className={cls}>{content}</span>
  );
}
