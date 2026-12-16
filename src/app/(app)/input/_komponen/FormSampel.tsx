"use client";

import { useRef, useState, type FormEvent } from "react";
import { AlertCircle, Loader2, Plus, Wand2 } from "lucide-react";
import { kotakError, tombolKedua, tombolUtama } from "@/components/ui";
import { NAMA_BULAN } from "@/lib/bulan";
import { normalisasiNomor } from "@/lib/excel/parser";
import { URUTAN_JENIS } from "@/lib/idTabung";
import {
  isiOtomatis,
  PEMERIKSAAN_BAWAAN,
  sarankanPosisi,
  susunPayload,
  type BarisTabung,
  type FormInput,
  type Konteks,
  type PayloadInput,
} from "@/lib/inputManual";
import { createClient } from "@/lib/supabase/client";
import { BarisPosisi } from "./BarisPosisi";
import { gayaKolom } from "./gaya";
import type { PilihanPenyakit } from "./muatKonteks";

/** `konteks` diisi bila keadaan freezer dimuat ulang. */
export type HasilSimpan = { ok: true; konteks?: Konteks } | { ok: false; pesan: string; konteks?: Konteks };

type Props = {
  awal: FormInput;
  konteksAwal: Konteks;
  penyakit: PilihanPenyakit[];
  /** "baru": setelah simpan, form siap untuk sampel berikutnya. */
  mode: "baru" | "koreksi";
  /** Id tabung yang jenis dan posisinya tidak bisa dikoreksi. */
  terkunci?: Set<string>;
  saatSimpan: (data: PayloadInput, tahun: number) => Promise<HasilSimpan>;
};

const TANPA_KUNCI = new Set<string>();

export function FormSampel({ awal, konteksAwal, penyakit, mode, terkunci = TANPA_KUNCI, saatSimpan }: Props) {
  const [form, setForm] = useState(awal);
  const [tahunTeks, setTahunTeks] = useState(String(awal.tahun));
  const [konteks, setKonteks] = useState(konteksAwal);
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ganda, setGanda] = useState<string | null>(null);
  /** Posisi terakhir yang disimpan; saran berikutnya melanjutkan dari sini. */
  const [terakhir, setTerakhir] = useState<{ penyakit: string; posisi: string } | null>(null);
  // Ref, bukan state: Enter kedua bisa datang sebelum React merender ulang.
  const sibuk = useRef(false);
  const nomor = useRef<HTMLInputElement>(null);
  const hitung = useRef(0);
  const kunciBaru = () => `baru-${++hitung.current}`;

  // Next menyimpan halaman ini saat pengguna membuka menu lain. Saat kembali, isi freezer dimuat
  // ulang: pakai yang baru dan hitung lagi posisi saran, tanpa menghapus isian petugas.
  const [konteksDimuat, setKonteksDimuat] = useState(konteksAwal);
  if (konteksAwal !== konteksDimuat) {
    setKonteksDimuat(konteksAwal);
    setKonteks(konteksAwal);
    const mulai = terakhir?.penyakit === form.penyakit_kode ? terakhir.posisi : null;
    setForm({ ...form, tabung: isiOtomatis(form.tabung, form.penyakit_kode, konteksAwal, mulai) });
  }

  const ubah = (u: Partial<FormInput>) => setForm((f) => ({ ...f, ...u }));
  const ubahBaris = (kunci: string, u: Partial<BarisTabung>) =>
    setForm((f) => ({ ...f, tabung: f.tabung.map((b) => (b.kunci === kunci ? { ...b, ...u } : b)) }));
  const setelah = (kode: string) => (terakhir?.penyakit === kode ? terakhir.posisi : null);

  const gantiPenyakit = (kode: string) =>
    setForm((f) => ({
      ...f,
      penyakit_kode: kode,
      // Isian bawaan ikut berganti, kecuali petugas sudah mengubahnya.
      jenis_pemeriksaan:
        f.jenis_pemeriksaan === (PEMERIKSAAN_BAWAAN[f.penyakit_kode] ?? "")
          ? (PEMERIKSAAN_BAWAAN[kode] ?? "")
          : f.jenis_pemeriksaan,
      tabung: isiOtomatis(f.tabung, kode, konteks, setelah(kode)),
    }));

  const tambahTabung = () => {
    const dipakai = new Set(form.tabung.map((b) => b.jenis));
    const jenis = URUTAN_JENIS.find((j) => j !== "SLIDE" && !dipakai.has(j)) ?? "ALIQUOT";
    const posisiLain = form.tabung.map((b) => b.posisi);
    const saran = form.penyakit_kode
      ? sarankanPosisi(1, form.penyakit_kode, konteks, posisiLain.at(-1) || setelah(form.penyakit_kode), posisiLain)
      : null;
    const baris: BarisTabung = { kunci: kunciBaru(), id: null, jenis, posisi: saran?.[0] ?? "", dari: "", otomatis: true };
    ubah({ tabung: [...form.tabung, baris] });
  };

  const isiUlangSemua = () =>
    setForm((f) => ({
      ...f,
      tabung: isiOtomatis(
        f.tabung.map((b) => ({ ...b, otomatis: true })),
        f.penyakit_kode,
        konteks,
        setelah(f.penyakit_kode),
      ),
    }));

  const kunciNomor = `${normalisasiNomor(form.no_sampel).nomor ?? ""}/${form.tahun}`;
  const nomorAsal = `${awal.no_sampel}/${awal.tahun}`;

  async function cekGanda() {
    const no = normalisasiNomor(form.no_sampel).nomor;
    if (!no || (mode === "koreksi" && kunciNomor === nomorAsal) || !Number.isInteger(form.tahun)) return;
    const { data } = await createClient().rpc("cek_duplikat", { p_tahun: form.tahun, p_nomor: [no] });
    setGanda(data?.length ? kunciNomor : null); // gagal memeriksa bukan masalah: database memeriksa lagi saat simpan
  }

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (sibuk.current) return;
    const susunan = susunPayload(form, konteks);
    if (!susunan.ok) {
      setError(susunan.pesan);
      return;
    }
    sibuk.current = true;
    setMenyimpan(true);
    setError(null);
    const hasil = await saatSimpan(susunan.data, form.tahun);
    sibuk.current = false;
    setMenyimpan(false);

    const baru = hasil.konteks ?? konteks;
    setKonteks(baru);
    if (!hasil.ok) {
      setError(hasil.pesan);
      // Posisi yang diketik petugas dibiarkan; hanya saran aplikasi yang dihitung ulang.
      if (hasil.konteks) ubah({ tabung: isiOtomatis(form.tabung, form.penyakit_kode, baru, setelah(form.penyakit_kode)) });
      return;
    }
    if (mode === "koreksi") return;

    const posisiTerakhir = form.tabung.at(-1)!.posisi;
    setTerakhir({ penyakit: form.penyakit_kode, posisi: posisiTerakhir });
    setGanda(null);
    setForm((f) => ({
      ...f,
      no_sampel: "",
      hasil: "",
      subtipe: "",
      tabung: isiOtomatis(
        f.tabung.map((b) => ({ ...b, kunci: kunciBaru(), dari: "", otomatis: true })),
        f.penyakit_kode,
        baru,
        posisiTerakhir,
      ),
    }));
    nomor.current?.focus();
  }

  const bulanLain = form.bulan_terima && !(NAMA_BULAN as readonly string[]).includes(form.bulan_terima);

  return (
    <form onSubmit={kirim} noValidate className="space-y-6 rounded-xl border border-garis p-5">
      <div className="grid gap-4 sm:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1fr)]">
        <label className="text-sm text-teks-redup">
          Tahun
          <input
            inputMode="numeric"
            value={tahunTeks}
            onChange={(e) => {
              setTahunTeks(e.target.value);
              ubah({ tahun: /^\d{4}$/.test(e.target.value.trim()) ? Number(e.target.value) : NaN });
            }}
            onBlur={cekGanda}
            className={gayaKolom}
          />
        </label>
        <label className="text-sm text-teks-redup">
          Penyakit
          <select value={form.penyakit_kode} onChange={(e) => gantiPenyakit(e.target.value)} className={gayaKolom}>
            <option value="">Pilih penyakit</option>
            {penyakit.map((p) => (
              <option key={p.kode} value={p.kode}>
                {p.nama}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-teks-redup">
          Bulan terima (opsional)
          <select value={form.bulan_terima} onChange={(e) => ubah({ bulan_terima: e.target.value })} className={gayaKolom}>
            <option value="">Tidak diketahui</option>
            {bulanLain && <option value={form.bulan_terima}>{form.bulan_terima}</option>}
            {NAMA_BULAN.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="text-sm text-teks-redup">
          <label htmlFor="no-sampel">Nomor sampel</label>
          <input
            id="no-sampel"
            ref={nomor}
            value={form.no_sampel}
            readOnly={menyimpan}
            onChange={(e) => ubah({ no_sampel: e.target.value })}
            onBlur={cekGanda}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={ganda === kunciNomor}
            aria-describedby="nomor-ganda"
            className={gayaKolom}
          />
          <span id="nomor-ganda" role="status" className="mt-1 block text-xs text-bahaya">
            {ganda === kunciNomor && `Nomor ${kunciNomor.replace("/", " tahun ")} sudah ada.`}
          </span>
        </div>
        <label className="text-sm text-teks-redup">
          Jenis pemeriksaan (opsional)
          <input
            value={form.jenis_pemeriksaan}
            onChange={(e) => ubah({ jenis_pemeriksaan: e.target.value })}
            className={gayaKolom}
          />
        </label>
        <label className="text-sm text-teks-redup">
          Hasil (opsional)
          <input value={form.hasil} readOnly={menyimpan} onChange={(e) => ubah({ hasil: e.target.value })} className={gayaKolom} />
        </label>
        <label className="text-sm text-teks-redup">
          Subtipe (opsional)
          <input value={form.subtipe} readOnly={menyimpan} onChange={(e) => ubah({ subtipe: e.target.value })} className={gayaKolom} />
        </label>
      </div>

      <div className="space-y-4">
        <h2 className="font-semibold text-teks">Tabung</h2>
        {terkunci.size > 0 && (
          <p className="text-sm text-teks-redup">
            Tabung yang sudah pernah dipindah, dipinjam, atau dikeluarkan tidak bisa dikoreksi di sini. Gunakan
            menu Mutasi Tabung.
          </p>
        )}
        {form.tabung.map((b, i) => (
          <BarisPosisi
            key={b.kunci}
            nomor={i + 1}
            baris={b}
            penyakitKode={form.penyakit_kode}
            lain={form.tabung.filter((x) => x !== b).map((x) => x.posisi)}
            konteks={konteks}
            terkunci={b.id !== null && terkunci.has(b.id)}
            bisaDihapus={form.tabung.length > 1}
            saatUbah={(u) => ubahBaris(b.kunci, u)}
            saatHapus={() => ubah({ tabung: form.tabung.filter((x) => x.kunci !== b.kunci) })}
          />
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={tambahTabung} className={tombolKedua}>
            <Plus className="size-4" aria-hidden />
            Tambah tabung
          </button>
          {mode === "baru" && (
            <button type="button" onClick={isiUlangSemua} disabled={!form.penyakit_kode} className={tombolKedua}>
              <Wand2 className="size-4" aria-hidden />
              Isi posisi otomatis
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className={kotakError}>
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      <button type="submit" disabled={menyimpan} className={tombolUtama}>
        {menyimpan && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {mode === "baru" ? "Simpan sampel" : "Simpan koreksi"}
      </button>
    </form>
  );
}
