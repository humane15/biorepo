/**
 * Ukuran kertas stiker label A4. Ubah di sini kalau memakai merek/ukuran stiker lain.
 * Default: 4 kolom × 13 baris, label 48,5 × 21,2 mm (52 label per lembar).
 */
export const LABEL_A4 = {
  kolom: 4,
  baris: 13,
  lebarMm: 48.5,
  tinggiMm: 21.2,
  /** Jarak dari tepi kertas ke label pertama. */
  margin: { atasMm: 10.7, kiriMm: 8 },
  /** Jarak antar label. */
  jarak: { kolomMm: 0, barisMm: 0 },
} as const;

export const LABEL_PER_LEMBAR = LABEL_A4.kolom * LABEL_A4.baris;

/**
 * Membagi label ke lembar-lembar A4. `mulaiDari` (1-based) dipakai untuk lembar
 * stiker yang sebagian sudah terpakai: posisi sebelum itu dibiarkan kosong (null).
 */
export function bagiLembar<T>(item: T[], mulaiDari = 1, perLembar = LABEL_PER_LEMBAR): (T | null)[][] {
  const kosong = Math.min(Math.max(Math.floor(mulaiDari) - 1, 0), perLembar - 1);
  const semua: (T | null)[] = [...Array<null>(kosong).fill(null), ...item];
  const lembar: (T | null)[][] = [];
  for (let i = 0; i < semua.length; i += perLembar) lembar.push(semua.slice(i, i + perLembar));
  return lembar;
}

/** Batas sampel per cetak, supaya alamat halaman label tidak terlalu panjang. */
export const MAKS_SAMPEL_LABEL = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Membaca /label?sampel=<id>,<id>; null bila isinya tidak sah. */
export function bacaIdSampel(v: string | string[] | undefined): string[] | null {
  if (typeof v !== "string") return null;
  const id = [...new Set(v.split(","))];
  return id.length <= MAKS_SAMPEL_LABEL && id.every((x) => UUID.test(x)) ? id : null;
}
