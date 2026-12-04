"use client";

import "./globals.css";

/** Cadangan terakhir bila layout utama gagal; menggantikan seluruh halaman. */
export default function ErrorGlobal({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body className="flex min-h-screen items-center justify-center bg-latar px-4 font-sans">
        <div className="max-w-md space-y-3 rounded-xl bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">SIGAP-BIO gagal dimuat</h1>
          <p className="text-sm text-slate-600">
            Periksa koneksi internet lalu coba lagi. Jika masalah berulang, hubungi admin.
          </p>
          {error.digest && <p className="font-mono text-xs text-slate-400">Kode: {error.digest}</p>}
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-aksen px-4 py-2 text-sm font-medium text-white"
          >
            Coba lagi
          </button>
        </div>
      </body>
    </html>
  );
}
