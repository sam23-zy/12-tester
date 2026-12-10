import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kontak" };

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <div className="prose-page max-w-[42rem]">
      <h1 className="font-headline border-b-2 border-ink pb-5 text-[2.25rem] leading-tight text-ink sm:text-[3rem]">Kontak</h1>
      <p>Untuk koreksi berita, kerja sama atau pertanyaan lain, hubungi kami:</p>
      {email ? (
        <p><a href={`mailto:${email}`}>{email}</a></p>
      ) : (
        <p className="text-muted">Isi NEXT_PUBLIC_CONTACT_EMAIL di pengaturan server untuk menampilkan email kontak.</p>
      )}
    </div>
  );
}
