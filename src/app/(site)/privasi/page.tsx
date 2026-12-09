import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Kebijakan Privasi" };

export default function PrivacyPage() {
  return (
    <div className="prose-article mx-auto max-w-3xl">
      <h1 className="font-wide text-3xl font-extrabold text-ink sm:text-4xl">Kebijakan Privasi</h1>
      <p>
        {siteConfig.name} tidak meminta pembaca membuat akun dan tidak mengumpulkan data pribadi secara
        langsung. Server kami dapat mencatat data teknis standar (alamat IP, jenis browser, halaman yang
        dibuka) untuk keamanan dan statistik.
      </p>
      <h2>Iklan dan cookie</h2>
      <p>
        Jika situs ini menampilkan iklan (misalnya Google AdSense), pihak ketiga tersebut dapat memakai
        cookie untuk menampilkan iklan yang relevan. Anda dapat mengatur atau menolak cookie lewat
        pengaturan browser.
      </p>
      <h2>Tautan ke situs lain</h2>
      <p>Artikel kami menautkan sumber asli. Kebijakan privasi situs tersebut berlaku saat Anda membukanya.</p>
      <p className="text-sm text-muted">Sesuaikan halaman ini dengan layanan yang Anda pakai sebelum memasang iklan.</p>
    </div>
  );
}
