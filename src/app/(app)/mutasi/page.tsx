import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman } from "@/components/Halaman";
import { TanpaAkses } from "@/components/TanpaAkses";
import { ambilPengguna } from "@/lib/auth";
import { bolehMutasi } from "@/lib/peran";
import { MutasiMassal } from "./_komponen/MutasiMassal";

export const metadata: Metadata = { title: "Mutasi Tabung" };

async function MuatMutasi() {
  const pengguna = await ambilPengguna();
  if (!bolehMutasi(pengguna.peran)) return <TanpaAkses peran={pengguna.peran} untuk="petugas dan admin" />;
  return <MutasiMassal peran={pengguna.peran} />;
}

export default function HalamanMutasi() {
  return (
    <Halaman
      judul="Mutasi tabung"
      keterangan={
        <>
          Kumpulkan beberapa tabung sekaligus, lalu jalankan satu aksi untuk semuanya. Tabung yang statusnya
          tidak sesuai otomatis dilewati.
        </>
      }
      lebar="max-w-5xl"
    >
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-sorot" />}>
        <MuatMutasi />
      </Suspense>
    </Halaman>
  );
}
