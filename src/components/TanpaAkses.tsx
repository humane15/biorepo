import Link from "next/link";
import { Lock } from "lucide-react";
import { tombolKedua } from "@/components/ui";
import { LABEL_PERAN } from "@/lib/profil";
import type { Peran } from "@/types/database";

/** Ditampilkan bila peran pengguna tidak boleh membuka halaman ini. */
export function TanpaAkses({ peran, untuk }: { peran: Peran; untuk: string }) {
  return (
    <div className="max-w-lg rounded-xl border border-garis p-6">
      <div className="flex items-start gap-3">
        <Lock className="mt-0.5 size-5 shrink-0 text-teks-redup" aria-hidden />
        <div>
          <h2 className="font-semibold text-teks">Halaman ini untuk {untuk}</h2>
          <p className="mt-2 text-sm text-teks-redup">
            Akun Anda berperan {LABEL_PERAN[peran].toLowerCase()}. Hubungi admin bila Anda perlu akses.
          </p>
          <Link href="/" className={`${tombolKedua} mt-5`}>
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
