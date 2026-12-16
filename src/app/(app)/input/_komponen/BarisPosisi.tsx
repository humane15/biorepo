"use client";

import { AlertCircle, AlertTriangle, CheckCircle2, Trash2 } from "lucide-react";
import { LABEL_JENIS, URUTAN_JENIS } from "@/lib/idTabung";
import { periksaDari, periksaPosisi, type BarisTabung, type Konteks } from "@/lib/inputManual";
import type { JenisTabung } from "@/types/database";
import { gayaKolom } from "./gaya";

type Props = {
  nomor: number;
  baris: BarisTabung;
  penyakitKode: string;
  /** Posisi yang dipakai baris lain. */
  lain: string[];
  konteks: Konteks;
  /** Tabung yang sudah pernah dipakai: jenis dan posisinya tidak bisa dikoreksi. */
  terkunci: boolean;
  bisaDihapus: boolean;
  saatUbah: (ubah: Partial<BarisTabung>) => void;
  saatHapus: () => void;
};

function Tanda({ id, teks, jenis }: { id: string; teks: string; jenis: "baik" | "perhatian" | "salah" }) {
  const Ikon = jenis === "baik" ? CheckCircle2 : jenis === "perhatian" ? AlertTriangle : AlertCircle;
  return (
    <span id={id} className={`mt-1 flex items-start gap-1.5 text-xs ${jenis === "salah" ? "text-bahaya" : "text-teks-redup"}`}>
      {teks && <Ikon className="mt-px size-3.5 shrink-0" aria-hidden />}
      {teks}
    </span>
  );
}

export function BarisPosisi(p: Props) {
  const { baris: b } = p;
  const posisi = periksaPosisi(b.posisi, p.penyakitKode, p.lain, p.konteks);
  const dari = periksaDari(b.dari, p.konteks);
  const id = (nama: string) => `${nama}-${b.kunci}`;
  // Sebelum penyakit dipilih, rak yang benar belum diketahui.
  const tandaPosisi = !p.penyakitKode
    ? ({ teks: "Pilih penyakit dulu", jenis: "perhatian" } as const)
    : ({
        teks: posisi.teks,
        jenis: posisi.status === "lama" || posisi.status === "belum_diisi" ? "perhatian" : posisi.boleh ? "baik" : "salah",
      } as const);

  return (
    <fieldset className="grid gap-3 border-t border-garis pt-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
      <legend className="sr-only">Tabung {p.nomor}</legend>
      <label className="text-sm text-teks-redup">
        Jenis tabung
        <select
          value={b.jenis}
          disabled={p.terkunci}
          onChange={(e) => p.saatUbah({ jenis: e.target.value as JenisTabung })}
          className={gayaKolom}
        >
          {URUTAN_JENIS.map((j) => (
            <option key={j} value={j}>
              {LABEL_JENIS[j]}
            </option>
          ))}
        </select>
      </label>
      <div className="text-sm text-teks-redup">
        <label htmlFor={id("posisi")}>Posisi</label>
        <input
          id={id("posisi")}
          value={b.posisi}
          disabled={p.terkunci}
          onChange={(e) => p.saatUbah({ posisi: e.target.value.toUpperCase(), otomatis: false })}
          placeholder="C23111-05"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(b.posisi) && !posisi.boleh}
          aria-describedby={id("status")}
          className={`${gayaKolom} font-mono`}
        />
        <Tanda id={id("status")} {...tandaPosisi} />
      </div>
      <div className="text-sm text-teks-redup">
        <label htmlFor={id("dari")}>Dari well lama (opsional)</label>
        <input
          id={id("dari")}
          value={b.dari}
          disabled={p.terkunci}
          onChange={(e) => p.saatUbah({ dari: e.target.value.toUpperCase() })}
          placeholder="C21111-05"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={!dari.boleh}
          aria-describedby={id("asal")}
          className={`${gayaKolom} font-mono`}
        />
        <Tanda id={id("asal")} teks={dari.teks} jenis={dari.boleh ? "perhatian" : "salah"} />
      </div>
      <button
        type="button"
        onClick={p.saatHapus}
        disabled={!p.bisaDihapus || p.terkunci}
        aria-label={`Hapus tabung ${p.nomor}`}
        title={`Hapus tabung ${p.nomor}`}
        className="flex size-10 sm:mt-6 items-center justify-center justify-self-start rounded-lg text-teks-redup hover:bg-sorot hover:text-bahaya disabled:cursor-not-allowed disabled:opacity-35"
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </fieldset>
  );
}
