import Link from "next/link";
import { tombolUtama } from "@/components/ui";

export default function TidakDitemukan() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-sm text-teks-redup">404</p>
      <h1 className="judul-halaman mt-2">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-teks-redup">Alamat ini tidak ada di SIGAP-BIO.</p>
      <Link
        href="/"
        className={`${tombolUtama} mt-6`}
      >
        Buka Dashboard
      </Link>
    </main>
  );
}
