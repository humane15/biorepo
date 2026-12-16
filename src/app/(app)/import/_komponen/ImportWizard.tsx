"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { kotakError } from "@/components/ui";
import { bacaFileExcel } from "@/lib/excel/baca";
import { gabungkanSheet, type HasilGabung, type HasilSheet } from "@/lib/excel/parser";
import { dataSimpan, pesanErrorImport, susunPratinjau, type Pratinjau as DataPratinjau } from "@/lib/import";
import { petaDariJson } from "@/lib/penempatan";
import { ambilRak } from "@/lib/rak";
import { createClient } from "@/lib/supabase/client";
import type { Json, TabungBatch } from "@/types/database";
import { HasilImport } from "./HasilImport";
import { LangkahImport } from "./LangkahImport";
import { PilihSheet } from "./PilihSheet";
import { Pratinjau } from "./Pratinjau";
import { UnggahFile } from "./UnggahFile";

type Hasil = { waktu: string; jumlahSampel: number; tabung: TabungBatch[] };

function pesanDari(e: unknown, awalan: string): string {
  const pesan = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String(e.message) : "";
  if (/fetch|network/i.test(pesan)) return `${awalan}: tidak dapat terhubung ke server. Periksa koneksi internet.`;
  return pesan ? `${awalan}: ${pesan}` : awalan;
}

export function ImportWizard() {
  const router = useRouter();
  const [namaFile, setNamaFile] = useState<string | null>(null);
  const [sheets, setSheets] = useState<HasilSheet[]>([]);
  const [dipilih, setDipilih] = useState<Set<string>>(new Set());
  // null = tahun berjalan. Tidak dihitung saat render awal karena halaman ini ikut
  // di-prerender; tahun dibaca saat file sudah dipilih (hanya di browser).
  const [tahunDipilih, setTahun] = useState<number | null>(null);
  const tahunSekarang = () => tahunDipilih ?? new Date().getFullYear();
  const [gabung, setGabung] = useState<HasilGabung | null>(null);
  const [pratinjau, setPratinjau] = useState<DataPratinjau | null>(null);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const mulaiUlang = () => {
    setNamaFile(null);
    setSheets([]);
    setDipilih(new Set());
    setGabung(null);
    setPratinjau(null);
    setHasil(null);
    setError(null);
    setInfo(null);
  };

  async function pilihFile(file: File) {
    setMemuat(true);
    setError(null);
    try {
      const hasilBaca = await bacaFileExcel(file);
      setNamaFile(file.name);
      setSheets(hasilBaca);
      setDipilih(
        new Set(
          hasilBaca.filter((s) => s.bisaDiimpor && !s.gabungan && s.sampel.length > 0).map((s) => s.nama),
        ),
      );
    } catch (e) {
      setError(pesanDari(e, "File gagal dibaca"));
    } finally {
      setMemuat(false);
    }
  }

  /** Mengambil data terbaru dari database lalu menghitung posisi. */
  async function hitungPratinjau(): Promise<boolean> {
    const g = gabungkanSheet(sheets.filter((s) => dipilih.has(s.nama)));
    const supabase = createClient();
    const [penyakit, box, terisi, duplikat, rak] = await Promise.all([
      supabase.from("penyakit").select("kode, nama"),
      supabase.from("box").select("id, freezer, shelf, rak, slot, no_box"),
      supabase.rpc("peta_terisi"),
      supabase.rpc("cek_duplikat", { p_tahun: tahunSekarang(), p_nomor: g.sampel.map((s) => s.no_sampel) }),
      ambilRak(supabase),
    ]);
    const gagal = [penyakit, box, terisi, duplikat].find((r) => r.error);
    if (gagal?.error) throw gagal.error;

    setGabung(g);
    setPratinjau(
      susunPratinjau({
        sampel: g.sampel,
        penyakit: penyakit.data ?? [],
        boxes: box.data ?? [],
        rak,
        terisi: petaDariJson(terisi.data),
        nomorDiDb: new Set(duplikat.data ?? []),
      }),
    );
    return true;
  }

  async function lihatPratinjau() {
    setMemuat(true);
    setError(null);
    setInfo(null);
    try {
      await hitungPratinjau();
    } catch (e) {
      setError(pesanDari(e, "Pratinjau gagal dibuat"));
    } finally {
      setMemuat(false);
    }
  }

  async function simpan() {
    if (!pratinjau || !namaFile) return;
    setMenyimpan(true);
    setError(null);
    setInfo(null);
    const supabase = createClient();
    try {
      const { data, error: err } = await supabase.rpc("import_sampel", {
        p_tahun: tahunSekarang(),
        p_catatan: `Import ${namaFile} (${[...dipilih].join(", ")})`,
        p_sampel: dataSimpan(pratinjau.siap) as unknown as Json,
      });
      if (err) {
        const p = pesanErrorImport(err.message);
        if (p.jenis === "well_terisi" || p.jenis === "duplikat") {
          await hitungPratinjau();
          setInfo(p.teks);
        } else {
          setError(p.teks);
        }
        return;
      }

      const r = data as { waktu: string; jumlah_sampel: number };
      // waktu dipakai apa adanya (string) agar presisi mikrodetiknya tidak hilang.
      const daftar = await supabase.rpc("tabung_batch_import", { p_waktu: r.waktu });
      setHasil({
        waktu: r.waktu,
        jumlahSampel: r.jumlah_sampel,
        tabung: (daftar.data as TabungBatch[] | null) ?? [],
      });
      router.refresh(); // perbarui daftar import terakhir
    } catch (e) {
      setError(pesanDari(e, "Gagal menyimpan. Tidak ada data yang tersimpan"));
    } finally {
      setMenyimpan(false);
    }
  }

  const langkah: 0 | 1 | 2 = hasil ? 2 : pratinjau ? 1 : 0;

  return (
    <div className="space-y-8">
      <LangkahImport aktif={langkah} />

      {error && !pratinjau && (
        <p role="alert" className={kotakError}>
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      {hasil ? (
        <HasilImport
          waktu={hasil.waktu}
          jumlahSampel={hasil.jumlahSampel}
          tabung={hasil.tabung}
          saatImportLagi={mulaiUlang}
        />
      ) : pratinjau && gabung ? (
        <Pratinjau
          tahun={tahunSekarang()}
          gabung={gabung}
          data={pratinjau}
          info={info}
          error={error}
          menyimpan={menyimpan}
          saatSimpan={simpan}
          saatKembali={() => {
            setPratinjau(null);
            setGabung(null);
            setError(null);
            setInfo(null);
          }}
        />
      ) : namaFile ? (
        <PilihSheet
          namaFile={namaFile}
          sheets={sheets}
          dipilih={dipilih}
          saatUbahPilihan={(nama, centang) =>
            setDipilih((lama) => {
              const baru = new Set(lama);
              if (centang) baru.add(nama);
              else baru.delete(nama);
              return baru;
            })
          }
          tahun={tahunSekarang()}
          saatUbahTahun={setTahun}
          saatLanjut={lihatPratinjau}
          saatGantiFile={mulaiUlang}
          memuat={memuat}
        />
      ) : (
        <UnggahFile saatPilih={pilihFile} memuat={memuat} />
      )}
    </div>
  );
}
