import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { kotakError } from "@/components/ui";
import { ambilPengguna } from "@/lib/auth";
import { bacaIdSampel } from "@/lib/label";
import { STATUS_DI_FREEZER } from "@/lib/peta";
import { createClient } from "@/lib/supabase/server";
import type { TabungBatch } from "@/types/database";
import { LembarLabel } from "./LembarLabel";
import "./label.css";

export const metadata: Metadata = { title: "Cetak label" };

function Pesan({ children, kembali = "/import" }: { children: React.ReactNode; kembali?: string }) {
  return (
    <main className="mx-auto max-w-lg space-y-4 px-6 py-16">
      <p role="alert" className={kotakError}>
        {children}
      </p>
      <Link href={kembali} className="text-sm text-teks-redup underline underline-offset-2 hover:text-teks">
        Kembali ke {kembali === "/import" ? "Import Sampel" : "Input Manual"}
      </Link>
    </main>
  );
}

/** Label input manual: /label?sampel=<id>,<id> */
async function LabelSampel({ sampel }: { sampel: string | string[] }) {
  const id = bacaIdSampel(sampel);
  if (!id) return <Pesan kembali="/input">Alamat label tidak lengkap. Buka label dari halaman Input Manual.</Pesan>;

  await ambilPengguna();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("v_tabung")
    .select("id, no_sampel, tahun, jenis, urutan, penyakit, kode_lokasi, status")
    .in("sampel_id", id)
    .in("status", STATUS_DI_FREEZER)
    .not("kode_lokasi", "is", null)
    .order("kode_lokasi");
  if (error) return <Pesan kembali="/input">Label gagal dimuat: {error.message}</Pesan>;
  if (data.length === 0) return <Pesan kembali="/input">Tidak ada tabung di freezer untuk sampel ini.</Pesan>;
  return <LembarLabel tabung={data as TabungBatch[]} kembali="/input" />;
}

async function IsiLabel({ searchParams }: { searchParams: PageProps<"/label">["searchParams"] }) {
  const { waktu, sampel } = await searchParams;
  if (sampel !== undefined) return <LabelSampel sampel={sampel} />;
  if (typeof waktu !== "string" || Number.isNaN(Date.parse(waktu))) {
    return <Pesan>Alamat label tidak lengkap. Buka label dari halaman Import Sampel.</Pesan>;
  }

  await ambilPengguna();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tabung_batch_import", { p_waktu: waktu });
  if (error) return <Pesan>Label gagal dimuat: {error.message}</Pesan>;

  const tabung = (data as TabungBatch[] | null) ?? [];
  if (tabung.length === 0) return <Pesan>Tidak ada tabung untuk batch import ini.</Pesan>;

  return <LembarLabel tabung={tabung} kembali="/import" />;
}

export default function HalamanLabel({ searchParams }: PageProps<"/label">) {
  return (
    <Suspense fallback={<p className="px-6 py-16 text-center text-teks-redup">Menyiapkan label…</p>}>
      <IsiLabel searchParams={searchParams} />
    </Suspense>
  );
}
