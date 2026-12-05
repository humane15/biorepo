import type { Metadata } from "next";
import { Suspense } from "react";
import { TanpaAkses } from "@/components/TanpaAkses";
import { ambilPengguna } from "@/lib/auth";
import { bolehMutasi } from "@/lib/peran";
import { MutasiMassal } from "./_komponen/MutasiMassal";

export const metadata: Metadata = { title: "Input & Mutasi" };

async function MuatMutasi() {
  const pengguna = await ambilPengguna();
  if (!bolehMutasi(pengguna.peran)) return <TanpaAkses peran={pengguna.peran} untuk="petugas dan admin" />;
  return <MutasiMassal peran={pengguna.peran} />;
}

export default function HalamanMutasi() {
  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-es sm:text-3xl">Input & mutasi</h1>
        <p className="mt-2 max-w-2xl text-es-redup">
          Kumpulkan beberapa tabung sekaligus, lalu jalankan satu aksi untuk semuanya. Tabung yang
          statusnya tidak sesuai otomatis dilewati.
        </p>
      </div>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-grafit-naik" />}>
        <MuatMutasi />
      </Suspense>
    </div>
  );
}
