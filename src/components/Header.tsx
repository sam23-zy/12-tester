import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import { siteConfig } from "@/lib/config";

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-zinc-950/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-black tracking-tight">
          <span className="grid size-8 place-items-center rounded-md bg-lime-400 text-sm text-zinc-950">
            ▶
          </span>
          {siteConfig.name}
        </Link>
      </div>
      <nav className="mx-auto max-w-6xl overflow-x-auto px-4 pb-2">
        <ul className="flex gap-1 whitespace-nowrap text-sm">
          {CATEGORIES.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/kategori/${c.slug}`}
                className="block rounded-full px-3 py-1.5 text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
