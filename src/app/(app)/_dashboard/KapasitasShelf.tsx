import { AlertTriangle } from "lucide-react";
import type { StatPenyakit } from "./tipe";

const BATAS_PENUH = 90;

export function KapasitasShelf({
  perShelf,
  penyakit,
}: {
  perShelf: Record<string, { terisi: number; kapasitas: number }>;
  penyakit: StatPenyakit[];
}) {
  const shelf = Object.keys(perShelf)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <ul className="space-y-4">
      {shelf.map((s) => {
        const { terisi, kapasitas } = perShelf[String(s)];
        const persen = kapasitas > 0 ? (terisi / kapasitas) * 100 : 0;
        const penuh = persen >= BATAS_PENUH;
        const nama = penyakit.filter((p) => p.shelf === s).map((p) => p.nama).join(", ") || "Belum ada penyakit";
        return (
          <li key={s}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">
                <span className="text-teks">Shelf {s}</span> <span className="text-teks-redup">{nama}</span>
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
              aria-label={`Shelf ${s} terisi`}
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
  );
}
