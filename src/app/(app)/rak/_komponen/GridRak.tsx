"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { kotakError, tombolKedua, tombolUtama } from "@/components/ui";
import { pesanErrorAksi } from "@/lib/aksi";
import { STRUKTUR } from "@/lib/lokasi";
import { jumlahAkanPindah, type IsiRak } from "@/lib/rak";
import { createClient } from "@/lib/supabase/client";
import type { PenyakitRak } from "./muatRak";

const angka = (n: number) => n.toLocaleString("id-ID");
// Shelf 5 di atas, sama seperti freezer aslinya.
const SHELF = Array.from({ length: STRUKTUR.shelf }, (_, i) => STRUKTUR.shelf - i);

type Props = { isi: IsiRak[]; penyakit: PenyakitRak[]; saatBerubah: () => void };

export function GridRak({ isi, penyakit, saatBerubah }: Props) {
  /** Perubahan yang menunggu konfirmasi atau sedang disimpan. */
  const [usulan, setUsulan] = useState<{ shelf: number; rak: number; kode: string | null } | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const nama = (kode: string | null) => penyakit.find((p) => p.kode === kode)?.nama ?? "Kosong";

  async function simpan(r: IsiRak, kode: string | null) {
    setUsulan({ shelf: r.shelf, rak: r.rak, kode });
    setMenyimpan(true);
    setError(null);
    setPesan(null);
    const { error: err } = await createClient().rpc("atur_rak", {
      p_shelf: r.shelf,
      p_rak: r.rak,
      p_penyakit_kode: kode,
    });
    setMenyimpan(false);
    setUsulan(null);
    if (err) setError(pesanErrorAksi(err.message));
    else setPesan(`Shelf ${r.shelf} Rak ${r.rak} sekarang: ${nama(kode)}.`);
    saatBerubah();
  }

  function pilih(r: IsiRak, kode: string | null) {
    setError(null);
    setPesan(null);
    if (kode === r.penyakit_kode) setUsulan(null);
    else if (jumlahAkanPindah(r, kode) > 0) setUsulan({ shelf: r.shelf, rak: r.rak, kode });
    else simpan(r, kode);
  }

  return (
    <section className="space-y-4">
      <h2 className="font-semibold text-teks">Pembagian rak</h2>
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

      <div className="space-y-5">
        {SHELF.map((shelf) => (
          <div key={shelf} className="grid gap-3 lg:grid-cols-[5rem_minmax(0,1fr)]">
            <h3 className="text-sm font-medium text-teks lg:pt-3">
              Shelf {shelf}
              {shelf === 1 && <span className="ml-2 font-normal text-teks-redup lg:ml-0 lg:block">paling bawah</span>}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {isi
                .filter((r) => r.shelf === shelf)
                .map((r) => {
                  const u = usulan?.shelf === r.shelf && usulan.rak === r.rak ? usulan : null;
                  const kode = u ? u.kode : r.penyakit_kode;
                  const tabung = jumlahAkanPindah(r, null);
                  const salah = jumlahAkanPindah(r, r.penyakit_kode);
                  return (
                    <div key={r.rak} className="space-y-2 rounded-xl border border-garis p-3 text-sm">
                      <label className="block text-teks-redup">
                        <span className="sr-only">Penyakit Shelf {shelf} </span>Rak {r.rak}
                        <select
                          value={kode ?? ""}
                          disabled={menyimpan}
                          onChange={(e) => pilih(r, e.target.value || null)}
                          className="mt-1 w-full rounded-lg border border-garis-kuat bg-permukaan px-2.5 py-2 text-teks outline-none focus:border-accent disabled:opacity-50"
                        >
                          <option value="">Kosong</option>
                          {penyakit.map((p) => (
                            <option key={p.kode} value={p.kode} disabled={p.wajib_shelf_bawah && shelf !== 1}>
                              {p.nama}
                              {p.wajib_shelf_bawah && shelf !== 1 ? " (hanya Shelf 1)" : ""}
                            </option>
                          ))}
                        </select>
                      </label>
                      <p className="text-xs text-teks-redup">
                        {angka(tabung)} tabung{r.data_lama > 0 && `, ${angka(r.data_lama)} data lama`}
                        {salah > 0 && <span className="block text-bahaya">{angka(salah)} perlu dipindah</span>}
                      </p>
                      {u && menyimpan && (
                        <p className="flex items-center gap-2 text-xs text-teks-redup">
                          <Loader2 className="size-3.5 animate-spin" aria-hidden />
                          Menyimpan
                        </p>
                      )}
                      {u && !menyimpan && (
                        <div role="alert" className="space-y-2">
                          <p className="text-teks">
                            {angka(jumlahAkanPindah(r, u.kode))} tabung di rak ini akan masuk daftar perlu dipindah.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => simpan(r, u.kode)} className={tombolUtama}>
                              Ubah rak
                            </button>
                            <button type="button" onClick={() => setUsulan(null)} className={tombolKedua}>
                              Batal
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
