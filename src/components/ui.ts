/** Kelas Tailwind yang dipakai berulang, supaya gaya tombol dan panel konsisten. */

export const tombolUtama =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

export const tombolKedua =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-main bg-main px-4 py-2.5 text-sm font-medium text-navy transition-colors hover:border-main-hover hover:bg-main-hover disabled:cursor-not-allowed disabled:opacity-50";

/** Tombol untuk aksi berisiko (hapus, keluarkan). Merah error di atas putih, bukan di atas Cornflower. */
export const tombolBahaya =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-bahaya/40 bg-bahaya/10 px-4 py-2.5 text-sm font-medium text-bahaya transition-colors hover:bg-bahaya/15 disabled:cursor-not-allowed disabled:opacity-50";

export const panel = "rounded-xl border border-garis bg-permukaan";

export const kotakError =
  "flex items-start gap-2.5 rounded-lg border border-bahaya/30 bg-bahaya/10 px-3.5 py-3 text-sm text-bahaya";

export const kotakInfo =
  "flex items-start gap-2.5 rounded-lg border border-garis-kuat bg-main-soft px-3.5 py-3 text-sm text-teks";
