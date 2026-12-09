import Link from "next/link";
import { CategoryDot } from "@/components/Category";
import { Wordmark } from "@/components/Wordmark";
import { CATEGORIES } from "@/lib/categories";

export function Header() {
  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" aria-label="Beranda">
          <Wordmark />
        </Link>
        <a href="/feed.xml" className="hidden text-sm text-white/70 hover:text-white sm:block">
          RSS
        </a>
      </div>
      <nav aria-label="Kategori" className="border-t border-white/10">
        <ul className="no-scrollbar mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 py-2 text-sm whitespace-nowrap sm:px-4">
          <li>
            <Link href="/" className="block rounded-full px-3 py-1.5 font-semibold text-white hover:bg-white/10">
              Semua
            </Link>
          </li>
          {CATEGORIES.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/kategori/${c.slug}`}
                className="flex items-center gap-2 rounded-full px-3 py-1.5 text-white/75 hover:bg-white/10 hover:text-white"
              >
                <CategoryDot slug={c.slug} className="size-2" />
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
