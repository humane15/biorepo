"use client";

import { AlertTriangle } from "lucide-react";

export default function ErrorAplikasi({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-lg rounded-xl border border-bahaya/30 bg-permukaan p-6">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-bahaya" aria-hidden />
        <div>
          <h1 className="font-semibold text-teks">Halaman gagal dimuat</h1>
          <p className="mt-2 text-sm text-teks-redup">
            Muat ulang halaman ini. Jika masalah berulang, laporkan ke admin beserta kode di
            bawah.
          </p>
          {error.digest && (
            <p className="mt-2 font-mono text-xs text-teks-redup">Kode: {error.digest}</p>
          )}
          <button
            type="button"
            onClick={reset}
            className="mt-5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-navy hover:bg-accent-hover"
          >
            Muat ulang
          </button>
        </div>
      </div>
    </div>
  );
}
