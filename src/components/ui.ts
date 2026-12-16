/** Kelas Tailwind yang dipakai berulang, supaya gaya tombol dan kolom isian konsisten. */

const tombol =
  "inline-flex items-center justify-center gap-2 rounded-full transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";

/** Teksnya harus tebal dan minimal 18,7px: putih di atas merah hanya 4,0:1. */
export const tombolUtama = `${tombol} bg-merah px-6 py-2 text-[18.7px] leading-7 font-bold text-awan hover:bg-merah-tua`;

export const tombolKedua = `${tombol} bg-langit-tua px-5 py-2.5 text-sm font-semibold text-awan hover:bg-tinta`;

/** Tombol untuk aksi berisiko (hapus, musnahkan). Hanya bergaris tepi, supaya tidak tertukar dengan tombol utama yang merah. */
export const tombolBahaya = `${tombol} border-2 border-langit-tua px-5 py-2 text-sm font-semibold text-tinta hover:bg-sorot`;

/** Kolom isian tanpa ukuran padding, supaya bisa dipakai di form besar maupun kecil. */
export const kolom =
  "rounded-xl border-2 border-garis-kuat bg-permukaan text-teks outline-none placeholder:text-teks-redup focus:border-merah";

export const kotakError =
  "flex items-start gap-2.5 rounded-xl border-2 border-merah bg-awan px-3.5 py-3 text-sm font-medium text-bahaya";

/** Lembar putih untuk isi halaman. */
export const lembar = "permukaan-awan rounded-3xl p-5 sm:p-7";
