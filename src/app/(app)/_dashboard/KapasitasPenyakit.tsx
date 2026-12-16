import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { labelRak } from "@/lib/rak";
import type { StatPenyakit } from "./tipe";

const BATAS_PENUH = 90;

/** Seberapa penuh rak milik tiap penyakit, supaya admin tahu kapan perlu menambah rak. */
export function KapasitasPenyakit({
  penyakit,
  perluPindah,
  bolehAtur,
}: {
  penyakit: StatPenyakit[];
  perluPindah: number;
  /** Tampilkan tautan ke Pengaturan Rak. */
  bolehAtur: boolean;
}) {
  return (
    <div className="space-y-5">
      {perluPindah > 0 && (
        <p className="flex items-center gap-2 text-sm text-teks">
          <AlertTriangle className="size-4 shrink-0 text-bahaya" aria-hidden />
          <span>
            {perluPindah.toLocaleString("id-ID")} tabung perlu dipindah karena berada di rak penyakit lain.{" "}
            {bolehAtur && (
              <Link href="/rak#perlu-dipindah" className="underline underline-offset-2">
                Lihat daftarnya
              </Link>
            )}
          </span>
        </p>
      )}
      <ul className="space-y-4">
        {penyakit.map(({ kode, nama, rak, terisi, kapasitas }) => {
          const persen = kapasitas > 0 ? (terisi / kapasitas) * 100 : 0;
          const penuh = persen >= BATAS_PENUH;
          return (
            <li key={kode}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">
                  <span className="text-teks">{nama}</span> <span className="text-teks-redup">{labelRak(rak)}</span>
                </span>
                <span className="shrink-0 tabular-nums text-teks">
                  {persen.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%
                </span>
              </div>
              <div
                className="mt-1.5 h-2 overflow-hidden rounded-full bg-garis"
                role="meter"
                aria-valuenow={Math.round(persen)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Rak ${nama} terisi`}
              >
                <div
                  className={`h-full rounded-full ${penuh ? "bg-bahaya" : "bg-main"}`}
                  style={{ width: `${Math.min(persen, 100)}%` }}
                />
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-teks-redup">
                {penuh && (
                  <>
                    <AlertTriangle className="size-3.5 text-bahaya" aria-hidden />
                    <span className="text-bahaya">Hampir penuh.</span>
                  </>
                )}
                {terisi.toLocaleString("id-ID")} dari {kapasitas.toLocaleString("id-ID")} well
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
