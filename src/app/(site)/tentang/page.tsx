import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Tentang Kami" };

export default function AboutPage() {
  return (
    <div className="prose-article mx-auto max-w-3xl">
      <h1 className="font-wide text-3xl font-extrabold text-ink sm:text-4xl">Tentang {siteConfig.name}</h1>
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
