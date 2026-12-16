"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ClipboardPaste, Loader2, ScanLine, X } from "lucide-react";
import { DialogKonfirmasi } from "@/components/DialogKonfirmasi";
import { kotakError, tombolBahaya, tombolKedua, tombolUtama } from "@/components/ui";
import {
  aksiTersedia,
  catatanWajib,
  HASIL_AKSI,
  LABEL_AKSI,
  LABEL_STATUS,
  pesanErrorAksi,
  PETUNJUK_CATATAN,
  type AksiPetugas,
} from "@/lib/aksi";
import { formatIdTabung, LABEL_JENIS } from "@/lib/idTabung";
import { parseKodeLokasi } from "@/lib/lokasi";
import {
  bagiMenurutAksi,
  cocokkanKode,
  gabungDaftar,
  KOLOM_TABUNG_MASSAL,
  kunciKueri,
  pisahKode,
  terapkanAksi,
  type TabungMassal,
} from "@/lib/mutasiMassal";
import { perluPeringatan, urlDariLokasi } from "@/lib/peta";
import { createClient } from "@/lib/supabase/client";
import type { Peran } from "@/types/database";
import { PilihBatch } from "./PilihBatch";

type AksiMassal = Exclude<AksiPetugas, "PINDAH">;
const AKSI_MASSAL: AksiMassal[] = ["SIMPAN", "PINJAM", "KEMBALI", "DISTRIBUSI", "MUSNAH"];

const angka = (n: number) => n.toLocaleString("id-ID");

function pesanKoneksi(e: unknown) {
  return pesanErrorAksi(e instanceof Error ? e.message : undefined);
}

export function MutasiMassal({ peran }: { peran: Peran }) {
  const scan = useRef<HTMLInputElement>(null);
  const [kodeScan, setKodeScan] = useState("");
  const [tempel, setTempel] = useState<string | null>(null);
  const [daftar, setDaftar] = useState<TabungMassal[]>([]);
  const [tidakDitemukan, setTidakDitemukan] = useState<string[]>([]);
  const [aksi, setAksi] = useState<AksiMassal | null>(null);
  const [dialog, setDialog] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const bolehAksi = AKSI_MASSAL.filter((a) => a !== "MUSNAH" || peran === "admin");
  const bagian = useMemo(() => (aksi ? bagiMenurutAksi(daftar, aksi, peran) : null), [daftar, aksi, peran]);
  const tidakBisa = new Map(bagian?.tidakBisa.map((x) => [x.tabung.id, x.alasan]));

  async function tambahKode(kode: string[]) {
    if (kode.length === 0) return;
    setMemuat(true);
    setError(null);
    setPesan(null);
    try {
      const supabase = createClient();
      const { kodeLokasi, nomor } = kunciKueri(kode);
      const [a, b] = await Promise.all([
        kodeLokasi.length
          ? supabase.from("v_tabung").select(KOLOM_TABUNG_MASSAL).in("kode_lokasi", kodeLokasi)
          : Promise.resolve({ data: [], error: null }),
        nomor.length
          ? supabase.from("v_tabung").select(KOLOM_TABUNG_MASSAL).in("no_sampel", nomor).limit(1000)
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (a.error || b.error) throw a.error ?? b.error;
      const hasil = cocokkanKode(kode, [...(a.data ?? []), ...(b.data ?? [])] as TabungMassal[]);
      setDaftar((lama) => gabungDaftar(lama, hasil.tabung));
      setTidakDitemukan((lama) => [...new Set([...lama, ...hasil.tidakDitemukan])]);
    } catch (e) {
      setError(pesanKoneksi(e));
    } finally {
      setMemuat(false);
      scan.current?.focus();
    }
  }

  async function ambilBatch(waktu: string) {
    setMemuat(true);
    setError(null);
    setPesan(null);
    try {
      const { data, error: err } = await createClient().rpc("tabung_batch_import", { p_waktu: waktu });
      if (err) throw err;
      const semua = (data as TabungMassal[] | null) ?? [];
      const menunggu = semua.filter((t) => t.status === "MENUNGGU");
      setDaftar((lama) => gabungDaftar(lama, menunggu));
      if (menunggu.length === 0) setPesan("Semua tabung di batch itu sudah dikonfirmasi.");
      else if (!aksi && peran !== "viewer") setAksi("SIMPAN");
    } catch (e) {
      setError(pesanKoneksi(e));
    } finally {
      setMemuat(false);
    }
  }

  /** Memuat ulang status semua tabung di daftar dari database. */
  async function muatUlang() {
    const nomor = [...new Set(daftar.map((t) => t.no_sampel))];
    if (nomor.length === 0) return;
    const { data } = await createClient().from("v_tabung").select(KOLOM_TABUNG_MASSAL).in("no_sampel", nomor).limit(5000);
    const baru = new Map(((data ?? []) as TabungMassal[]).map((t) => [t.id, t]));
    setDaftar((lama) => lama.map((t) => baru.get(t.id) ?? t));
  }

  async function jalankan(catatan: string): Promise<string | null> {
    if (!aksi || !bagian) return null;
    const ids = bagian.bisa.map((t) => t.id);
    try {
      const { error: err } = await createClient().rpc("aksi_tabung", {
        p_ids: ids,
        p_aksi: aksi,
        p_catatan: catatan || null,
      });
      if (err) {
        await muatUlang();
        return pesanErrorAksi(err.message);
      }
    } catch (e) {
      return pesanKoneksi(e);
    }
    const diproses = new Set(ids);
    setDaftar((lama) => lama.map((t) => (diproses.has(t.id) ? terapkanAksi(t, aksi) : t)));
    setDialog(false);
    setPesan(`${HASIL_AKSI[aksi]}: ${angka(ids.length)} tabung.`);
    return null;
  }

  const kirimScan = (e: FormEvent) => {
    e.preventDefault();
    const kode = pisahKode(kodeScan);
    setKodeScan("");
    void tambahKode(kode);
  };

  return (
    <div className="space-y-8">
      {/* Masukan */}
      <section className="space-y-3">
        <form onSubmit={kirimScan} className="flex max-w-xl gap-2">
          <div className="relative flex-1">
            <ScanLine className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-teks-redup" aria-hidden />
            <label htmlFor="scan-mutasi" className="sr-only">
              Scan barcode atau ketik kode
            </label>
            <input
              ref={scan}
              id="scan-mutasi"
              value={kodeScan}
              onChange={(e) => setKodeScan(e.target.value)}
              autoFocus
              autoComplete="off"
              spellCheck={false}
              placeholder="Scan barcode, kode lokasi, atau nomor sampel, lalu Enter"
              className="w-full rounded-lg border border-garis-kuat bg-permukaan py-2.5 pl-9 pr-3 text-teks outline-none placeholder:text-teks-redup focus:border-accent"
            />
          </div>
          <button type="submit" disabled={memuat || !kodeScan.trim()} className={tombolKedua}>
            {memuat ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            Tambah
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setTempel(tempel === null ? "" : null)} className={tombolKedua}>
            <ClipboardPaste className="size-4" aria-hidden />
            Tempel banyak kode
          </button>
          <PilihBatch saatPilih={ambilBatch} sibuk={memuat} />
        </div>

        {tempel !== null && (
          <div className="max-w-xl space-y-2">
            <label htmlFor="tempel-kode" className="block text-sm text-teks-redup">
              Satu kode per baris, atau dipisah koma/spasi.
            </label>
            <textarea
              id="tempel-kode"
              value={tempel}
              onChange={(e) => setTempel(e.target.value)}
              rows={5}
              className="w-full rounded-lg border border-garis-kuat bg-permukaan px-3.5 py-2.5 font-mono text-sm text-teks outline-none focus:border-accent"
            />
            <button
              type="button"
              disabled={memuat || !tempel.trim()}
              onClick={() => {
                const kode = pisahKode(tempel);
                setTempel(null);
                void tambahKode(kode);
              }}
              className={tombolKedua}
            >
              Tambahkan {pisahKode(tempel).length || ""} kode
            </button>
          </div>
        )}

        {tidakDitemukan.length > 0 && (
          <div className="flex max-w-xl items-start justify-between gap-3 rounded-lg border border-garis-kuat px-3.5 py-3 text-sm">
            <p className="text-teks-redup">
              Tidak ditemukan atau well kosong/data lama:{" "}
              <span className="font-mono text-teks">{tidakDitemukan.join(", ")}</span>
            </p>
            <button type="button" onClick={() => setTidakDitemukan([])} aria-label="Tutup" className="text-teks-redup hover:text-teks">
              <X className="size-4" aria-hidden />
            </button>
          </div>
        )}

        {error && (
          <p role="alert" className={`${kotakError} max-w-xl`}>
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}
      </section>

      {daftar.length === 0 ? (
        <p className="rounded-xl border border-dashed border-garis-kuat px-5 py-10 text-center text-teks-redup">
          Daftar masih kosong. Scan label tabung, tempel daftar kode, atau ambil satu batch import.
        </p>
      ) : (
        <>
          {/* Aksi */}
          {bolehAksi.length > 0 && peran !== "viewer" && (
            <section className="space-y-3">
              <h2 className="font-semibold text-teks">Aksi untuk daftar ini</h2>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih aksi">
                {bolehAksi.map((a) => (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={aksi === a}
                    onClick={() => {
                      setAksi(a);
                      setPesan(null);
                    }}
                    className={`rounded-lg px-3.5 py-2 text-sm transition-colors ${
                      aksi === a ? "bg-accent font-semibold text-navy" : "border border-garis-kuat text-teks-redup hover:text-teks"
                    }`}
                  >
                    {LABEL_AKSI[a]}
                  </button>
                ))}
              </div>
              {aksi && bagian && (
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    disabled={bagian.bisa.length === 0}
                    onClick={() => setDialog(true)}
                    className={
                      aksi === "MUSNAH"
                        ? tombolBahaya
                        : tombolUtama
                    }
                  >
                    {LABEL_AKSI[aksi]} {angka(bagian.bisa.length)} tabung
                  </button>
                  {bagian.tidakBisa.length > 0 && (
                    <p className="text-sm text-teks-redup">
                      {angka(bagian.tidakBisa.length)} tabung dilewati karena statusnya tidak sesuai.
                    </p>
                  )}
                </div>
              )}
            </section>
          )}

          {pesan && (
            <p role="status" className="flex items-start gap-2 text-sm text-teks">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              {pesan}
            </p>
          )}

          {/* Daftar */}
          <section>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="font-semibold text-teks">
                Daftar tabung <span className="font-normal text-teks-redup">({angka(daftar.length)})</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setDaftar([]);
                  setTidakDitemukan([]);
                  setPesan(null);
                }}
                className="text-sm text-teks-redup underline-offset-2 hover:text-teks hover:underline"
              >
                Kosongkan daftar
              </button>
            </div>
            <div className="max-h-[32rem] overflow-auto rounded-xl border border-garis">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="sticky top-0 z-10 bg-permukaan text-teks-redup">
                  <tr className="border-b border-garis">
                    <th className="px-4 py-2.5 font-normal">Lokasi</th>
                    <th className="px-4 py-2.5 font-normal">Sampel</th>
                    <th className="px-4 py-2.5 font-normal">Penyakit</th>
                    <th className="px-4 py-2.5 font-normal">Status</th>
                    <th className="px-4 py-2.5 text-right font-normal">Beku-cair</th>
                    <th className="px-4 py-2.5 font-normal">
                      <span className="sr-only">Tindakan</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {daftar.map((t) => {
                    const alasan = tidakBisa.get(t.id);
                    const lokasi = t.kode_lokasi ? parseKodeLokasi(t.kode_lokasi) : null;
                    const bisaPindah = aksiTersedia(t.status, peran).includes("PINDAH");
                    return (
                      <tr key={t.id} className={`border-b border-garis last:border-0 ${alasan ? "opacity-45" : ""}`}>
                        <td className="px-4 py-2.5 font-mono text-teks">{t.kode_lokasi ?? "-"}</td>
                        <td className="px-4 py-2.5">
                          <span className="text-teks">
                            {t.no_sampel}/{t.tahun} {LABEL_JENIS[t.jenis]}
                          </span>
                          <span className="block font-mono text-xs text-teks-redup">{formatIdTabung(t)}</span>
                        </td>
                        <td className="px-4 py-2.5 text-teks-redup">{t.penyakit}</td>
                        <td className="px-4 py-2.5">
                          <span className="text-teks">{LABEL_STATUS[t.status]}</span>
                          {alasan && <span className="block text-xs text-teks-redup">Dilewati</span>}
                        </td>
                        <td
                          className={`px-4 py-2.5 text-right tabular-nums ${
                            perluPeringatan(t.beku_cair) ? "font-semibold text-bahaya" : "text-teks-redup"
                          }`}
                        >
                          {t.beku_cair}×
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center justify-end gap-3">
                            {lokasi && bisaPindah && (
                              <Link
                                href={`${urlDariLokasi(lokasi)}&pindah=1`}
                                className="text-sm text-teks-redup underline-offset-2 hover:text-teks hover:underline"
                              >
                                Pindah di peta
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={() => setDaftar((lama) => lama.filter((x) => x.id !== t.id))}
                              aria-label={`Hapus ${formatIdTabung(t)} dari daftar`}
                              className="rounded p-1 text-teks-redup hover:bg-sorot hover:text-teks"
                            >
                              <X className="size-4" aria-hidden />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {dialog && aksi && bagian && (
        <DialogKonfirmasi
          judul={`${LABEL_AKSI[aksi]} ${angka(bagian.bisa.length)} tabung?`}
          isi={
            <>
              {angka(bagian.bisa.length)} tabung akan diproses sekaligus.
              {bagian.tidakBisa.length > 0 && ` ${angka(bagian.tidakBisa.length)} tabung lain dilewati.`}
              {aksi === "PINJAM" && " Jumlah beku-cair tiap tabung bertambah satu."}
              {aksi === "MUSNAH" && " Tindakan ini tidak bisa dibatalkan."}
            </>
          }
          labelTombol={LABEL_AKSI[aksi]}
          petunjukCatatan={PETUNJUK_CATATAN[aksi]}
          catatanWajib={catatanWajib(aksi)}
          bahaya={aksi === "MUSNAH"}
          saatKonfirmasi={jalankan}
          saatTutup={() => setDialog(false)}
        />
      )}
    </div>
  );
}
