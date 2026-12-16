import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman } from "@/components/Halaman";
import { TanpaAkses } from "@/components/TanpaAkses";
import { ambilPengguna } from "@/lib/auth";
import { tanggalWib } from "@/lib/koreksi";
import { bolehImport } from "@/lib/peran";
import { InputManual } from "./_komponen/InputManual";

export const metadata: Metadata = { title: "Input Manual" };

async function IsiInput() {
  const pengguna = await ambilPengguna();
  if (!bolehImport(pengguna.peran)) return <TanpaAkses peran={pengguna.peran} untuk="petugas dan admin" />;
  return <InputManual idSaya={pengguna.id} tahunAwal={Number(tanggalWib(new Date()).slice(0, 4))} />;
}

export default function HalamanInput() {
  return (
    <Halaman
      judul="Input manual"
      keterangan={
        <>
          Catat sampel satu per satu tanpa file Excel. Pilih sendiri well tiap tabung, atau pakai well kosong
          yang disarankan. Tabung langsung tercatat tersimpan.
        </>
      }
      lebar="max-w-4xl"
    >
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sorot" />}>
        <IsiInput />
      </Suspense>
    </Halaman>
  );
}
