import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="text-6xl">🎮</p>
      <h1 className="mt-4 text-2xl font-black">Halaman tidak ditemukan</h1>
      <Link href="/" className="mt-6 inline-block rounded-lg bg-lime-400 px-4 py-2 font-semibold text-zinc-950">
        Kembali ke beranda
      </Link>
    </div>
  );
}
