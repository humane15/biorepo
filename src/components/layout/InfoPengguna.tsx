import { LogOut } from "lucide-react";
import { keluar } from "@/app/(app)/actions";
import { ambilPengguna } from "@/lib/auth";
import { inisial, LABEL_PERAN } from "@/lib/profil";

/** Nama pengguna di bagian bawah sidebar. Membaca sesi, jadi dibungkus Suspense. */
export async function InfoPengguna() {
  const pengguna = await ambilPengguna();

  return (
    <div className="flex items-center gap-3">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-full border border-garis-kuat text-sm font-medium text-es"
        aria-hidden
      >
        {inisial(pengguna.nama)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-es" title={pengguna.nama}>
          {pengguna.nama}
        </p>
        <p className="text-xs text-es-redup">{LABEL_PERAN[pengguna.peran]}</p>
      </div>
      <form action={keluar}>
        <button
          type="submit"
          title="Keluar"
          aria-label="Keluar"
          className="rounded-lg p-2 text-es-redup transition-colors hover:bg-grafit-naik hover:text-es"
        >
          <LogOut className="size-4" aria-hidden />
        </button>
      </form>
    </div>
  );
}

export function InfoPenggunaMemuat() {
  return (
    <div className="flex items-center gap-3" aria-label="Memuat pengguna">
      <span className="size-9 animate-pulse rounded-full bg-grafit-naik" />
      <span className="h-3 w-28 animate-pulse rounded bg-grafit-naik" />
    </div>
  );
}

/** Inisial pengguna di header (kanan atas). */
export async function AvatarHeader() {
  const pengguna = await ambilPengguna();
  return (
    <span
      title={`${pengguna.nama} (${LABEL_PERAN[pengguna.peran]})`}
      className="flex size-9 items-center justify-center rounded-full border border-garis-kuat text-sm font-medium text-es"
    >
      {inisial(pengguna.nama)}
    </span>
  );
}
