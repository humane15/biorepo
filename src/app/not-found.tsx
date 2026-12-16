import Link from "next/link";

export default function TidakDitemukan() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-sm text-teks-redup">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-teks">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-teks-redup">Alamat ini tidak ada di SIGAP-BIO.</p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-navy hover:bg-accent-hover"
      >
        Buka Dashboard
      </Link>
    </main>
  );
}
