"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";

const ITEMS = [{ href: "/", label: "Terbaru" }, ...CATEGORIES.map((c) => ({ href: `/kategori/${c.slug}`, label: c.label }))];

/** Section tabs with the current one marked. */
export function CategoryNav() {
  return <CategoryTabs pathname={usePathname()} />;
}

/** Section tabs. Stays at the top of the screen while scrolling. Without `pathname`, none is marked. */
export function CategoryTabs({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Kategori" className="sticky top-0 z-30 border-y border-line bg-canvas/95 backdrop-blur supports-[backdrop-filter]:bg-canvas/85">
      <ul className="no-scrollbar mx-auto flex max-w-[1200px] gap-1 overflow-x-auto px-2 text-[15px] whitespace-nowrap sm:gap-2 sm:px-4">
        {ITEMS.map((item) => {
          const active = pathname !== null && (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href));
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative block px-2.5 py-3 font-semibold transition-colors ${
                  active ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {item.label}
                {active ? <span aria-hidden="true" className="absolute inset-x-2.5 bottom-0 h-[3px] rounded-t bg-cobalt" /> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
