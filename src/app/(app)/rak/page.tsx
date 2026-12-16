import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman } from "@/components/Halaman";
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
    <Halaman
      judul="Pengaturan rak"
      keterangan={
        <>
          Tentukan rak mana untuk penyakit apa. Satu rak hanya untuk satu penyakit, dan satu penyakit boleh
          memakai beberapa rak. TB hanya boleh di Shelf 1 karena bioresiko.
        </>
      }
      lebar="max-w-6xl"
    >
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sorot" />}>
        <IsiRakHalaman />
      </Suspense>
    </Halaman>
  );
}
