"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { kotakError, tombolKedua } from "@/components/ui";
import { pesanErrorAksi } from "@/lib/aksi";
import { labelTabung } from "@/lib/idTabung";
import { parseKodeLokasi } from "@/lib/lokasi";
import type { Posisi } from "@/lib/penempatan";
import { urlDariLokasi } from "@/lib/peta";
import { labelRak, rakMilik } from "@/lib/rak";
import { createClient } from "@/lib/supabase/client";
import { PER_HALAMAN, type DataRak, type TabungPindah } from "./muatRak";

const angka = (n: number) => n.toLocaleString("id-ID");

type Props = {
  data: DataRak;
  /** id tabung → well tujuan yang disarankan */
  saran: Map<string, Posisi>;
  saatBerubah: () => void;
  saatHalaman: (halaman: number) => void;
};

/** Tabung yang berada di rak penyakit lain. Tabung dipindah dulu secara fisik, baru dicatat di sini. */
export function PerluDipindah({ data, saran, saatBerubah, saatHalaman }: Props) {
  const [catatan, setCatatan] = useState("Penataan ulang rak");
  const [proses, setProses] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const { pindah, totalPindah, halaman } = data;

  async function catat(t: TabungPindah, tujuan: Posisi) {
    if (proses) return;
    setProses(t.id);
    setError(null);
    setPesan(null);
    const { error: err } = await createClient().rpc("pindah_tabung", {
      p_id: t.id,
      p_box_id: tujuan.box_id,
      p_well: tujuan.well,
      p_catatan: catatan.trim(),
    });
    setProses(null);
    if (err) setError(pesanErrorAksi(err.message));
    else setPesan(`Tercatat: ${t.no_sampel}/${t.tahun} ${labelTabung(t)} dari ${t.kode_lokasi} ke ${tujuan.kode_lokasi}.`);
    saatBerubah();
  }

  function keterangan(t: TabungPindah) {
    if (t.status === "DIPINJAM") return "Sedang dipinjam";
    const milik = rakMilik(data.rak, t.penyakit_kode);
    return milik.length === 0 ? "Penyakit ini belum punya rak" : `${labelRak(milik)} penuh`;
  }

  return (
    <section id="perlu-dipindah" className="space-y-4">
      <div>
        <h2 className="font-semibold text-teks">
          Perlu dipindah <span className="font-normal text-teks-redup">({angka(totalPindah)} tabung)</span>
        </h2>
        {totalPindah > 0 && (
          <p className="mt-1 max-w-2xl text-sm text-teks-redup">
            Pindahkan tabungnya di freezer dulu, lalu tekan Catat pindah. Posisi baru tertera di kolom Pindah ke.
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className={kotakError}>
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
      <p role="status" className="flex min-h-5 items-start gap-2 text-sm text-teks">
        {pesan && (
          <>
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
            {pesan}
          </>
        )}
      </p>

      {totalPindah === 0 ? (
        <p className="rounded-xl border border-dashed border-garis-kuat px-5 py-8 text-center text-sm text-teks-redup">
          Semua tabung sudah berada di rak penyakitnya.
        </p>
      ) : (
        <>
          <label className="block max-w-md text-sm text-teks-redup">
            Catatan untuk setiap pemindahan
            <input
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              aria-invalid={!catatan.trim()}
              className="mt-1 w-full rounded-lg border border-garis-kuat bg-permukaan px-3 py-2 text-teks outline-none focus:border-accent"
            />
            {!catatan.trim() && <span className="mt-1 block text-xs text-bahaya">Catatan wajib diisi.</span>}
          </label>

          <div className="relative overflow-x-auto rounded-xl border border-garis">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-teks-redup">
                <tr className="border-b border-garis">
                  <th className="px-4 py-2.5 font-normal">Sampel</th>
                  <th className="px-4 py-2.5 font-normal">Penyakit</th>
                  <th className="px-4 py-2.5 font-normal">Posisi sekarang</th>
                  <th className="px-4 py-2.5 font-normal">Pindah ke</th>
                  <th className="px-4 py-2.5 font-normal">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pindah.map((t) => {
                  const tujuan = saran.get(t.id);
                  const lokasi = t.kode_lokasi ? parseKodeLokasi(t.kode_lokasi) : null;
                  const sebutan = `${t.no_sampel}/${t.tahun} ${labelTabung(t)}`;
                  return (
                    <tr key={t.id} className="border-b border-garis last:border-0">
                      <td className="px-4 py-2.5 text-teks">{sebutan}</td>
                      <td className="px-4 py-2.5 text-teks-redup">{t.penyakit}</td>
                      <td className="px-4 py-2.5 font-mono text-teks-redup">{t.kode_lokasi}</td>
                      <td className="px-4 py-2.5">
                        {tujuan ? (
                          <span className="font-mono font-medium text-teks">{tujuan.kode_lokasi}</span>
                        ) : (
                          <span className="text-teks-redup">{keterangan(t)}</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        {t.status !== "DIPINJAM" && (
                          <div className="flex items-center justify-end gap-4">
                            {lokasi && rakMilik(data.rak, t.penyakit_kode).length > 0 && (
                              <Link
                                href={`${urlDariLokasi(lokasi)}&pindah=1`}
                                className="whitespace-nowrap text-teks underline underline-offset-2"
                              >
                                Pilih well lain<span className="sr-only"> untuk {sebutan}</span>
                              </Link>
                            )}
                            {tujuan && (
                              <button
                                type="button"
                                onClick={() => catat(t, tujuan)}
                                disabled={proses !== null || !catatan.trim()}
                                className={`${tombolKedua} whitespace-nowrap`}
                              >
                                {proses === t.id && <Loader2 className="size-4 animate-spin" aria-hidden />}
                                Catat pindah<span className="sr-only"> {sebutan}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPindah > PER_HALAMAN && (
            <nav className="flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Halaman">
              <p className="text-teks-redup">
                Menampilkan {angka((halaman - 1) * PER_HALAMAN + 1)}–
                {angka((halaman - 1) * PER_HALAMAN + pindah.length)} dari {angka(totalPindah)}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => saatHalaman(halaman - 1)}
                  disabled={halaman === 1}
                  className={tombolKedua}
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => saatHalaman(halaman + 1)}
                  disabled={halaman * PER_HALAMAN >= totalPindah}
                  className={tombolKedua}
                >
                  Berikutnya
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
