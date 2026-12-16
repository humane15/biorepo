import type { Metadata } from "next";
import { Suspense } from "react";
import { Halaman } from "@/components/Halaman";
import { TanpaAkses } from "@/components/TanpaAkses";
import { ambilPengguna } from "@/lib/auth";
import { bolehImport } from "@/lib/peran";
import { KoreksiSampel } from "../_komponen/KoreksiSampel";

export const metadata: Metadata = { title: "Koreksi sampel" };

async function IsiKoreksi({ params }: { params: PageProps<"/input/[id]">["params"] }) {
  const { id } = await params;
  const pengguna = await ambilPengguna();
  if (!bolehImport(pengguna.peran)) return <TanpaAkses peran={pengguna.peran} untuk="petugas dan admin" />;
  return <KoreksiSampel key={id} id={id} saya={{ id: pengguna.id, peran: pengguna.peran }} />;
}

export default function HalamanKoreksi({ params }: PageProps<"/input/[id]">) {
  return (
    <Halaman
      judul="Koreksi sampel"
      keterangan={
        <>
          Perbaiki input manual yang salah ketik atau salah posisi. Petugas bisa mengoreksi inputnya sendiri
          di hari yang sama; setelah itu hanya admin. Setiap koreksi tercatat di Audit Trail.
        </>
      }
      lebar="max-w-4xl"
    >
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sorot" />}>
        <IsiKoreksi params={params} />
      </Suspense>
    </Halaman>
  );
}
