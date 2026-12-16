/**
 * Aturan aksi tabung. HARUS sama dengan fungsi aksi_tabung / pindah_tabung
 * di supabase/migrations/20261206000005_peta.sql (database tetap yang memutuskan).
 */
import { pesanIzin } from "@/lib/peran";
import type { AksiMutasi, Peran, StatusTabung } from "@/types/database";

/** Aksi yang bisa dipilih petugas dari panel detail. */
export type AksiPetugas = Exclude<AksiMutasi, "IMPORT">;

export const AKSI_PER_STATUS: Record<StatusTabung, AksiPetugas[]> = {
  MENUNGGU: ["SIMPAN", "PINDAH", "MUSNAH"],
  TERSIMPAN: ["PINJAM", "DISTRIBUSI", "PINDAH", "MUSNAH"],
  DIPINJAM: ["KEMBALI", "DISTRIBUSI", "MUSNAH"],
  DIDISTRIBUSI: [],
  DIMUSNAHKAN: [],
};

export const LABEL_AKSI: Record<AksiPetugas, string> = {
  SIMPAN: "Konfirmasi simpan",
  PINJAM: "Pinjam",
  KEMBALI: "Kembalikan",
  DISTRIBUSI: "Distribusi",
  MUSNAH: "Musnahkan",
  PINDAH: "Pindah",
};

/** Kalimat hasil setelah aksi berhasil (sama kata kerjanya dengan tombol). */
export const HASIL_AKSI: Record<AksiPetugas, string> = {
  SIMPAN: "Tersimpan",
  PINJAM: "Dipinjam",
  KEMBALI: "Dikembalikan",
  DISTRIBUSI: "Didistribusikan",
  MUSNAH: "Dimusnahkan",
  PINDAH: "Dipindahkan",
};

/** Petunjuk isi catatan untuk tiap aksi. */
export const PETUNJUK_CATATAN: Record<AksiPetugas, string> = {
  SIMPAN: "Opsional, misalnya nama petugas yang menaruh tabung.",
  PINJAM: "Siapa yang meminjam dan untuk keperluan apa.",
  KEMBALI: "Opsional, misalnya kondisi tabung saat kembali.",
  DISTRIBUSI: "Tujuan pengiriman dan nomor surat bila ada.",
  MUSNAH: "Alasan pemusnahan.",
  PINDAH: "Alasan pemindahan.",
};

export const LABEL_STATUS: Record<StatusTabung, string> = {
  MENUNGGU: "Menunggu",
  TERSIMPAN: "Tersimpan",
  DIPINJAM: "Dipinjam",
  DIDISTRIBUSI: "Didistribusi",
  DIMUSNAHKAN: "Dimusnahkan",
};

const CATATAN_WAJIB: AksiPetugas[] = ["PINJAM", "DISTRIBUSI", "MUSNAH", "PINDAH"];

export function catatanWajib(aksi: AksiPetugas): boolean {
  return CATATAN_WAJIB.includes(aksi);
}

/** Aksi yang boleh ditampilkan untuk tabung berstatus tertentu dan peran pengguna. */
export function aksiTersedia(status: StatusTabung, peran: Peran): AksiPetugas[] {
  if (peran === "viewer") return [];
  return AKSI_PER_STATUS[status].filter((a) => a !== "MUSNAH" || peran === "admin");
}

/** Menerjemahkan kode error dari aksi_tabung / pindah_tabung / kosongkan_well_lama. */
export function pesanErrorAksi(pesan: string | undefined): string {
  const [kode, nilai] = (pesan ?? "").split(":");
  switch (kode) {
    case "STATUS_TIDAK_SESUAI":
      return `Status tabung ${nilai} sudah berubah. Data dimuat ulang; periksa lalu coba lagi.`;
    case "CATATAN_WAJIB":
      return "Catatan wajib diisi untuk aksi ini.";
    case "HANYA_ADMIN":
      return "Aksi ini hanya untuk admin.";
    case "TIDAK_BOLEH":
      return "Akun Anda hanya bisa melihat data.";
    case "RAK_TIDAK_SESUAI":
      return `Rak ini bukan untuk penyakit sampel ${nilai}. Pilih rak yang sesuai.`;
    case "WAJIB_SHELF_BAWAH":
      return "TB hanya boleh di Shelf 1 (paling bawah) karena bioresiko.";
    case "RAK_TIDAK_VALID":
      return "Rak tidak ditemukan. Muat ulang halaman.";
    case "WELL_TERISI":
      return `Well ${nilai} sudah terisi. Pilih well kosong lain.`;
    case "WELL_SAMA":
      return "Well tujuan sama dengan posisi sekarang.";
    case "TABUNG_TIDAK_DITEMUKAN":
    case "TIDAK_DITEMUKAN":
      return "Data tidak ditemukan atau sudah berubah. Muat ulang halaman.";
    case "TIDAK_LOGIN":
      return "Sesi login berakhir. Muat ulang halaman lalu masuk lagi.";
    case "ADMIN_TERAKHIR":
      return "Harus ada minimal satu admin. Jadikan pengguna lain admin lebih dulu.";
    case "PERAN_TIDAK_VALID":
      return "Peran tidak dikenal.";
    case "NAMA_WAJIB":
      return "Nama wajib diisi.";
    default:
      if (pesanIzin(pesan)) return pesanIzin(pesan)!;
      if (/fetch|network/i.test(pesan ?? "")) {
        return "Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.";
      }
      return `Aksi gagal: ${pesan || "kesalahan tidak diketahui"}.`;
  }
}
