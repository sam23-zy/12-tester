import Link from "next/link";
import { siteConfig } from "@/lib/config";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-white/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {siteConfig.name}. Artikel ditulis dengan bantuan AI dan ditinjau redaksi. Setiap artikel
          mencantumkan sumber aslinya.
        </p>
        <ul className="flex gap-4">
          <li><Link href="/tentang" className="hover:text-white">Tentang</Link></li>
          <li><Link href="/privasi" className="hover:text-white">Privasi</Link></li>
          <li><Link href="/kontak" className="hover:text-white">Kontak</Link></li>
          <li><a href="/feed.xml" className="hover:text-white">RSS</a></li>
        </ul>
      </div>
    </footer>
  );
}
