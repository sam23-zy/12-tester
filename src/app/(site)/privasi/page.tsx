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
        Situs ini dapat menampilkan iklan dari Google AdSense. Google dan mitranya memakai cookie untuk
        menampilkan iklan berdasarkan kunjungan Anda ke situs ini dan situs lain di internet. Penggunaan
        cookie iklan memungkinkan Google dan mitranya menampilkan iklan yang relevan untuk Anda.
      </p>
      <p>
        Anda dapat menonaktifkan iklan yang dipersonalisasi lewat{" "}
        <a href="https://adssettings.google.com" target="_blank" rel="noopener">Setelan Iklan Google</a>, atau
        menolak cookie pihak ketiga lewat pengaturan browser. Penjelasan lengkap ada di halaman{" "}
        <a href="https://policies.google.com/technologies/ads?hl=id" target="_blank" rel="noopener">
          cara Google memakai cookie dalam iklan
        </a>
        .
      </p>
      <h2>Tautan ke situs lain</h2>
      <p>Artikel kami menautkan sumber asli. Kebijakan privasi situs tersebut berlaku saat Anda membukanya.</p>
    </div>
  );
}
