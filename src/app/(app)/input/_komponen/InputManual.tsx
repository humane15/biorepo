"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { kotakError, tombolKedua } from "@/components/ui";
import type { FormInput, Konteks, PayloadInput } from "@/lib/inputManual";
import { pesanErrorInput } from "@/lib/koreksi";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/types/database";
import { FormSampel, type HasilSimpan } from "./FormSampel";
import { InputHariIni } from "./InputHariIni";
import { muatKonteks, pesanDari, type PilihanPenyakit } from "./muatKonteks";

/** Cadangan bila isi freezer gagal dimuat ulang setelah simpan: tandai sendiri well yang baru dipakai. */
function tandaiTerisi(k: Konteks, data: PayloadInput): Konteks {
  const terisi = new Map([...k.terisi].map(([id, w]) => [id, new Set(w)]));
  for (const t of data.tabung) terisi.set(t.box_id, (terisi.get(t.box_id) ?? new Set()).add(t.well));
  return { ...k, terisi };
}

export function InputManual({ idSaya, tahunAwal }: { idSaya: string; tahunAwal: number }) {
  const [data, setData] = useState<{ konteks: Konteks; penyakit: PilihanPenyakit[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [versi, setVersi] = useState(0);
  const [percobaan, setPercobaan] = useState(0);
  const [dicentang, setDicentang] = useState<Set<string>>(new Set());

  useEffect(() => {
    let batal = false;
    muatKonteks().then(
      (d) => {
        if (batal) return;
        setError(null);
        setData(d);
      },
      (e) => !batal && setError(pesanErrorInput(pesanDari(e)).teks),
    );
    return () => {
      batal = true;
    };
  }, [percobaan]);

  async function simpan(isi: PayloadInput, tahun: number): Promise<HasilSimpan> {
    setPesan(null);
    let idSampel: string;
    try {
      const { data: hasil, error: err } = await createClient().rpc("input_sampel_manual", {
        p_tahun: tahun,
        p_sampel: isi as unknown as Json,
      });
      if (err) throw err;
      idSampel = (hasil as { sampel_id: string }).sampel_id;
    } catch (e) {
      const { teks, hitungUlang } = pesanErrorInput(pesanDari(e));
      const baru = hitungUlang ? await muatKonteks().catch(() => null) : null;
      return { ok: false, pesan: teks, konteks: baru?.konteks };
    }

    setPesan(`Tersimpan: ${isi.no_sampel}/${tahun}, ${isi.tabung.length} tabung.`);
    setDicentang((s) => new Set(s).add(idSampel));
    setVersi((v) => v + 1);
    const baru = await muatKonteks().catch(() => null);
    return { ok: true, konteks: baru?.konteks ?? tandaiTerisi(data!.konteks, isi) };
  }

  const awal: FormInput = {
    tahun: tahunAwal,
    no_sampel: "",
    penyakit_kode: "",
    bulan_terima: "",
    jenis_pemeriksaan: "",
    hasil: "",
    subtipe: "",
    tabung: [{ kunci: "awal", id: null, jenis: "DNA_RNA", posisi: "", dari: "", otomatis: true }],
  };

  return (
    <div className="space-y-10">
      {error && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className={kotakError}>
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            Data freezer gagal dimuat. {error}
          </p>
          <button type="button" onClick={() => setPercobaan((n) => n + 1)} className={tombolKedua}>
            Coba lagi
          </button>
        </div>
      )}
      {/* Form tetap tampil walau muat ulang gagal, supaya isian petugas tidak hilang. */}
      {data ? (
        <FormSampel awal={awal} konteksAwal={data.konteks} penyakit={data.penyakit} mode="baru" saatSimpan={simpan} />
      ) : (
        !error && (
          <div className="h-96 animate-pulse rounded-xl bg-sorot" aria-busy="true" aria-label="Memuat data freezer" />
        )
      )}

      <p role="status" className="flex min-h-5 items-start gap-2 text-sm text-teks">
        {pesan && (
          <>
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
            {pesan}
          </>
        )}
      </p>

      <InputHariIni idSaya={idSaya} versi={versi} dicentang={dicentang} saatCentang={setDicentang} />
    </div>
  );
}
