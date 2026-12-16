"use client";

import { AlertTriangle } from "lucide-react";
import { lembar, tombolUtama } from "@/components/ui";

export default function ErrorAplikasi({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className={`${lembar} max-w-lg`}>
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-bahaya" aria-hidden />
        <div>
          <h1 className="text-lg">Halaman gagal dimuat</h1>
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
            className={`${tombolUtama} mt-5`}
          >
            Muat ulang
          </button>
        </div>
      </div>
    </div>
  );
}
