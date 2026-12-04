import type { Metadata } from "next";
import { Suspense } from "react";
import { Settings } from "lucide-react";
import { Logo } from "@/components/Logo";
import { supabaseEnv } from "@/env";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Masuk" };

export default function HalamanLogin() {
  const env = supabaseEnv();

  return (
    <main className="flex min-h-screen items-center justify-center bg-header px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center text-white">
          <Logo ukuran="besar" />
          <p className="text-sm text-slate-300">
            Biorepositori Labkesmas · Freezer C2 (-80°C)
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h1 className="mb-1 text-lg font-semibold text-slate-900">Masuk</h1>
          <p className="mb-5 text-sm text-slate-500">
            Gunakan akun yang diberikan admin.
          </p>

          {!env.ok && (
            <p
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800"
            >
              <Settings className="mt-0.5 size-4 shrink-0" aria-hidden />
              {env.pesan}
            </p>
          )}

          <Suspense fallback={<div className="h-56 animate-pulse rounded-lg bg-slate-100" />}>
            <LoginForm />
          </Suspense>
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          Belum punya akun atau lupa kata sandi? Hubungi admin Labkesmas.
        </p>
      </div>
    </main>
  );
}
