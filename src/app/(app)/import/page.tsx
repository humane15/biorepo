import type { Metadata } from "next";
import { Suspense } from "react";
import { TanpaAkses } from "@/components/TanpaAkses";
import { ambilPengguna } from "@/lib/auth";
import { bolehImport } from "@/lib/peran";
import { BatchTerakhir } from "./_komponen/BatchTerakhir";
import { ImportWizard } from "./_komponen/ImportWizard";

export const metadata: Metadata = { title: "Import Sampel" };

async function IsiImport() {
  const pengguna = await ambilPengguna();
  if (!bolehImport(pengguna.peran)) return <TanpaAkses peran={pengguna.peran} untuk="petugas dan admin" />;

  return (
    <>
      <ImportWizard />
      <section>
        <h2 className="mb-3 font-semibold text-es">Import terakhir</h2>
        <Suspense fallback={<div className="h-24 animate-pulse rounded-lg bg-grafit-naik" />}>
          <BatchTerakhir />
        </Suspense>
      </section>
    </>
  );
}

export default function HalamanImport() {
  return (
    <div className="max-w-4xl space-y-12">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-es sm:text-3xl">Import sampel</h1>
        <p className="mt-2 max-w-2xl text-es-redup">
          Unggah file Excel dari instalasi. Setiap tabung langsung mendapat well kosong di shelf
          penyakitnya, dan tabung dari sampel yang sama diletakkan berdampingan.
        </p>
      </div>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-grafit-naik" />}>
        <IsiImport />
      </Suspense>
    </div>
  );
}
