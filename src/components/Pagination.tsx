import Link from "next/link";

export function Pagination({ page, totalPages, basePath }: { page: number; totalPages: number; basePath: string }) {
  if (totalPages <= 1) return null;
  const href = (p: number) => (p === 1 ? basePath : `${basePath}?page=${p}`);
  return (
    <nav className="mt-10 flex items-center justify-center gap-3 text-sm" aria-label="Halaman">
      {page > 1 ? (
        <Link href={href(page - 1)} className="rounded-lg border border-white/15 px-4 py-2 hover:bg-white/10">
          ← Sebelumnya
        </Link>
      ) : null}
      <span className="text-zinc-400">
        Halaman {page} dari {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={href(page + 1)} className="rounded-lg border border-white/15 px-4 py-2 hover:bg-white/10">
          Berikutnya →
        </Link>
      ) : null}
    </nav>
  );
}

export function pageFromSearch(raw: string | string[] | undefined) {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n > 0 ? n : 1;
}
