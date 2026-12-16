import type { Metadata } from "next";
import { Suspense } from "react";
import { kotakError } from "@/components/ui";
import { ambilPengguna } from "@/lib/auth";
import { ambilRak } from "@/lib/rak";
import { createClient } from "@/lib/supabase/server";
import { PetaFreezer } from "./_komponen/PetaFreezer";

export const metadata: Metadata = { title: "Peta Freezer C2" };

async function MuatPeta() {
  const pengguna = await ambilPengguna();
  const supabase = await createClient();
  const [penyakit, box, rak] = await Promise.all([
    supabase.from("penyakit").select("kode, nama"),
    supabase.from("box").select("id, freezer, shelf, rak, slot, no_box"),
    ambilRak(supabase),
  ]);
  if (penyakit.error || box.error) {
    return (
      <p role="alert" className={kotakError}>
        Data freezer gagal dimuat: {(penyakit.error ?? box.error)?.message}
      </p>
    );
  }
  return <PetaFreezer penyakit={penyakit.data} rak={rak} boxes={box.data} peran={pengguna.peran} idSaya={pengguna.id} />;
}

function KerangkaPeta() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat peta">
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
        <div className="h-[600px] animate-pulse rounded-3xl bg-sorot" />
        <div className="h-[600px] animate-pulse rounded-3xl bg-sorot" />
      </div>
    </div>
  );
}

export default function HalamanPeta() {
  return (
    <div className="space-y-6">
      <h1 className="judul-halaman">Peta Freezer C2</h1>
      <Suspense fallback={<KerangkaPeta />}>
        <MuatPeta />
      </Suspense>
    </div>
  );
}
