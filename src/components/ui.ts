/** Kelas Tailwind yang dipakai berulang, supaya gaya tombol dan panel konsisten. */

export const tombolUtama =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-apel px-4 py-2.5 text-sm font-semibold text-grafit transition-colors hover:bg-apel-tekan disabled:cursor-not-allowed disabled:opacity-50";

export const tombolKedua =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-garis-kuat px-4 py-2.5 text-sm font-medium text-es transition-colors hover:bg-grafit-naik disabled:cursor-not-allowed disabled:opacity-50";

export const panel = "rounded-xl border border-garis bg-grafit-naik/50";

export const kotakError =
  "flex items-start gap-2.5 rounded-lg border border-bahaya/30 bg-bahaya/10 px-3.5 py-3 text-sm text-bahaya";

export const kotakInfo =
  "flex items-start gap-2.5 rounded-lg border border-garis-kuat bg-grafit-naik px-3.5 py-3 text-sm text-es";
