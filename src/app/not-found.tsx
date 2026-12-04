import Link from "next/link";

export default function TidakDitemukan() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-5xl font-bold text-sidebar">404</p>
      <h1 className="text-lg font-semibold text-slate-900">Halaman tidak ditemukan</h1>
      <p className="text-sm text-slate-600">Alamat yang dibuka tidak ada di SIGAP-BIO.</p>
      <Link
        href="/"
        className="mt-2 rounded-lg bg-aksen px-4 py-2 text-sm font-medium text-white hover:bg-aksen-tua"
      >
        Kembali ke Dashboard
      </Link>
    </main>
  );
}
