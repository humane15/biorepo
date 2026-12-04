"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ErrorAplikasi({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-xl bg-white p-6 shadow-sm ring-1 ring-red-200">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-6 shrink-0 text-red-600" aria-hidden />
        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">Terjadi kesalahan</h2>
          <p className="text-sm text-slate-600">
            Halaman ini gagal dimuat. Coba muat ulang. Jika masalah berulang, laporkan ke admin
            beserta kode di bawah.
          </p>
          {error.digest && (
            <p className="font-mono text-xs text-slate-400">Kode: {error.digest}</p>
          )}
          <button
            type="button"
            onClick={reset}
            className="mt-2 inline-flex items-center gap-2 rounded-lg bg-aksen px-4 py-2 text-sm font-medium text-white hover:bg-aksen-tua"
          >
            <RotateCcw className="size-4" aria-hidden />
            Coba lagi
          </button>
        </div>
      </div>
    </div>
  );
}
