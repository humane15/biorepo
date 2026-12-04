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
    <div className="max-w-lg rounded-xl border border-bahaya/30 bg-grafit-naik p-6">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-bahaya" aria-hidden />
        <div>
          <h1 className="font-semibold text-es">Halaman gagal dimuat</h1>
          <p className="mt-2 text-sm text-es-redup">
            Muat ulang halaman ini. Jika masalah berulang, laporkan ke admin beserta kode di
            bawah.
          </p>
          {error.digest && (
            <p className="mt-2 font-mono text-xs text-es-samar">Kode: {error.digest}</p>
          )}
          <button
            type="button"
            onClick={reset}
            className="mt-5 rounded-lg bg-apel px-4 py-2 text-sm font-semibold text-grafit hover:bg-apel-tekan"
          >
            Muat ulang
          </button>
        </div>
      </div>
    </div>
  );
}
