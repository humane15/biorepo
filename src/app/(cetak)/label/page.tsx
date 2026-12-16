import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { kotakError } from "@/components/ui";
import { ambilPengguna } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { TabungBatch } from "@/types/database";
import { LembarLabel } from "./LembarLabel";
import "./label.css";

export const metadata: Metadata = { title: "Cetak label" };

function Pesan({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-lg space-y-4 px-6 py-16">
      <p role="alert" className={kotakError}>
        {children}
      </p>
      <Link href="/import" className="text-sm text-teks-redup underline underline-offset-2 hover:text-teks">
        Kembali ke Import Sampel
      </Link>
    </main>
  );
}

async function IsiLabel({ searchParams }: { searchParams: PageProps<"/label">["searchParams"] }) {
  const { waktu } = await searchParams;
  if (typeof waktu !== "string" || Number.isNaN(Date.parse(waktu))) {
    return <Pesan>Alamat label tidak lengkap. Buka label dari halaman Import Sampel.</Pesan>;
  }

  await ambilPengguna();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tabung_batch_import", { p_waktu: waktu });
  if (error) return <Pesan>Label gagal dimuat: {error.message}</Pesan>;

  const tabung = (data as TabungBatch[] | null) ?? [];
  if (tabung.length === 0) return <Pesan>Tidak ada tabung untuk batch import ini.</Pesan>;

  return <LembarLabel tabung={tabung} />;
}

export default function HalamanLabel({ searchParams }: PageProps<"/label">) {
  return (
    <Suspense fallback={<p className="px-6 py-16 text-center text-teks-redup">Menyiapkan label…</p>}>
      <IsiLabel searchParams={searchParams} />
    </Suspense>
  );
}
