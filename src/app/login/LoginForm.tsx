"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { kolom, tombolUtama } from "@/components/ui";
import { masuk, type StatusLogin } from "./actions";

const awal: StatusLogin = { pesan: "", email: "" };

const gayaInput = `${kolom} w-full px-3.5 py-2.5`;

export function LoginForm() {
  const [status, aksi, sedangProses] = useActionState(masuk, awal);
  const next = useSearchParams().get("next") ?? "";

  return (
    <form action={aksi} className="space-y-5">
      <input type="hidden" name="next" value={next} />

      <div className="space-y-2">
        <label htmlFor="email" className="block text-sm font-semibold text-teks">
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
          placeholder="nama@labkesmas.go.id"
          className={gayaInput}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="password" className="block text-sm font-semibold text-teks">
          Kata sandi
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={gayaInput}
        />
      </div>

      {status.pesan && (
        <p role="alert" className="flex items-start gap-2.5 text-sm font-medium text-bahaya">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {status.pesan}
        </p>
      )}

      <button
        type="submit"
        disabled={sedangProses}
        className={`${tombolUtama} w-full`}
      >
        {sedangProses && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {sedangProses ? "Memeriksa akun…" : "Masuk"}
      </button>
    </form>
  );
}
