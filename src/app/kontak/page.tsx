import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kontak" };

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <div className="prose-article mx-auto max-w-3xl">
      <h1 className="text-3xl font-black text-white">Kontak</h1>
      <p>Untuk koreksi berita, kerja sama atau pertanyaan lain, hubungi kami:</p>
      {email ? (
        <p><a href={`mailto:${email}`}>{email}</a></p>
      ) : (
        <p className="text-zinc-500">Isi NEXT_PUBLIC_CONTACT_EMAIL di pengaturan server untuk menampilkan email kontak.</p>
      )}
    </div>
  );
}
