"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Loader2, LogIn } from "lucide-react";
import { masuk, type StatusLogin } from "./actions";

const awal: StatusLogin = { pesan: "", email: "" };

export function LoginForm() {
  const [status, aksi, sedangProses] = useActionState(masuk, awal);
  const next = useSearchParams().get("next") ?? "";

  return (
    <form action={aksi} className="space-y-4">
      <input type="hidden" name="next" value={next} />

      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-sm font-medium text-slate-700">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={status.email}
          key={status.email}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-aksen focus:ring-2 focus:ring-aksen/25"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-sm font-medium text-slate-700">
          Kata sandi
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-aksen focus:ring-2 focus:ring-aksen/25"
        />
      </div>

      {status.pesan && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {status.pesan}
        </p>
      )}

      <button
        type="submit"
        disabled={sedangProses}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-sidebar px-4 py-2.5 font-medium text-white transition hover:bg-sidebar-aktif disabled:cursor-wait disabled:opacity-70"
      >
        {sedangProses ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <LogIn className="size-4" aria-hidden />
        )}
        {sedangProses ? "Memproses…" : "Masuk"}
      </button>
    </form>
  );
}
