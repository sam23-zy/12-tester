import Link from "next/link";
import { Wordmark } from "@/components/Wordmark";
import { CATEGORIES } from "@/lib/categories";

export function Footer() {
  return (
    <footer className="mt-auto bg-ink text-white/70">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-12 text-[15px] sm:px-6 md:grid-cols-[1.5fr_1fr_0.8fr] md:py-16">
        <div className="flex flex-col gap-4">
          <Link href="/" aria-label="Beranda" className="w-fit text-white">
            <Wordmark mono />
          </Link>
          <p className="max-w-sm leading-relaxed">
            Berita game PC, konsol, mobile dan esports dalam bahasa Indonesia. Ditulis dengan bantuan AI, ditinjau,
            dan selalu menautkan sumber aslinya.
          </p>
        </div>
        <div>
          <h2 className="mb-4 text-sm font-bold text-white">Kategori</h2>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link href={`/kategori/${c.slug}`} className="hover:text-white">
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-sm font-bold text-white">Situs</h2>
          <ul className="flex flex-col gap-2.5">
            <li><Link href="/tentang" className="hover:text-white">Tentang kami</Link></li>
            <li><Link href="/kontak" className="hover:text-white">Kontak</Link></li>
            <li><Link href="/privasi" className="hover:text-white">Kebijakan privasi</Link></li>
            <li><a href="/feed.xml" className="hover:text-white">RSS feed</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1200px] px-4 py-5 text-[13px] text-white/50 sm:px-6">
          Nama game, logo dan gambar adalah milik pemiliknya masing-masing.
        </p>
      </div>
    </footer>
  );
}
