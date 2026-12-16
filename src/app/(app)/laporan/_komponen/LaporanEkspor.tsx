"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Download, Loader2 } from "lucide-react";
import { kotakError, tombolUtama } from "@/components/ui";
import { LABEL_STATUS } from "@/lib/aksi";
import { LABEL_TRIWULAN, type Triwulan } from "@/lib/bulan";
import {
  barisSheet,
  kelompokSheet,
  LEBAR_KOLOM,
  namaFile,
  saringLaporan,
  type SampelLaporan,
} from "@/lib/laporan";
import { createClient } from "@/lib/supabase/client";
import type { StatusTabung } from "@/types/database";

type Props = {
  penyakit: { kode: string; nama: string }[];
  tahunTersedia: number[];
  tahunAwal: number;
};

const angka = (n: number) => n.toLocaleString("id-ID");
const gayaPilih =
  "mt-1 w-full rounded-lg border border-garis-kuat bg-permukaan px-3 py-2 text-sm text-teks outline-none focus:border-accent";
const URUTAN_STATUS: StatusTabung[] = ["TERSIMPAN", "MENUNGGU", "DIPINJAM", "DIDISTRIBUSI", "DIMUSNAHKAN"];

export function LaporanEkspor({ penyakit, tahunTersedia, tahunAwal }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const tahunUrl = Number(params.get("tahun"));
  const tahun = Number.isInteger(tahunUrl) && tahunUrl >= 2000 ? tahunUrl : tahunAwal;
  const twUrl = Number(params.get("tw"));
  const triwulan = ([1, 2, 3, 4].includes(twUrl) ? twUrl : null) as Triwulan | null;
  const kodePenyakit = penyakit.some((p) => p.kode === params.get("penyakit")) ? params.get("penyakit") : null;

  const [data, setData] = useState<{ kunci: string; sampel: SampelLaporan[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mengekspor, setMengekspor] = useState(false);
  const kunci = `${tahun}-${kodePenyakit ?? "semua"}`;

  useEffect(() => {
    let batal = false;
    (async () => {
      const { data: hasil, error: err } = await createClient().rpc("laporan_sampel", {
        p_tahun: tahun,
        p_penyakit: kodePenyakit,
      });
      if (batal) return;
      if (err) {
        setError(`Data laporan gagal dimuat: ${err.message}. Pastikan migrasi Tahap 5 sudah dijalankan.`);
        return;
      }
      setError(null);
      setData({ kunci: `${tahun}-${kodePenyakit ?? "semua"}`, sampel: (hasil as SampelLaporan[] | null) ?? [] });
    })();
    return () => {
      batal = true;
    };
  }, [tahun, kodePenyakit]);

  const memuat = !error && data?.kunci !== kunci;
  const sheets = useMemo(
    () => (data && data.kunci === kunci ? kelompokSheet(saringLaporan(data.sampel, triwulan)) : []),
    [data, kunci, triwulan],
  );
  const jumlahSampel = sheets.reduce((n, s) => n + s.sampel.length, 0);

  const ubah = (nama: string, nilai: string) => {
    const q = new URLSearchParams(params);
    if (nilai) q.set(nama, nilai);
    else q.delete(nama);
    router.replace(`${pathname}?${q}`, { scroll: false });
  };

  async function ekspor() {
    setMengekspor(true);
    try {
      const XLSX = await import("xlsx");
      const wb = XLSX.utils.book_new();
      for (const sh of sheets) {
        const ws = XLSX.utils.aoa_to_sheet(barisSheet(sh.sampel));
        ws["!cols"] = LEBAR_KOLOM.map((wch) => ({ wch }));
        XLSX.utils.book_append_sheet(wb, ws, sh.nama);
      }
      XLSX.writeFile(wb, namaFile(tahun, triwulan, kodePenyakit));
    } catch (e) {
      setError(`File gagal dibuat: ${e instanceof Error ? e.message : "kesalahan tidak diketahui"}`);
    } finally {
      setMengekspor(false);
    }
  }

  const pilihanTahun = [...new Set([tahun, ...tahunTersedia])].sort((a, b) => b - a);

  return (
    <div className="space-y-8">
      <div className="grid max-w-3xl gap-3 sm:grid-cols-3">
        <label className="text-sm text-teks-redup">
          Tahun
          <select value={tahun} onChange={(e) => ubah("tahun", e.target.value)} className={gayaPilih}>
            {pilihanTahun.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-teks-redup">
          Triwulan
          <select value={triwulan ?? ""} onChange={(e) => ubah("tw", e.target.value)} className={gayaPilih}>
            <option value="">Semua (setahun)</option>
            {([1, 2, 3, 4] as Triwulan[]).map((tw) => (
              <option key={tw} value={tw}>
                Triwulan {LABEL_TRIWULAN[tw]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-teks-redup">
          Penyakit
          <select value={kodePenyakit ?? ""} onChange={(e) => ubah("penyakit", e.target.value)} className={gayaPilih}>
            <option value="">Semua penyakit</option>
            {penyakit.map((p) => (
              <option key={p.kode} value={p.kode}>
                {p.nama}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p role="alert" className={`${kotakError} max-w-3xl`}>
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={ekspor}
          disabled={memuat || mengekspor || jumlahSampel === 0}
          className={tombolUtama}
        >
          {mengekspor || memuat ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Download className="size-4" aria-hidden />
          )}
          Ekspor Excel
        </button>
        <p className="text-sm text-teks-redup">
          {memuat
            ? "Memuat data…"
            : jumlahSampel > 0
              ? `${angka(jumlahSampel)} sampel di ${sheets.length} sheet, file ${namaFile(tahun, triwulan, kodePenyakit)}`
              : "Tidak ada sampel untuk filter ini. Ubah tahun, triwulan, atau penyakit."}
        </p>
      </div>

      {sheets.map((sh) => {
        const baris = barisSheet(sh.sampel);
        const status = new Map<StatusTabung, number>();
        for (const s of sh.sampel) for (const t of s.tabung) status.set(t.status, (status.get(t.status) ?? 0) + 1);
        const jumlahTabung = sh.sampel.reduce((n, s) => n + s.tabung.length, 0);
        return (
          <section key={sh.kode} className="space-y-3">
            <div>
              <h2 className="font-semibold text-teks">
                Sheet {sh.nama}{" "}
                <span className="font-normal text-teks-redup">
                  ({angka(sh.sampel.length)} sampel, {angka(jumlahTabung)} tabung)
                </span>
              </h2>
              <p className="mt-1 text-sm text-teks-redup">
                {URUTAN_STATUS.filter((st) => status.get(st))
                  .map((st) => `${LABEL_STATUS[st]} ${angka(status.get(st)!)}`)
                  .join(", ")}
              </p>
            </div>
            <div className="overflow-x-auto rounded-xl border border-garis">
              <table className="w-full min-w-[1100px] text-left text-xs">
                <thead className="text-teks-redup">
                  <tr className="border-b border-garis">
                    {baris[0].map((h, i) => (
                      <th key={i} className="whitespace-nowrap px-3 py-2 font-normal">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {baris.slice(1, 11).map((r, i) => (
                    <tr key={i} className="border-b border-garis last:border-0">
                      {r.map((c, j) => (
                        <td key={j} className={`whitespace-nowrap px-3 py-1.5 ${String(baris[0][j]).startsWith("KODE LOKASI") ? "font-mono" : ""} text-teks`}>
                          {c ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {sh.sampel.length > 10 && (
              <p className="text-xs text-teks-redup">
                Pratinjau 10 baris pertama. File Excel berisi semua {angka(sh.sampel.length)} baris.
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
