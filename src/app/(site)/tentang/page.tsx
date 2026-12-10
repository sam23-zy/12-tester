import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Tentang Kami" };

export default function AboutPage() {
  return (
    <div className="prose-page max-w-[42rem]">
      <h1 className="font-headline border-b-2 border-ink pb-5 text-[2.25rem] leading-tight text-ink sm:text-[3rem]">Tentang {siteConfig.name}</h1>
      <p>
        {siteConfig.name} menyajikan berita game terbaru: rilis game, update dan patch, esports, serta
        kabar industri game untuk PC, konsol dan mobile.
      </p>
      <h2>Bagaimana artikel kami dibuat</h2>
      <p>
        Sistem kami mengumpulkan kabar dari sumber resmi dan media game. Artikel ditulis ulang dengan
        bantuan AI, lalu ditinjau redaksi sebelum diterbitkan. Setiap artikel mencantumkan tautan ke
        sumber aslinya.
      </p>
      <p>Menemukan kesalahan? Hubungi kami lewat halaman Kontak dan kami akan memperbaikinya.</p>
    </div>
  );
}
