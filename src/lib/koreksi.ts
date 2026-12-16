/**
 * Koreksi input manual. Aturan bolehKoreksi HARUS sama dengan kunci_untuk_koreksi
 * di supabase/migrations/20261216000011_input_manual.sql (database tetap yang memutuskan).
 */
import { pesanErrorAksi } from "@/lib/aksi";
import type { Peran } from "@/types/database";

const TANGGAL_WIB = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "2026-12-16" menurut WIB. */
export const tanggalWib = (d: Date) => TANGGAL_WIB.format(d);

/** Petugas: input miliknya di hari yang sama. Admin: semua input manual. */
export function bolehKoreksi(
  s: { sumber: string; dibuat_oleh: string | null; dibuat_pada: string },
  saya: { id: string; peran: Peran },
  sekarang: Date,
): boolean {
  if (s.sumber !== "MANUAL") return false;
  if (saya.peran === "admin") return true;
  return (
    saya.peran === "petugas" &&
    s.dibuat_oleh === saya.id &&
    tanggalWib(new Date(s.dibuat_pada)) === tanggalWib(sekarang)
  );
}

/**
 * Pesan untuk error input, ubah, dan hapus. `hitungUlang` berarti isi freezer atau
 * pembagian rak berubah sejak form dibuka, jadi posisi perlu disarankan ulang.
 */
export function pesanErrorInput(pesan: string | undefined): { hitungUlang: boolean; teks: string } {
  const [kode, nilai] = (pesan ?? "").split(":");
  const tetap = (teks: string) => ({ hitungUlang: false, teks });
  const ulang = (teks: string) => ({ hitungUlang: true, teks });
  switch (kode) {
    case "WELL_TERISI":
      return ulang(`Well ${nilai} sudah terisi tabung lain. Pilih well lain, lalu simpan lagi.`);
    case "RAK_TIDAK_SESUAI":
      return ulang("Ada posisi di luar rak penyakit ini. Periksa posisi tabung, lalu simpan lagi.");
    case "WELL_LAMA_TIDAK_ADA":
      return ulang(`Well ${nilai} tidak berisi data lama. Periksa kolom Dari well lama.`);
    case "DUPLIKAT":
      return tetap(`Nomor sampel ${nilai} sudah tercatat untuk tahun itu. Periksa nomornya.`);
    case "NOMOR_KOSONG":
      return tetap("Nomor sampel wajib diisi.");
    case "TAHUN_TIDAK_VALID":
      return tetap("Tahun tidak valid.");
    case "PENYAKIT_TIDAK_DIKENAL":
      return tetap("Penyakit tidak ditemukan. Muat ulang halaman.");
    case "TANPA_TABUNG":
      return tetap("Tambahkan minimal satu tabung.");
    case "WELL_TIDAK_VALID":
      return tetap("Posisi tabung tidak valid. Periksa kode lokasinya.");
    case "TIDAK_DITEMUKAN":
      return tetap("Sampel ini tidak ditemukan atau sudah berubah. Muat ulang halaman.");
    case "BUKAN_INPUT_MANUAL":
      return tetap("Sampel hasil import Excel tidak bisa dikoreksi di sini.");
    case "BUKAN_MILIK_ANDA":
      return tetap("Sampel ini diinput petugas lain. Minta petugas itu atau admin untuk mengoreksinya.");
    case "LEWAT_HARI":
      return tetap("Input ini sudah lewat hari. Minta admin untuk mengoreksinya.");
    case "TABUNG_SUDAH_DIPAKAI":
      return tetap(
        "Tabung sampel ini sudah pernah dipindah, dipinjam, atau dikeluarkan, jadi jenis dan posisinya tidak bisa dikoreksi dan sampelnya tidak bisa dihapus. Gunakan menu Mutasi Tabung.",
      );
    case "ALASAN_WAJIB":
      return tetap("Alasan wajib diisi.");
    default:
      return tetap(pesanErrorAksi(pesan).replace(/^Aksi gagal/, "Gagal menyimpan"));
  }
}
