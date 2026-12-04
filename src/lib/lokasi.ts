/** Batas struktur Freezer C2. */
export const STRUKTUR = {
  shelf: 5,
  rak: 4,
  slot: 4,
  box: 3,
  well: 81,
  kolomGrid: 9,
} as const;

export type Lokasi = {
  freezer: string;
  shelf: number;
  rak: number;
  slot: number;
  no_box: number;
  well: number;
};

function dalamRentang(n: number, maks: number) {
  return Number.isInteger(n) && n >= 1 && n <= maks;
}

export function lokasiValid(l: Lokasi): boolean {
  return (
    /^[A-Z][0-9]$/.test(l.freezer) &&
    dalamRentang(l.shelf, STRUKTUR.shelf) &&
    dalamRentang(l.rak, STRUKTUR.rak) &&
    dalamRentang(l.slot, STRUKTUR.slot) &&
    dalamRentang(l.no_box, STRUKTUR.box) &&
    dalamRentang(l.well, STRUKTUR.well)
  );
}

/**
 * Membentuk kode lokasi, sama dengan kolom kode_lokasi di view v_tabung.
 * Contoh: C2, shelf 1, rak 1, slot 1, box 3, well 5 → "C21113-05".
 */
export function formatKodeLokasi(l: Lokasi): string {
  if (!lokasiValid(l)) {
    throw new Error(`Lokasi tidak valid: ${JSON.stringify(l)}`);
  }
  return `${l.freezer}${l.shelf}${l.rak}${l.slot}${l.no_box}-${String(l.well).padStart(2, "0")}`;
}

/** Kebalikan formatKodeLokasi. Mengembalikan null kalau kode tidak sah. */
export function parseKodeLokasi(kode: string): Lokasi | null {
  const m = /^([A-Z][0-9])([0-9])([0-9])([0-9])([0-9])-([0-9]{2})$/.exec(
    kode.trim().toUpperCase(),
  );
  if (!m) return null;
  const lokasi: Lokasi = {
    freezer: m[1],
    shelf: Number(m[2]),
    rak: Number(m[3]),
    slot: Number(m[4]),
    no_box: Number(m[5]),
    well: Number(m[6]),
  };
  return lokasiValid(lokasi) ? lokasi : null;
}

/** Posisi well di grid 9x9 (baris dan kolom mulai dari 1). Well 1 di kiri atas. */
export function posisiGrid(well: number): { baris: number; kolom: number } {
  if (!dalamRentang(well, STRUKTUR.well)) throw new Error(`Well tidak valid: ${well}`);
  return {
    baris: Math.floor((well - 1) / STRUKTUR.kolomGrid) + 1,
    kolom: ((well - 1) % STRUKTUR.kolomGrid) + 1,
  };
}
