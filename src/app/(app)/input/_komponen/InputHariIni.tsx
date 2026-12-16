"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Printer } from "lucide-react";
import { kotakError, tombolKedua } from "@/components/ui";
import { labelTabung } from "@/lib/idTabung";
import { pesanErrorInput, tanggalWib } from "@/lib/koreksi";
import { MAKS_SAMPEL_LABEL } from "@/lib/label";
import { createClient } from "@/lib/supabase/client";
import type { JenisTabung } from "@/types/database";

const BATAS = 100;

type Baris = {
  id: string;
  no_sampel: string;
  tahun: number;
  penyakit: { nama: string };
  tabung: { id: string; jenis: JenisTabung; urutan: number; kode_lokasi: string | null }[];
};

async function muat(idSaya: string): Promise<{ baris: Baris[]; total: number }> {
  const supabase = createClient();
  const { data, count, error } = await supabase
    .from("sampel")
    .select("id, no_sampel, tahun, penyakit(nama)", { count: "exact" })
    .eq("sumber", "MANUAL")
    .eq("dibuat_oleh", idSaya)
    .gte("created_at", `${tanggalWib(new Date())}T00:00:00+07:00`)
    .order("created_at", { ascending: false })
    .limit(BATAS);
  if (error) throw error;
  if (data.length === 0) return { baris: [], total: 0 };

  const tabung = await supabase
    .from("v_tabung")
    .select("id, sampel_id, jenis, urutan, kode_lokasi")
    .in("sampel_id", data.map((s) => s.id))
    .order("kode_lokasi");
  if (tabung.error) throw tabung.error;
  return {
    total: count ?? data.length,
    baris: data.map((s) => ({ ...s, tabung: tabung.data.filter((t) => t.sampel_id === s.id) })),
  };
}

type Props = {
  idSaya: string;
  /** Berubah setiap kali ada input baru. */
  versi: number;
  /** Id sampel yang labelnya akan dicetak. */
  dicentang: Set<string>;
  saatCentang: (s: Set<string>) => void;
};

/** Input manual milik pengguna pada hari ini (WIB), yaitu yang masih bisa dikoreksi sendiri. */
export function InputHariIni({ idSaya, versi, dicentang, saatCentang }: Props) {
  const [data, setData] = useState<{ baris: Baris[]; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    muat(idSaya).then(
      (d) => {
        if (batal) return;
        setData(d);
        setError(null);
      },
      (e) => !batal && setError(pesanErrorInput((e as { message?: string }).message).teks),
    );
    return () => {
      batal = true;
    };
  }, [idSaya, versi]);

  const ubahCentang = (id: string[], pilih: boolean) => {
    const s = new Set(dicentang);
    for (const x of id) if (pilih) s.add(x);
    else s.delete(x);
    saatCentang(s);
  };

  const cetak = () => {
    const id = [...dicentang].slice(0, MAKS_SAMPEL_LABEL);
    window.open(`/label?sampel=${id.join(",")}`, "_blank", "noopener");
    ubahCentang(id, false); // supaya label yang sama tidak tercetak dua kali
  };

  const baris = data?.baris ?? [];
  const semua = baris.length > 0 && baris.every((b) => dicentang.has(b.id));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold text-teks">
          Input Anda hari ini {data && <span className="font-normal text-teks-redup">({data.total} sampel)</span>}
        </h2>
        <button type="button" onClick={cetak} disabled={dicentang.size === 0} className={tombolKedua}>
          <Printer className="size-4" aria-hidden />
          Cetak label ({Math.min(dicentang.size, MAKS_SAMPEL_LABEL)} sampel)
        </button>
      </div>

      {dicentang.size > MAKS_SAMPEL_LABEL && (
        <p className="text-sm text-teks-redup">
          Sekali cetak paling banyak {MAKS_SAMPEL_LABEL} sampel. Sisanya tetap tercentang untuk cetak berikutnya.
        </p>
      )}
      {error && (
        <p role="alert" className={kotakError}>
          Daftar gagal dimuat. {error}
        </p>
      )}

      {data && baris.length === 0 ? (
        <p className="rounded-xl border border-dashed border-garis-kuat px-5 py-8 text-center text-sm text-teks-redup">
          Belum ada input hari ini. Sampel yang Anda simpan muncul di sini.
        </p>
      ) : (
        baris.length > 0 && (
          <div className="relative overflow-x-auto rounded-xl border border-garis">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="text-teks-redup">
                <tr className="border-b border-garis">
                  <th className="w-10 px-4 py-2.5">
                    <input
                      type="checkbox"
                      checked={semua}
                      onChange={(e) => ubahCentang(baris.map((b) => b.id), e.target.checked)}
                      aria-label="Pilih semua untuk cetak label"
                      className="size-4 accent-accent"
                    />
                  </th>
                  <th className="px-4 py-2.5 font-normal">Sampel</th>
                  <th className="px-4 py-2.5 font-normal">Tabung dan posisi</th>
                  <th className="px-4 py-2.5 font-normal">
                    <span className="sr-only">Koreksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {baris.map((b) => (
                  <tr key={b.id} className="border-b border-garis align-top last:border-0">
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={dicentang.has(b.id)}
                        onChange={(e) => ubahCentang([b.id], e.target.checked)}
                        aria-label={`Cetak label sampel ${b.no_sampel}`}
                        className="size-4 accent-accent"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-teks">
                      {b.no_sampel}/{b.tahun}
                      <span className="block text-xs text-teks-redup">{b.penyakit.nama}</span>
                    </td>
                    <td className="px-4 py-2.5 text-teks-redup">
                      {b.tabung.map((t) => (
                        <span key={t.id} className="block">
                          {labelTabung(t)} <span className="font-mono text-teks">{t.kode_lokasi ?? "-"}</span>
                        </span>
                      ))}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Link href={`/input/${b.id}`} className="text-teks underline underline-offset-2">
                        Koreksi<span className="sr-only"> sampel {b.no_sampel}</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
      {data && data.total > baris.length && (
        <p className="text-xs text-teks-redup">
          Menampilkan {baris.length} input terbaru dari {data.total}.
        </p>
      )}
    </section>
  );
}
