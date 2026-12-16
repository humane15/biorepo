import type { Metadata } from "next";
import { Suspense } from "react";
import { Settings } from "lucide-react";
import { GridWell } from "@/components/GridWell";
import { Logo } from "@/components/Logo";
import { LogoBlkm } from "@/components/LogoBlkm";
import { supabaseEnv } from "@/env";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Masuk" };

export default function HalamanLogin() {
  const env = supabaseEnv();

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* Sisi kiri: satu box freezer sebagai identitas visual */}
      <section className="flex flex-col justify-between gap-10 border-b border-garis px-6 py-8 sm:px-10 lg:border-b-0 lg:border-r lg:px-14 lg:py-12 permukaan-main">
        <Logo />
        <div className="max-w-md">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-teks sm:text-4xl">
            Biorepositori Freezer C2
          </h1>
          <p className="mt-3 text-teks">
            Setiap tabung punya alamat. Catat, tempatkan, dan telusuri sampel Labkesmas Banda
            Aceh pada suhu −80 °C.
          </p>
          <GridWell terisi={38} className="mt-10 hidden w-full max-w-xs sm:block xl:max-w-sm" />
        </div>
        <LogoBlkm className="h-12 w-auto rounded-lg bg-white px-3 py-1.5 sm:h-[3.25rem]" prioritas />
      </section>

      {/* Sisi kanan: formulir */}
      <section className="flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <h2 className="text-xl font-semibold text-teks">Masuk</h2>
          <p className="mt-1 mb-8 text-sm text-teks-redup">
            Gunakan akun yang diberikan admin Labkesmas.
          </p>

          {!env.ok && (
            <p
              role="alert"
              className="mb-6 flex items-start gap-2.5 rounded-lg border border-bahaya/30 bg-bahaya/10 px-3.5 py-3 text-sm text-bahaya"
            >
              <Settings className="mt-0.5 size-4 shrink-0" aria-hidden />
              {env.pesan}
            </p>
          )}

          <Suspense fallback={<div className="h-64 rounded-lg bg-sorot" />}>
            <LoginForm />
          </Suspense>

          <p className="mt-8 text-sm text-teks-redup">
            Belum punya akun atau lupa kata sandi? Hubungi admin.
          </p>
        </div>
      </section>
    </main>
  );
}
