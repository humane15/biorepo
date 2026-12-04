import Link from "next/link";

export default function TidakDitemukan() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-sm text-es-redup">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-es">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-es-redup">Alamat ini tidak ada di SIGAP-BIO.</p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-apel px-4 py-2.5 text-sm font-semibold text-grafit hover:bg-apel-tekan"
      >
        Buka Dashboard
      </Link>
    </main>
  );
}
