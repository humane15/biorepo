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
      <body className="flex min-h-screen items-center justify-center bg-bg px-6 font-sans text-teks">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-semibold">SIGAP-BIO gagal dimuat</h1>
          <p className="mt-2 text-teks-redup">
            Periksa koneksi internet lalu muat ulang. Jika masalah berulang, hubungi admin.
          </p>
          {error.digest && (
            <p className="mt-2 font-mono text-xs text-teks-redup">Kode: {error.digest}</p>
          )}
          <button
            type="button"
            onClick={reset}
            className="mt-6 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-navy"
          >
            Muat ulang
          </button>
        </div>
      </body>
    </html>
  );
}
