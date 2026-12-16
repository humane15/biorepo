import type { Metadata } from "next";
import { Suspense } from "react";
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
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-teks sm:text-3xl">Input manual</h1>
        <p className="mt-2 max-w-2xl text-teks-redup">
          Catat sampel satu per satu tanpa file Excel. Pilih sendiri well tiap tabung, atau pakai well kosong
          yang disarankan. Tabung langsung tercatat tersimpan.
        </p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sorot" />}>
        <IsiInput />
      </Suspense>
    </div>
  );
}
