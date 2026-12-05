/** Logika murni untuk Dashboard. */
import { nomorBulan, SINGKATAN_BULAN } from "@/lib/bulan";

export type BarisPerBulan = { bulan_terima: string | null; jumlah_sampel: number; jumlah_tabung: number };
export type TitikBulan = { label: string; bulan: number | null; jumlah_sampel: number; jumlah_tabung: number };

/**
 * Menggabungkan variasi penulisan bulan ("Juni", "juni ", "Jun") menjadi 12 titik Jan–Des.
 * Bulan yang tidak dikenali dikumpulkan di titik "Lainnya" (hanya bila ada).
 */
export function gabungPerBulan(baris: BarisPerBulan[]): TitikBulan[] {
  const titik: TitikBulan[] = SINGKATAN_BULAN.map((label, i) => ({
    label,
    bulan: i + 1,
    jumlah_sampel: 0,
    jumlah_tabung: 0,
  }));
  const lain: TitikBulan = { label: "Lainnya", bulan: null, jumlah_sampel: 0, jumlah_tabung: 0 };
  for (const b of baris) {
    const n = nomorBulan(b.bulan_terima);
    const t = n ? titik[n - 1] : lain;
    t.jumlah_sampel += Number(b.jumlah_sampel);
    t.jumlah_tabung += Number(b.jumlah_tabung);
  }
  return lain.jumlah_tabung > 0 || lain.jumlah_sampel > 0 ? [...titik, lain] : titik;
}

/** Batas atas sumbu yang "bulat" (1, 2, 5 × 10^n) supaya garis bantu mudah dibaca. */
export function batasAtas(maks: number): number {
  if (maks <= 0) return 1;
  const pangkat = 10 ** Math.floor(Math.log10(maks));
  for (const k of [1, 2, 5, 10]) if (k * pangkat >= maks) return k * pangkat;
  return 10 * pangkat;
}
