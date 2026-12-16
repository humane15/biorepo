import type { Metadata } from "next";
import { Suspense } from "react";
import { TanpaAkses } from "@/components/TanpaAkses";
import { kotakError } from "@/components/ui";
import { ambilPengguna } from "@/lib/auth";
import { bolehKelolaPengguna } from "@/lib/peran";
import { createClient } from "@/lib/supabase/server";
import { TabelPengguna, type BarisPengguna } from "./_komponen/TabelPengguna";

export const metadata: Metadata = { title: "Pengguna" };

async function IsiPengguna() {
  const saya = await ambilPengguna();
  if (!bolehKelolaPengguna(saya.peran)) return <TanpaAkses peran={saya.peran} untuk="admin" />;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("daftar_pengguna");
  if (error) {
    return (
      <p role="alert" className={kotakError}>
        Daftar pengguna gagal dimuat: {error.message}. Pastikan migrasi Tahap 6 sudah dijalankan.
      </p>
    );
  }
  return <TabelPengguna pengguna={(data as BarisPengguna[] | null) ?? []} idSaya={saya.id} />;
}

export default function HalamanPengguna() {
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-teks sm:text-3xl">Pengguna</h1>
        <p className="mt-2 max-w-2xl text-teks-redup">Atur nama dan peran setiap akun.</p>
      </div>

      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-sorot" />}>
        <IsiPengguna />
      </Suspense>

      <section className="max-w-2xl rounded-xl border border-garis p-5 text-sm">
        <h2 className="font-semibold text-teks">Menambah akun baru</h2>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-teks-redup">
          <li>Buka Supabase Dashboard, lalu Authentication, lalu Users.</li>
          <li>Klik Add user, pilih Create new user, isi email dan kata sandi.</li>
          <li>Centang Auto Confirm User, lalu Create user.</li>
          <li>Akun langsung muncul di tabel di atas. Atur nama dan perannya di sini, sebelum atau sesudah login pertama.</li>
        </ol>
        <p className="mt-3 text-teks-redup">
          Akun tidak bisa dibuat dari aplikasi ini karena aplikasi sengaja tidak memegang kunci rahasia Supabase.
        </p>
      </section>
    </div>
  );
}
