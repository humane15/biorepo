"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Printer, Trash2 } from "lucide-react";
import { DialogKonfirmasi } from "@/components/DialogKonfirmasi";
import { kotakError, tombolBahaya, tombolKedua, tombolUtama } from "@/components/ui";
import { formKoreksi, type FormInput, type Konteks, type PayloadInput } from "@/lib/inputManual";
import { bolehKoreksi, pesanErrorInput, tanggalWib } from "@/lib/koreksi";
import { bacaIdSampel } from "@/lib/label";
import { formatKodeLokasi } from "@/lib/lokasi";
import { createClient } from "@/lib/supabase/client";
import type { Json, Peran } from "@/types/database";
import { FormSampel, type HasilSimpan } from "./FormSampel";
import { muatKonteks, pesanDari, type PilihanPenyakit } from "./muatKonteks";

type Saya = { id: string; peran: Peran };

type SiapDikoreksi = {
  jenis: "form";
  awal: FormInput;
  konteks: Konteks;
  penyakit: PilihanPenyakit[];
  terkunci: Set<string>;
};
type Keadaan = { jenis: "ditolak"; alasan: string } | SiapDikoreksi | { jenis: "tersimpan"; cetakUlang: boolean };

const ditolak = (kode: string): Keadaan => ({ jenis: "ditolak", alasan: pesanErrorInput(kode).teks });

async function muatSampel(id: string, saya: Saya): Promise<Keadaan> {
  if (!bacaIdSampel(id)) return ditolak("TIDAK_DITEMUKAN");
  const supabase = createClient();
  const { data: s, error } = await supabase
    .from("sampel")
    .select("no_sampel, tahun, bulan_terima, jenis_pemeriksaan, hasil, subtipe, sumber, dibuat_oleh, created_at, penyakit(kode)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!s) return ditolak("TIDAK_DITEMUKAN");
  if (!bolehKoreksi({ ...s, dibuat_pada: s.created_at }, saya, new Date())) {
    if (s.sumber !== "MANUAL") return ditolak("BUKAN_INPUT_MANUAL");
    return ditolak(tanggalWib(new Date(s.created_at)) === tanggalWib(new Date()) ? "BUKAN_MILIK_ANDA" : "LEWAT_HARI");
  }

  const { data: tabung, error: errTabung } = await supabase
    .from("v_tabung")
    .select("id, jenis, urutan, kode_lokasi")
    .eq("sampel_id", id)
    .order("jenis")
    .order("urutan");
  if (errTabung) throw errTabung;
  const idTabung = tabung.map((t) => t.id);
  const [tautan, dipakai, freezer] = await Promise.all([
    supabase.from("well_lama").select("box_id, well, diganti_tabung_id").in("diganti_tabung_id", idTabung),
    supabase.from("mutasi").select("tabung_id").in("tabung_id", idTabung).not("aksi", "in", "(IMPORT,SIMPAN)"),
    muatKonteks(),
  ]);
  if (tautan.error) throw tautan.error;
  if (dipakai.error) throw dipakai.error;

  const box = new Map(freezer.konteks.boxes.map((b) => [b.id, b]));
  const { awal, asal } = formKoreksi(
    { ...s, penyakit_kode: s.penyakit.kode },
    tabung,
    tautan.data.map((w) => ({
      tabung_id: w.diganti_tabung_id!,
      kode_lokasi: formatKodeLokasi({ ...box.get(w.box_id)!, well: w.well }),
    })),
  );
  return {
    jenis: "form",
    awal,
    konteks: { ...freezer.konteks, asal },
    penyakit: freezer.penyakit,
    terkunci: new Set(dipakai.data.map((m) => m.tabung_id)),
  };
}

export function KoreksiSampel({ id, saya }: { id: string; saya: Saya }) {
  const router = useRouter();
  const [keadaan, setKeadaan] = useState<Keadaan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [versi, setVersi] = useState(0);
  const [hapus, setHapus] = useState(false);
  const { id: idSaya, peran } = saya;

  // Berjalan lagi saat halaman dibuka kembali, jadi form selalu berisi data terbaru.
  useEffect(() => {
    let batal = false;
    muatSampel(id, { id: idSaya, peran }).then(
      (k) => {
        if (batal) return;
        setError(null);
        setKeadaan(k);
        setVersi((v) => v + 1);
      },
      (e) => !batal && setError(pesanErrorInput(pesanDari(e)).teks),
    );
    return () => {
      batal = true;
    };
  }, [id, idSaya, peran]);

  async function simpan(form: SiapDikoreksi, isi: PayloadInput, tahun: number): Promise<HasilSimpan> {
    try {
      const { data, error: err } = await createClient().rpc("ubah_sampel_manual", {
        p_id: id,
        p_tahun: tahun,
        p_sampel: isi as unknown as Json,
      });
      if (err) throw err;
      setKeadaan({ jenis: "tersimpan", cetakUlang: (data as { cetak_ulang: boolean }).cetak_ulang });
      return { ok: true };
    } catch (e) {
      const { teks, hitungUlang } = pesanErrorInput(pesanDari(e));
      const baru = hitungUlang ? await muatKonteks().catch(() => null) : null;
      return { ok: false, pesan: teks, konteks: baru ? { ...baru.konteks, asal: form.konteks.asal } : undefined };
    }
  }

  async function jalankanHapus(alasan: string): Promise<string | null> {
    try {
      const { error: err } = await createClient().rpc("hapus_sampel_manual", { p_id: id, p_alasan: alasan });
      if (err) throw err;
    } catch (e) {
      return pesanErrorInput(pesanDari(e)).teks;
    }
    setHapus(false);
    router.replace("/input");
    return null;
  }

  if (error) {
    return (
      <p role="alert" className={kotakError}>
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
        Data sampel gagal dimuat. {error}
      </p>
    );
  }
  if (!keadaan) {
    return <div className="h-96 animate-pulse rounded-xl bg-sorot" aria-busy="true" aria-label="Memuat sampel" />;
  }

  if (keadaan.jenis === "ditolak") {
    return (
      <div className="space-y-4">
        <p role="alert" className={kotakError}>
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {keadaan.alasan}
        </p>
        <Link href="/input" className={tombolKedua}>
          Ke Input Manual
        </Link>
      </div>
    );
  }

  if (keadaan.jenis === "tersimpan") {
    return (
      <div className="space-y-5 rounded-xl border border-garis p-5">
        <p role="status" className="flex items-start gap-2 text-teks">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span>
            Koreksi tersimpan.
            {keadaan.cetakUlang && " Label lama tidak berlaku lagi. Cetak ulang label."}
          </span>
        </p>
        <div className="flex flex-wrap gap-3">
          {keadaan.cetakUlang && (
            <a href={`/label?sampel=${id}`} target="_blank" rel="noopener" className={tombolUtama}>
              <Printer className="size-4" aria-hidden />
              Cetak ulang label
            </a>
          )}
          <Link href="/input" className={tombolKedua}>
            Ke Input Manual
          </Link>
        </div>
      </div>
    );
  }

  const { awal } = keadaan;
  return (
    <div className="space-y-8">
      <FormSampel
        key={versi}
        awal={awal}
        konteksAwal={keadaan.konteks}
        penyakit={keadaan.penyakit}
        mode="koreksi"
        terkunci={keadaan.terkunci}
        saatSimpan={(isi, tahun) => simpan(keadaan, isi, tahun)}
      />

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-garis p-5">
        <div className="max-w-xl">
          <h2 className="font-semibold text-teks">Hapus sampel</h2>
          <p className="mt-1 text-sm text-teks-redup">
            Untuk sampel yang seharusnya tidak pernah dicatat. Tabung yang benar-benar dibuang dicatat lewat menu
            Mutasi Tabung, bukan di sini.
          </p>
        </div>
        <button type="button" onClick={() => setHapus(true)} className={tombolBahaya}>
          <Trash2 className="size-4" aria-hidden />
          Hapus sampel
        </button>
      </section>

      {hapus && (
        <DialogKonfirmasi
          judul="Hapus sampel?"
          isi={
            <>
              Sampel {awal.no_sampel}/{awal.tahun} dan {awal.tabung.length} tabungnya akan dihapus dari catatan.
              Well data lama yang digantinya dikembalikan. Tindakan ini tidak bisa dibatalkan.
            </>
          }
          labelTombol="Hapus"
          petunjukCatatan="Alasan, misalnya salah input atau tercatat dua kali."
          catatanWajib
          bahaya
          saatKonfirmasi={jalankanHapus}
          saatTutup={() => setHapus(false)}
        />
      )}
    </div>
  );
}
