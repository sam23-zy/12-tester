import Link from "next/link";

export function Pagination({ page, totalPages, basePath }: { page: number; totalPages: number; basePath: string }) {
  if (totalPages <= 1) return null;
  const href = (p: number) => (p === 1 ? basePath : `${basePath}?page=${p}`);
  const btn = "rounded-full border border-line px-5 py-2.5 font-bold transition-colors hover:border-ink";
  return (
    <nav className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6 text-sm" aria-label="Halaman">
      {page > 1 ? <Link href={href(page - 1)} className={btn}>Sebelumnya</Link> : <span />}
      <span className="text-muted">
        Halaman {page} dari {totalPages}
      </span>
      {page < totalPages ? <Link href={href(page + 1)} className={btn}>Berikutnya</Link> : <span />}
    </nav>
  );
}

export function pageFromSearch(raw: string | string[] | undefined) {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n > 0 ? n : 1;
}
