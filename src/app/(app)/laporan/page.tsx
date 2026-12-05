import type { Metadata } from "next";
import { Suspense } from "react";
import { kotakError } from "@/components/ui";
import { ambilPengguna } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LaporanEkspor } from "./_komponen/LaporanEkspor";

export const metadata: Metadata = { title: "Laporan" };

function tahunBerjalan() {
  return Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date()));
}

async function MuatLaporan() {
  await ambilPengguna();
  const tahun = tahunBerjalan();
  const supabase = await createClient();
  const [penyakit, stat] = await Promise.all([
    supabase.from("penyakit").select("kode, nama").order("shelf"),
    supabase.rpc("statistik_dashboard", { p_tahun: tahun }),
  ]);
  if (penyakit.error || stat.error) {
    return (
      <p role="alert" className={kotakError}>
        Laporan gagal dimuat: {(penyakit.error ?? stat.error)?.message}. Pastikan migrasi Tahap 5 sudah dijalankan.
      </p>
    );
  }
  const tersedia = ((stat.data as { tahun_tersedia?: number[] } | null)?.tahun_tersedia ?? []).map(Number);
  // Tahun awal: tahun berjalan bila ada datanya, kalau tidak tahun data terbaru.
  const tahunAwal = tersedia.includes(tahun) || tersedia.length === 0 ? tahun : tersedia[0];
  return <LaporanEkspor penyakit={penyakit.data} tahunTersedia={tersedia} tahunAwal={tahunAwal} />;
}

export default function HalamanLaporan() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-es sm:text-3xl">Laporan</h1>
        <p className="mt-2 max-w-2xl text-es-redup">
          Ekspor Excel dengan format yang sama seperti file kiriman instalasi: satu sheet per penyakit,
          ditambah kode lokasi dan status tiap jenis tabung.
        </p>
      </div>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-grafit-naik" />}>
        <MuatLaporan />
      </Suspense>
    </div>
  );
}
