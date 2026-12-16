"use client";

import { Loader2 } from "lucide-react";
import { tombolKedua, tombolUtama } from "@/components/ui";
import type { HasilSheet } from "@/lib/excel/parser";

type Props = {
  namaFile: string;
  sheets: HasilSheet[];
  dipilih: Set<string>;
  saatUbahPilihan: (nama: string, centang: boolean) => void;
  tahun: number;
  saatUbahTahun: (tahun: number) => void;
  saatLanjut: () => void;
  saatGantiFile: () => void;
  memuat: boolean;
};

function keterangan(s: HasilSheet): string {
  if (!s.bisaDiimpor) return s.masalah[0]?.pesan ?? "Tidak bisa diimpor";
  const n = `${s.sampel.length} sampel`;
  const err = s.masalah.length > 0 ? `, ${s.masalah.length} baris bermasalah` : "";
  if (s.gabungan) return `Gabungan beberapa pemeriksaan, dilewati supaya tidak dobel (${n})`;
  return `${s.jenisPemeriksaan.join(", ")}: ${n}${err}`;
}

export function PilihSheet(p: Props) {
  const tahunIni = new Date().getFullYear();
  const pilihanTahun = [tahunIni + 1, tahunIni, tahunIni - 1, tahunIni - 2, tahunIni - 3];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-semibold text-teks">Sheet yang diimpor</h2>
        <p className="mt-1 text-sm text-teks-redup">
          File <span className="text-teks">{p.namaFile}</span>. Centang sheet per penyakit saja.
        </p>
        <ul className="mt-4 divide-y divide-garis border-y border-garis">
          {p.sheets.map((s) => {
            const id = `sheet-${s.nama}`;
            return (
              <li key={s.nama}>
                <label
                  htmlFor={id}
                  className={`flex items-start gap-3 py-3.5 ${
                    s.bisaDiimpor ? "cursor-pointer" : "cursor-not-allowed opacity-50"
                  }`}
                >
                  <input
                    id={id}
                    type="checkbox"
                    disabled={!s.bisaDiimpor || p.memuat}
                    checked={p.dipilih.has(s.nama)}
                    onChange={(e) => p.saatUbahPilihan(s.nama, e.target.checked)}
                    className="mt-1 size-4 accent-accent"
                  />
                  <span>
                    <span className="block font-medium text-teks">{s.nama}</span>
                    <span className="block text-sm text-teks-redup">{keterangan(s)}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="max-w-xs">
        <label htmlFor="tahun" className="block font-semibold text-teks">
          Tahun penerimaan
        </label>
        <p className="mt-1 text-sm text-teks-redup">File hanya mencatat bulan, jadi pilih tahunnya.</p>
        <select
          id="tahun"
          value={p.tahun}
          disabled={p.memuat}
          onChange={(e) => p.saatUbahTahun(Number(e.target.value))}
          className="mt-3 w-full rounded-lg border border-garis-kuat bg-permukaan px-3.5 py-2.5 text-teks outline-none focus:border-accent"
        >
          {pilihanTahun.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={p.saatLanjut}
          disabled={p.dipilih.size === 0 || p.memuat}
          className={tombolUtama}
        >
          {p.memuat && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {p.memuat ? "Menghitung posisi…" : "Lihat pratinjau"}
        </button>
        <button type="button" onClick={p.saatGantiFile} disabled={p.memuat} className={tombolKedua}>
          Ganti file
        </button>
      </div>
    </div>
  );
}
