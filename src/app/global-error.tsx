"use client";

import { tombolUtama } from "@/components/ui";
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
      <body className="flex min-h-screen items-center justify-center px-6 font-sans text-teks">
        <div className="max-w-md text-center">
          <h1 className="judul-halaman">SIGAP-BIO gagal dimuat</h1>
          <p className="mt-2 text-teks-redup">
            Periksa koneksi internet lalu muat ulang. Jika masalah berulang, hubungi admin.
          </p>
          {error.digest && (
            <p className="mt-2 font-mono text-xs text-teks-redup">Kode: {error.digest}</p>
          )}
          <button
            type="button"
            onClick={reset}
            className={`${tombolUtama} mt-6`}
          >
            Muat ulang
          </button>
        </div>
      </body>
    </html>
  );
}
