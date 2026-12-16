"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { labelTabung } from "@/lib/idTabung";
import { STRUKTUR } from "@/lib/lokasi";
import { perluPeringatan, type KeadaanWell, type SelWell } from "@/lib/peta";

const GAYA: Record<KeadaanWell, string> = {
  kosong: "",
  menunggu: "titik-menunggu",
  tersimpan: "titik-tersimpan",
  dipinjam: "titik-dipinjam",
  lama: "titik-lama",
};

const LABEL_KEADAAN: Record<KeadaanWell, string> = {
  kosong: "Kosong",
  menunggu: "Menunggu",
  tersimpan: "Tersimpan",
  dipinjam: "Dipinjam",
  lama: "Tersimpan (data lama)",
};

function labelWell(s: SelWell): string {
  const nomor = `Well ${String(s.well).padStart(2, "0")}`;
  if (s.tabung) {
    const peringatan = perluPeringatan(s.tabung.beku_cair) ? `, beku-cair ${s.tabung.beku_cair} kali` : "";
    return `${nomor}, ${LABEL_KEADAAN[s.keadaan]}, sampel ${s.tabung.no_sampel} ${labelTabung(s.tabung)}${peringatan}${s.tabung.perlu_pindah ? ", perlu dipindah" : ""}`;
  }
  if (s.wellLama) return `${nomor}, ${LABEL_KEADAAN.lama}, kode lama ${s.wellLama.kode_lama ?? "-"}`;
  return `${nomor}, ${LABEL_KEADAAN.kosong}`;
}

type Props = {
  judul: string;
  sel: SelWell[] | null;
  dipilih: number | null;
  /** Mode pindah: hanya well kosong di rak yang boleh; well asal ditandai. */
  modePindah: { wellAsal: number | null; rakBoleh: boolean } | null;
  saatPilih: (well: number) => void;
};

export function GridBox({ judul, sel, dipilih, modePindah, saatPilih }: Props) {
  const tombol = useRef<(HTMLButtonElement | null)[]>([]);
  const [fokus, setFokus] = useState<number | null>(null);
  const wellFokus = fokus ?? dipilih ?? 1;

  const gerak = (e: KeyboardEvent, well: number) => {
    const k = STRUKTUR.kolomGrid;
    const tujuan =
      e.key === "ArrowRight" ? well + 1
      : e.key === "ArrowLeft" ? well - 1
      : e.key === "ArrowDown" ? well + k
      : e.key === "ArrowUp" ? well - k
      : null;
    if (tujuan === null || tujuan < 1 || tujuan > STRUKTUR.well) return;
    e.preventDefault();
    setFokus(tujuan);
    tombol.current[tujuan - 1]?.focus();
  };

  return (
    <div>
      <h2>{judul}</h2>
      <div
        className="mt-4 -ml-[1%] grid aspect-square w-full max-w-[34rem] grid-cols-9 gap-[0.6%]"
        aria-label={`${judul}, 81 well`}
        aria-busy={!sel}
      >
        {(sel ?? Array.from({ length: STRUKTUR.well }, (_, i): SelWell => ({ well: i + 1, keadaan: "kosong" }))).map(
          (s) => {
            const aktif = s.well === dipilih;
            const asal = modePindah?.wellAsal === s.well;
            const bisaDipilih = !sel ? false : modePindah ? modePindah.rakBoleh && s.keadaan === "kosong" : true;
            const peringatan = s.tabung && perluPeringatan(s.tabung.beku_cair);
            return (
              <button
                key={s.well}
                ref={(el) => {
                  tombol.current[s.well - 1] = el;
                }}
                type="button"
                tabIndex={s.well === wellFokus ? 0 : -1}
                disabled={!bisaDipilih}
                onClick={() => saatPilih(s.well)}
                onKeyDown={(e) => gerak(e, s.well)}
                onFocus={() => setFokus(s.well)}
                aria-label={labelWell(s)}
                aria-pressed={aktif}
                title={labelWell(s)}
                className={`rounded-lg p-[13%] transition-colors enabled:hover:bg-sorot disabled:cursor-not-allowed ${
                  aktif ? "bg-sorot ring-[2.5px] ring-tinta ring-inset" : ""
                } ${asal ? "outline-2 -outline-offset-2 outline-dashed outline-tinta" : ""} ${
                  modePindah && s.keadaan !== "kosong" ? "opacity-30" : ""
                } ${modePindah?.rakBoleh && s.keadaan === "kosong" ? "bg-sorot hover:bg-merah/20!" : ""}`}
              >
                <span
                  className={`titik text-[1.1rem] ${sel ? GAYA[s.keadaan] : "animate-pulse bg-sorot"} ${
                    peringatan ? "titik-beku-cair" : ""
                  } ${s.tabung?.perlu_pindah ? "titik-salah-rak" : ""}`}
                  aria-hidden
                />
              </button>
            );
          },
        )}
      </div>
      <Legenda />
    </div>
  );
}

function Legenda() {
  const item: [string, string][] = [
    ["", "Kosong"],
    ["titik-tersimpan", "Tersimpan"],
    ["titik-lama", "Data lama"],
    ["titik-menunggu", "Menunggu"],
    ["titik-dipinjam", "Dipinjam"],
    ["titik-tersimpan titik-beku-cair", "Beku-cair 3× atau lebih"],
    ["titik-tersimpan titik-salah-rak", "Perlu dipindah (salah rak)"],
  ];
  return (
    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
      {item.map(([gaya, label]) => (
        <li key={label} className="flex items-center gap-2">
          <span className={`titik w-4 text-[0.75rem] ${gaya}`} aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}
