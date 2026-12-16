"use client";

import { STRUKTUR } from "@/lib/lokasi";
import type { PetaTerisi } from "@/lib/penempatan";
import type { PilihanPeta } from "@/lib/peta";
import type { PosisiRak, RakPenyakit } from "@/lib/rak";
import { kunciBox, type NamaPenyakit, type Ringkasan } from "./tipe";

type Props = {
  pilihan: PilihanPeta;
  penyakit: NamaPenyakit[];
  rak: RakPenyakit[];
  ringkasan: Ringkasan | null;
  terisi: PetaTerisi;
  idBox: Map<string, number>;
  /** Saat mode pindah, hanya rak ini yang bisa dipilih. */
  rakBoleh: PosisiRak[] | null;
  saatPilih: (p: Partial<Omit<PilihanPeta, "well">>) => void;
};

const urutan = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

function Segmen({
  label,
  jumlah,
  aktif,
  saatPilih,
  keterangan,
  bisa,
}: {
  label: string;
  jumlah: number;
  aktif: number;
  saatPilih: (n: number) => void;
  keterangan?: (n: number) => string;
  bisa?: (n: number) => boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-10 text-sm text-teks-redup">{label}</span>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {urutan(jumlah).map((n) => (
          <button
            key={n}
            type="button"
            disabled={bisa ? !bisa(n) : false}
            onClick={() => saatPilih(n)}
            aria-pressed={n === aktif}
            title={keterangan?.(n)}
            className={`min-w-9 rounded-md px-2.5 py-1.5 text-sm tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
              n === aktif
                ? "bg-accent font-semibold text-navy"
                : "border border-garis-kuat text-teks-redup hover:text-teks"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PanelStruktur({ pilihan, penyakit, rak, ringkasan, terisi, idBox, rakBoleh, saatPilih }: Props) {
  const nama = new Map(penyakit.map((p) => [p.kode, p.nama]));
  const namaRak = (shelf: number, n: number) => {
    const milik = rak.find((r) => r.shelf === shelf && r.rak === n);
    return milik ? (nama.get(milik.penyakit_kode) ?? milik.penyakit_kode) : null;
  };
  const namaShelf = (s: number) =>
    [...new Set(urutan(STRUKTUR.rak).map((n) => namaRak(s, n)))].filter(Boolean).join(", ") || "Belum ada penyakit";
  const boleh = (shelf: number, n: number) =>
    !rakBoleh || rakBoleh.some((r) => r.shelf === shelf && r.rak === n);

  const isiBox = (b: number) =>
    terisi.get(idBox.get(kunciBox(pilihan.shelf, pilihan.rak, pilihan.slot, b)) ?? -1)?.size ?? 0;

  return (
    <div className="space-y-6">
      {/* Shelf 5 di atas dan Shelf 1 di bawah, sama seperti di freezer. */}
      <ul className="space-y-1.5" aria-label="Shelf, dari atas ke bawah">
        {urutan(STRUKTUR.shelf).reverse().map((s) => {
          const aktif = s === pilihan.shelf;
          const rakPertama = urutan(STRUKTUR.rak).find((n) => boleh(s, n));
          const ps = ringkasan?.per_shelf[String(s)];
          const persen = ps && ps.kapasitas > 0 ? (ps.terisi / ps.kapasitas) * 100 : 0;
          return (
            <li key={s}>
              <button
                type="button"
                disabled={!rakPertama}
                onClick={() => saatPilih({ shelf: s, rak: rakPertama, slot: 1, box: 1 })}
                aria-pressed={aktif}
                className={`w-full rounded-lg border px-3.5 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                  aktif ? "border-garis-kuat bg-sorot" : "border-transparent hover:bg-sorot"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-medium text-teks">Shelf {s}</span>
                  {aktif && <span className="size-2 rounded-full bg-accent" aria-hidden />}
                </span>
                <span className="mt-0.5 block truncate text-sm text-teks-redup">{namaShelf(s)}</span>
                <span className="mt-2.5 flex items-center gap-2">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-garis">
                    <span className="block h-full rounded-full bg-main" style={{ width: `${persen}%` }} />
                  </span>
                  <span className="w-11 text-right text-xs tabular-nums text-teks-redup">
                    {persen.toLocaleString("id-ID", { maximumFractionDigits: 0 })}%
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="space-y-3 border-t border-garis pt-5">
        <Segmen
          label="Rak"
          jumlah={STRUKTUR.rak}
          aktif={pilihan.rak}
          saatPilih={(n) => saatPilih({ rak: n })}
          keterangan={(n) => namaRak(pilihan.shelf, n) ?? "Belum ada penyakit"}
          bisa={(n) => boleh(pilihan.shelf, n)}
        />
        <p className="pl-[52px] text-xs text-teks-redup">
          Rak {pilihan.rak}: {namaRak(pilihan.shelf, pilihan.rak) ?? "belum ada penyakit"}
        </p>
        <Segmen label="Slot" jumlah={STRUKTUR.slot} aktif={pilihan.slot} saatPilih={(slot) => saatPilih({ slot })} />
        <Segmen
          label="Box"
          jumlah={STRUKTUR.box}
          aktif={pilihan.box}
          saatPilih={(box) => saatPilih({ box })}
          keterangan={(b) => `${isiBox(b)} dari 81 well terisi`}
        />
        <p className="pl-[52px] text-xs text-teks-redup">
          Box {pilihan.box}: {isiBox(pilihan.box)} dari 81 well terisi
        </p>
      </div>
    </div>
  );
}
