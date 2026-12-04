"use client";

import { STRUKTUR } from "@/lib/lokasi";
import type { PetaTerisi } from "@/lib/penempatan";
import type { PilihanPeta } from "@/lib/peta";
import { kunciBox, type PenyakitShelf, type Ringkasan } from "./tipe";

type Props = {
  pilihan: PilihanPeta;
  penyakit: PenyakitShelf[];
  ringkasan: Ringkasan | null;
  terisi: PetaTerisi;
  idBox: Map<string, number>;
  /** Saat mode pindah, hanya shelf ini yang bisa dipilih. */
  kunciShelf: number | null;
  saatPilih: (p: Partial<Omit<PilihanPeta, "well">>) => void;
};

const urutan = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

function Segmen({
  label,
  jumlah,
  aktif,
  saatPilih,
  keterangan,
}: {
  label: string;
  jumlah: number;
  aktif: number;
  saatPilih: (n: number) => void;
  keterangan?: (n: number) => string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-10 text-sm text-es-redup">{label}</span>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {urutan(jumlah).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => saatPilih(n)}
            aria-pressed={n === aktif}
            title={keterangan?.(n)}
            className={`min-w-9 rounded-md px-2.5 py-1.5 text-sm tabular-nums transition-colors ${
              n === aktif
                ? "bg-es font-semibold text-grafit"
                : "border border-garis-kuat text-es-redup hover:text-es"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PanelStruktur({ pilihan, penyakit, ringkasan, terisi, idBox, kunciShelf, saatPilih }: Props) {
  const namaShelf = (s: number) =>
    penyakit
      .filter((p) => p.shelf === s)
      .map((p) => p.nama)
      .join(", ") || "Belum ada penyakit";

  const isiBox = (b: number) =>
    terisi.get(idBox.get(kunciBox(pilihan.shelf, pilihan.rak, pilihan.slot, b)) ?? -1)?.size ?? 0;

  return (
    <div className="space-y-6">
      <ul className="space-y-1.5" aria-label="Shelf">
        {urutan(STRUKTUR.shelf).map((s) => {
          const aktif = s === pilihan.shelf;
          const dikunci = kunciShelf !== null && kunciShelf !== s;
          const ps = ringkasan?.per_shelf[String(s)];
          const persen = ps && ps.kapasitas > 0 ? (ps.terisi / ps.kapasitas) * 100 : 0;
          return (
            <li key={s}>
              <button
                type="button"
                disabled={dikunci}
                onClick={() => saatPilih({ shelf: s, rak: 1, slot: 1, box: 1 })}
                aria-pressed={aktif}
                className={`w-full rounded-lg border px-3.5 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                  aktif ? "border-garis-kuat bg-grafit-naik" : "border-transparent hover:bg-grafit-naik/60"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-medium text-es">Shelf {s}</span>
                  {aktif && <span className="size-2 rounded-full bg-apel" aria-hidden />}
                </span>
                <span className="mt-0.5 block truncate text-sm text-es-redup">{namaShelf(s)}</span>
                <span className="mt-2.5 flex items-center gap-2">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-garis">
                    <span className="block h-full rounded-full bg-es-redup" style={{ width: `${persen}%` }} />
                  </span>
                  <span className="w-11 text-right text-xs tabular-nums text-es-samar">
                    {persen.toLocaleString("id-ID", { maximumFractionDigits: 0 })}%
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="space-y-3 border-t border-garis pt-5">
        <Segmen label="Rak" jumlah={STRUKTUR.rak} aktif={pilihan.rak} saatPilih={(rak) => saatPilih({ rak })} />
        <Segmen label="Slot" jumlah={STRUKTUR.slot} aktif={pilihan.slot} saatPilih={(slot) => saatPilih({ slot })} />
        <Segmen
          label="Box"
          jumlah={STRUKTUR.box}
          aktif={pilihan.box}
          saatPilih={(box) => saatPilih({ box })}
          keterangan={(b) => `${isiBox(b)} dari 81 well terisi`}
        />
        <p className="pl-[52px] text-xs text-es-samar">
          Box {pilihan.box}: {isiBox(pilihan.box)} dari 81 well terisi
        </p>
      </div>
    </div>
  );
}
