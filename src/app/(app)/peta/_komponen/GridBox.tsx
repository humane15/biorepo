"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { labelTabung } from "@/lib/idTabung";
import { STRUKTUR } from "@/lib/lokasi";
import { perluPeringatan, type KeadaanWell, type SelWell } from "@/lib/peta";

const GAYA: Record<KeadaanWell, string> = {
  kosong: "border border-garis-kuat",
  menunggu: "bg-st-menunggu",
  tersimpan: "bg-st-tersimpan",
  dipinjam: "bg-st-dipinjam",
  lama: "bg-st-lama",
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
      <h2 className="font-semibold text-teks">{judul}</h2>
      <div
        className="mt-4 grid aspect-square w-full max-w-[34rem] grid-cols-9 gap-[2.2%] rounded-2xl border border-garis p-[3.5%]"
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
                className={`relative flex aspect-square items-center justify-center rounded-full transition-transform ${
                  sel ? GAYA[s.keadaan] : "animate-pulse bg-sorot"
                } ${
                  aktif
                    ? "ring-2 ring-accent ring-offset-2 ring-offset-permukaan"
                    : s.tabung?.perlu_pindah
                      ? "ring-2 ring-bahaya"
                      : ""
                } ${
                  asal ? "outline-2 outline-offset-2 outline-dashed outline-teks" : ""
                } ${modePindah && s.keadaan !== "kosong" ? "opacity-30" : ""} ${
                  modePindah?.rakBoleh && s.keadaan === "kosong" ? "hover:border-accent hover:bg-accent-soft" : ""
                } enabled:hover:scale-110 disabled:cursor-not-allowed`}
              >
                {peringatan && (
                  <span className="size-[34%] rounded-full bg-navy ring-1 ring-white" aria-hidden />
                )}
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
    ["border border-garis-kuat", "Kosong"],
    ["bg-st-menunggu", "Menunggu"],
    ["bg-st-tersimpan", "Tersimpan"],
    ["bg-st-lama", "Data lama"],
    ["bg-st-dipinjam", "Dipinjam"],
  ];
  return (
    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-teks-redup">
      {item.map(([gaya, label]) => (
        <li key={label} className="flex items-center gap-2">
          <span className={`size-3.5 rounded-full ${gaya}`} aria-hidden />
          {label}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span className="flex size-3.5 items-center justify-center rounded-full bg-st-tersimpan" aria-hidden>
          <span className="size-1.5 rounded-full bg-navy ring-1 ring-white" />
        </span>
        Beku-cair 3× atau lebih
      </li>
      <li className="flex items-center gap-2">
        <span className="size-3.5 rounded-full bg-st-tersimpan ring-2 ring-bahaya" aria-hidden />
        Perlu dipindah (salah rak)
      </li>
    </ul>
  );
}
