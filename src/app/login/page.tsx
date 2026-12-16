import type { Metadata } from "next";
import { Suspense } from "react";
import { Settings } from "lucide-react";
import { FreezerHiasan } from "@/components/Freezer";
import { Logo } from "@/components/Logo";
import { LogoBlkm } from "@/components/LogoBlkm";
import { kotakError, lembar } from "@/components/ui";
import { supabaseEnv } from "@/env";
import { Awan } from "./Awan";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Masuk" };

export default function HalamanLogin() {
  const env = supabaseEnv();

  return (
    <main className="relative grid min-h-screen items-center gap-10 overflow-hidden px-5 py-8 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16 lg:px-[6vw]">
      <Awan />
      <div className="relative mx-auto w-full max-w-md lg:mx-0">
        <Logo />
        <h1 className="mt-8 text-4xl leading-[1.05] tracking-tight text-awan sm:text-5xl">Setiap tabung punya alamat</h1>

        <section className={`${lembar} mt-7`}>
          <h2>Masuk</h2>
          <p className="mt-1 mb-6 text-sm text-teks-redup">Gunakan akun yang diberikan admin Labkesmas.</p>

          {!env.ok && (
            <p role="alert" className={`${kotakError} mb-6`}>
              <Settings className="mt-0.5 size-4 shrink-0" aria-hidden />
              {env.pesan}
            </p>
          )}

          <Suspense fallback={<div className="h-64 rounded-xl bg-sorot" />}>
            <LoginForm />
          </Suspense>

          <p className="mt-6 text-sm text-teks-redup">Belum punya akun atau lupa kata sandi? Hubungi admin.</p>
        </section>
        <LogoBlkm className="mt-6 h-12 w-auto rounded-xl bg-awan px-3 py-2" prioritas />
      </div>

      <div className="relative hidden lg:block">
        <FreezerHiasan />
      </div>
    </main>
  );
}
