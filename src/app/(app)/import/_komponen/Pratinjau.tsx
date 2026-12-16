"use client";

import { Info, Loader2 } from "lucide-react";
import { kotakError, kotakInfo, tombolKedua, tombolUtama } from "@/components/ui";
import type { HasilGabung } from "@/lib/excel/parser";
import { LABEL_JENIS, URUTAN_JENIS } from "@/lib/idTabung";
import type { Pratinjau as DataPratinjau } from "@/lib/import";
import { DaftarMasalah } from "./DaftarMasalah";

type Props = {
  tahun: number;
  gabung: HasilGabung;
  data: DataPratinjau;
  info: string | null;
  error: string | null;
  menyimpan: boolean;
  saatSimpan: () => void;
  saatKembali: () => void;
};

const angka = (n: number) => n.toLocaleString("id-ID");

export function Pratinjau({ tahun, gabung, data, info, error, menyimpan, saatSimpan, saatKembali }: Props) {
  const lokasi = (sheet: string, baris: number | null) =>
    baris ? `${sheet}, baris ${baris}` : sheet;

  return (
    <div className="space-y-8">
      <div className="grid gap-px overflow-hidden rounded-xl border border-garis bg-garis sm:grid-cols-3">
        {[
          ["Sampel siap disimpan", data.siap.length],
          ["Tabung", data.jumlahTabung],
          ["Tidak ikut disimpan", gabung.masalah.length + gabung.dobelDalamFile.length + data.duplikatDb.length + data.gagal.length],
        ].map(([label, nilai]) => (
          <div key={label} className="permukaan-main px-5 py-4">
            <p className="text-sm text-teks">{label}</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-teks">{angka(Number(nilai))}</p>
          </div>
        ))}
      </div>

      {data.ringkasan.length > 0 && (
        <div>
          <h2 className="font-semibold text-teks">Penempatan per penyakit, tahun {tahun}</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-teks-redup">
                <tr className="border-b border-garis">
                  <th className="py-2 pr-4 font-normal">Penyakit</th>
                  <th className="py-2 pr-4 text-right font-normal">Sampel</th>
                  {URUTAN_JENIS.map((j) => (
                    <th key={j} className="py-2 pr-4 text-right font-normal">
                      {LABEL_JENIS[j]}
                    </th>
                  ))}
                  <th className="py-2 font-normal">Posisi</th>
                </tr>
              </thead>
              <tbody>
                {data.ringkasan.map((r) => (
                  <tr key={r.kode} className="border-b border-garis">
                    <td className="py-3 pr-4">
                      <span className="text-teks">{r.nama}</span>
                      <span className="ml-2 text-teks-redup">Shelf {r.shelf}</span>
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-teks">{angka(r.jumlahSampel)}</td>
                    {URUTAN_JENIS.map((j) => (
                      <td key={j} className="py-3 pr-4 text-right tabular-nums text-teks-redup">
                        {r.tabung[j] || "–"}
                      </td>
                    ))}
                    <td className="py-3 font-mono text-teks">
                      {r.kodePertama}
                      {r.kodeTerakhir !== r.kodePertama && (
                        <span className="text-teks-redup"> s.d. </span>
                      )}
                      {r.kodeTerakhir !== r.kodePertama && r.kodeTerakhir}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="border-t border-garis">
        <DaftarMasalah
          judul="Baris bermasalah"
          penjelasan="perbaiki di file lalu unggah ulang"
          nada="bahaya"
          item={gabung.masalah.map((m, i) => ({
            kunci: `m${i}`,
            utama: m.no_sampel ?? "–",
            keterangan: `${lokasi(m.sheet, m.baris)}: ${m.pesan}`,
          }))}
        />
        <DaftarMasalah
          judul="Dobel di dalam file"
          penjelasan="hanya kemunculan pertama yang diimpor"
          item={gabung.dobelDalamFile.map((m, i) => ({
            kunci: `d${i}`,
            utama: m.no_sampel,
            keterangan: `${lokasi(m.sheet, m.baris)}: ${m.pesan}`,
          }))}
        />
        <DaftarMasalah
          judul="Sudah ada di database"
          penjelasan={`nomor sampel tahun ${tahun} yang sudah pernah diimpor`}
          item={data.duplikatDb.map((s) => ({
            kunci: `db${s.no_sampel}`,
            utama: s.no_sampel,
            keterangan: lokasi(s.sheet, s.baris),
          }))}
        />
        <DaftarMasalah
          judul="Tidak mendapat posisi"
          penjelasan="tidak ada well kosong yang cukup"
          nada="bahaya"
          item={data.gagal.map((g) => ({
            kunci: `g${g.sampel.no_sampel}`,
            utama: g.sampel.no_sampel,
            keterangan: g.alasan,
          }))}
        />
        {data.siap.length > 0 && (
          <DaftarMasalah
            judul="Semua posisi"
            penjelasan="posisi tiap tabung yang akan disimpan"
            item={data.siap.map((s) => ({
              kunci: `s${s.no_sampel}`,
              utama: s.no_sampel,
              keterangan: s.posisi.map((p) => `${LABEL_JENIS[p.jenis]} ${p.kode_lokasi}`).join(", "),
            }))}
          />
        )}
      </div>

      {info && (
        <p role="status" className={kotakInfo}>
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          {info}
        </p>
      )}
      {error && (
        <p role="alert" className={kotakError}>
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={saatSimpan}
          disabled={data.siap.length === 0 || menyimpan}
          className={tombolUtama}
        >
          {menyimpan && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {menyimpan
            ? "Menyimpan…"
            : `Simpan ${angka(data.siap.length)} sampel (${angka(data.jumlahTabung)} tabung)`}
        </button>
        <button type="button" onClick={saatKembali} disabled={menyimpan} className={tombolKedua}>
          Ubah pilihan sheet
        </button>
        <p className="text-sm text-teks-redup">Tabung tersimpan berstatus Menunggu sampai dikonfirmasi.</p>
      </div>
    </div>
  );
}
