import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { LogoMark } from "@/components/Logo";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 py-20 text-center">
        <LogoMark className="size-14" />
        <h1 className="font-wide mt-6 text-3xl font-extrabold">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-muted">Beritanya mungkin sudah dipindah atau dihapus.</p>
        <Link href="/" className="mt-8 rounded-full bg-ink px-5 py-2.5 font-semibold text-white hover:bg-ink-soft">
          Ke beranda
        </Link>
      </main>
      <Footer />
    </>
  );
}
