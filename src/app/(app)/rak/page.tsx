import type { Metadata } from "next";
import { Suspense } from "react";
import { TanpaAkses } from "@/components/TanpaAkses";
import { ambilPengguna } from "@/lib/auth";
import { bolehAturRak } from "@/lib/peran";
import { PengaturanRak } from "./_komponen/PengaturanRak";

export const metadata: Metadata = { title: "Pengaturan Rak" };

async function IsiRakHalaman() {
  const pengguna = await ambilPengguna();
  if (!bolehAturRak(pengguna.peran)) return <TanpaAkses peran={pengguna.peran} untuk="admin" />;
  return <PengaturanRak />;
}

export default function HalamanRak() {
  return (
    <div className="max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-teks sm:text-3xl">Pengaturan rak</h1>
        <p className="mt-2 max-w-2xl text-teks-redup">
          Tentukan rak mana untuk penyakit apa. Satu rak hanya untuk satu penyakit, dan satu penyakit boleh
          memakai beberapa rak. TB hanya boleh di Shelf 1 karena bioresiko.
        </p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sorot" />}>
        <IsiRakHalaman />
      </Suspense>
    </div>
  );
}
