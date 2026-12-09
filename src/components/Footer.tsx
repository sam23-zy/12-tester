import Link from "next/link";
import { Wordmark } from "@/components/Wordmark";
import { CATEGORIES } from "@/lib/categories";

export function Footer() {
  return (
    <footer className="mt-auto bg-ink text-white/70">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-[1.4fr_1fr_1fr] sm:px-6">
        <div className="flex flex-col gap-3">
          <Wordmark className="text-white" />
          <p className="max-w-sm">
            Berita game untuk pemain Indonesia. Artikel ditulis dengan bantuan AI, ditinjau redaksi, dan
            selalu mencantumkan sumber aslinya.
          </p>
        </div>
        <div>
          <p className="mb-3 font-semibold text-white">Kategori</p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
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
          <p className="mb-3 font-semibold text-white">Situs</p>
          <ul className="flex flex-col gap-2">
            <li><Link href="/tentang" className="hover:text-white">Tentang kami</Link></li>
            <li><Link href="/privasi" className="hover:text-white">Kebijakan privasi</Link></li>
            <li><Link href="/kontak" className="hover:text-white">Kontak</Link></li>
            <li><a href="/feed.xml" className="hover:text-white">RSS feed</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
