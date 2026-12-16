"use client";

import { Freezer } from "@/components/Freezer";
import { STRUKTUR } from "@/lib/lokasi";
import type { PilihanPeta } from "@/lib/peta";
import type { PosisiRak, RakPenyakit } from "@/lib/rak";
import type { NamaPenyakit } from "./tipe";

type Props = {
  pilihan: PilihanPeta;
  penyakit: NamaPenyakit[];
  rak: RakPenyakit[];
  /** Jumlah well terisi per kunciBox(). */
  isi: Record<string, number>;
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
  bisa,
}: {
  label: string;
  jumlah: number;
  aktif: number;
  saatPilih: (n: number) => void;
  bisa?: (n: number) => boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-10 text-sm font-medium text-teks">{label}</span>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {urutan(jumlah).map((n) => (
          <button
            key={n}
            type="button"
            disabled={bisa ? !bisa(n) : false}
            onClick={() => saatPilih(n)}
            aria-pressed={n === aktif}
            className={`min-w-11 rounded-full px-3 py-2 text-sm font-semibold tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
              n === aktif
                ? "bg-awan text-tinta ring-2 ring-merah"
                : "bg-sorot text-teks hover:bg-awan"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PanelStruktur({ pilihan, penyakit, rak, isi, rakBoleh, saatPilih }: Props) {
  const boleh = (shelf: number, n: number) =>
    !rakBoleh || rakBoleh.some((r) => r.shelf === shelf && r.rak === n);
  const rakPertama = (shelf: number) => urutan(STRUKTUR.rak).find((n) => boleh(shelf, n));

  return (
    <div className="space-y-6">
      <Freezer
        rak={rak}
        nama={Object.fromEntries(penyakit.map((p) => [p.kode, p.nama]))}
        isi={isi}
        pilihan={pilihan}
        rakBoleh={rakBoleh}
        saatPilih={saatPilih}
      />

      {/* Di layar kecil kotak box terlalu kecil untuk jari, jadi ada pilihan berupa tombol. */}
      <div className="space-y-3 lg:hidden">
        <Segmen
          label="Shelf"
          jumlah={STRUKTUR.shelf}
          aktif={pilihan.shelf}
          saatPilih={(shelf) => saatPilih({ shelf, rak: rakPertama(shelf), slot: 1, box: 1 })}
          bisa={(s) => rakPertama(s) !== undefined}
        />
        <Segmen
          label="Rak"
          jumlah={STRUKTUR.rak}
          aktif={pilihan.rak}
          saatPilih={(n) => saatPilih({ rak: n })}
          bisa={(n) => boleh(pilihan.shelf, n)}
        />
        <Segmen label="Slot" jumlah={STRUKTUR.slot} aktif={pilihan.slot} saatPilih={(slot) => saatPilih({ slot })} />
        <Segmen label="Box" jumlah={STRUKTUR.box} aktif={pilihan.box} saatPilih={(box) => saatPilih({ box })} />
      </div>
    </div>
  );
}
