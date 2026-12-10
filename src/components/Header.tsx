import Link from "next/link";
import { Suspense } from "react";
import { CategoryNav, CategoryTabs } from "@/components/CategoryNav";
import { Wordmark } from "@/components/Wordmark";

export function Header() {
  return (
    <>
      <header className="bg-canvas">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:h-[4.5rem] sm:px-6">
          <Link href="/" aria-label="Beranda" className="text-ink">
            <Wordmark />
          </Link>
          <nav aria-label="Situs" className="flex items-center gap-5 text-sm font-semibold text-muted">
            <Link href="/tentang" className="hidden hover:text-ink sm:block">
              Tentang
            </Link>
            <a href="/feed.xml" className="flex items-center gap-1.5 hover:text-ink">
              <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" fill="currentColor">
                <circle cx="5" cy="19" r="2.2" />
                <path d="M3 10.5v3a7.5 7.5 0 0 1 7.5 7.5h3A10.5 10.5 0 0 0 3 10.5zM3 3.5v3A14.5 14.5 0 0 1 17.5 21h3A17.5 17.5 0 0 0 3 3.5z" />
              </svg>
              RSS
            </a>
          </nav>
        </div>
      </header>
      <Suspense fallback={<CategoryTabs pathname={null} />}>
        <CategoryNav />
      </Suspense>
    </>
  );
}
