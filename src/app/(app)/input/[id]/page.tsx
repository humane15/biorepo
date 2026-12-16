import type { Metadata } from "next";
import { Suspense } from "react";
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
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-teks sm:text-3xl">Koreksi sampel</h1>
        <p className="mt-2 max-w-2xl text-teks-redup">
          Perbaiki input manual yang salah ketik atau salah posisi. Petugas bisa mengoreksi inputnya sendiri di
          hari yang sama; setelah itu hanya admin. Setiap koreksi tercatat di Audit Trail.
        </p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-sorot" />}>
        <IsiKoreksi params={params} />
      </Suspense>
    </div>
  );
}
