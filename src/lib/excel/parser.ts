/**
 * Parser file Excel kiriman instalasi (contoh: docs/BIOREPOSITORI APR-JUN 2026 (1).xlsx).
 * Fungsi murni: menerima isi sheet sebagai array 2D (keluaran SheetJS sheet_to_json
 * dengan header: 1), sehingga bisa diuji tanpa browser.
 */
import type { JenisTabung } from "@/types/database";
import { URUTAN_JENIS } from "@/lib/idTabung";

export type KodePenyakit = "ILI" | "HPV" | "MAL" | "TB" | "PER" | "DIF" | "FIL";

/** Jenis pemeriksaan di file → kode penyakit di tabel penyakit. */
const PEMETAAN_PEMERIKSAAN: Record<string, KodePenyakit> = {
  "PCR IS": "ILI",
  "PCR HPV": "HPV",
  "PCR MALARIA": "MAL",
  "PCR TB": "TB",
  "PCR PERTUSIS": "PER",
  "PCR DIFTERI": "DIF",
  "PCR FILARIA": "FIL",
};

export type SampelExcel = {
  sheet: string;
  /** Nomor baris di Excel (mulai 1), untuk pesan error. */
  baris: number;
  no_sampel: string;
  penyakit_kode: KodePenyakit;
  jenis_pemeriksaan: string;
  bulan_terima: string | null;
  hasil: string | null;
  subtipe: string | null;
  /** Tabung yang ada, urut DNA_RNA, RAW, ALIQUOT, SLIDE. */
  tabung: JenisTabung[];
};

export type MasalahBaris = {
  sheet: string;
  baris: number | null;
  no_sampel: string | null;
  pesan: string;
};

export type HasilSheet = {
  nama: string;
  /** false bila header "NOMOR SAMPEL" tidak ditemukan; sheet tidak bisa diimpor. */
  bisaDiimpor: boolean;
  /** Sheet berisi lebih dari satu jenis pemeriksaan (rekap), dilewati secara default. */
  gabungan: boolean;
  jenisPemeriksaan: string[];
  sampel: SampelExcel[];
  masalah: MasalahBaris[];
};

const normalHeader = (v: unknown) =>
  String(v ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();

function teksAtauNull(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const t = String(v).replace(/\s+/g, " ").trim();
  return t === "" ? null : t;
}

/** Nomor sampel dibaca sebagai teks tanpa ".0". Mengembalikan null bila kosong. */
export function normalisasiNomor(v: unknown): { nomor: string | null; error?: string } {
  if (v === null || v === undefined) return { nomor: null };
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return { nomor: null, error: "Nomor sampel tidak valid" };
    if (!Number.isInteger(v)) {
      return { nomor: String(v), error: `Nomor sampel ${v} bukan bilangan bulat` };
    }
    return { nomor: String(v) };
  }
  const t = String(v).trim();
  if (t === "") return { nomor: null };
  return { nomor: t.replace(/^(\d+)\.0+$/, "$1") };
}

/** Tanda tabung: "v" berarti ada; kosong atau spasi berarti tidak ada; selain itu error. */
export function bacaTanda(v: unknown): { ada: boolean; error?: string } {
  if (v === null || v === undefined) return { ada: false };
  const t = String(v).trim();
  if (t === "") return { ada: false };
  if (t.toLowerCase() === "v") return { ada: true };
  return { ada: false, error: `berisi "${t}", seharusnya "v" atau kosong` };
}

export function petakanPemeriksaan(v: unknown): KodePenyakit | null {
  return PEMETAAN_PEMERIKSAAN[normalHeader(v)] ?? null;
}

/** `opsional`: file lama tidak punya kolom ini. */
const KOLOM_TABUNG: { header: string; jenis: JenisTabung; label: string; opsional?: boolean }[] = [
  { header: "DNA/RNA", jenis: "DNA_RNA", label: "DNA/RNA" },
  { header: "RAW SAMPEL", jenis: "RAW", label: "RAW SAMPEL" },
  { header: "SLIDE", jenis: "SLIDE", label: "SLIDE" },
  { header: "ALIQUOT", jenis: "ALIQUOT", label: "ALIQUOT", opsional: true },
];

const DAFTAR = new Intl.ListFormat("id");
const BATAS_CARI_HEADER = 30;

/**
 * Membaca satu sheet.
 * @param barisAwal nomor baris Excel untuk rows[0] (biasanya 1).
 */
export function parseSheet(nama: string, rows: unknown[][], barisAwal = 1): HasilSheet {
  const hasil: HasilSheet = {
    nama,
    bisaDiimpor: false,
    gabungan: false,
    jenisPemeriksaan: [],
    sampel: [],
    masalah: [],
  };

  const iHeader = rows
    .slice(0, BATAS_CARI_HEADER)
    .findIndex((r) => Array.isArray(r) && r.some((c) => normalHeader(c) === "NOMOR SAMPEL"));
  if (iHeader < 0) {
    hasil.masalah.push({
      sheet: nama,
      baris: null,
      no_sampel: null,
      pesan: 'Kolom "NOMOR SAMPEL" tidak ditemukan',
    });
    return hasil;
  }

  const header = rows[iHeader].map(normalHeader);
  const cari = (h: string, mulai = 0) => header.indexOf(h, mulai);
  const kolom = {
    bulan: cari("PENERIMAAN SAMPEL"),
    nomor: cari("NOMOR SAMPEL"),
    pemeriksaan: cari("JENIS PEMERIKSAAN"),
    hasil: cari("HASIL"),
    subtipe: -1,
    tabung: KOLOM_TABUNG.map((k) => ({ ...k, i: cari(k.header) })).filter((k) => !k.opsional || k.i >= 0),
  };
  kolom.subtipe = kolom.hasil >= 0 ? cari("HASIL", kolom.hasil + 1) : -1;

  const wajib: [string, number][] = [
    ["JENIS PEMERIKSAAN", kolom.pemeriksaan],
    ...kolom.tabung.map((k): [string, number] => [k.header, k.i]),
  ];
  const hilang = wajib.filter(([, i]) => i < 0).map(([h]) => h);
  if (hilang.length > 0) {
    hasil.masalah.push({
      sheet: nama,
      baris: iHeader + barisAwal,
      no_sampel: null,
      pesan: `Kolom tidak ditemukan: ${hilang.join(", ")}`,
    });
    return hasil;
  }
  hasil.bisaDiimpor = true;

  const kolomData = [
    kolom.bulan,
    kolom.nomor,
    kolom.pemeriksaan,
    kolom.hasil,
    kolom.subtipe,
    ...kolom.tabung.map((k) => k.i),
  ].filter((i) => i >= 0);
  const jenisDitemukan = new Set<string>();

  rows.slice(iHeader + 1).forEach((row, idx) => {
    const r = Array.isArray(row) ? row : [];
    const baris = iHeader + 1 + idx + barisAwal;
    if (kolomData.every((i) => teksAtauNull(r[i]) === null)) return; // baris kosong

    const lapor = (pesan: string, no: string | null) =>
      hasil.masalah.push({ sheet: nama, baris, no_sampel: no, pesan });

    const { nomor, error: errNomor } = normalisasiNomor(r[kolom.nomor]);
    if (!nomor) {
      lapor("Nomor sampel kosong", null);
      return;
    }
    if (errNomor) {
      lapor(errNomor, nomor);
      return;
    }

    const pemeriksaan = teksAtauNull(r[kolom.pemeriksaan]);
    if (pemeriksaan) jenisDitemukan.add(pemeriksaan);
    const penyakit = petakanPemeriksaan(pemeriksaan);
    if (!penyakit) {
      lapor(
        pemeriksaan
          ? `Jenis pemeriksaan "${pemeriksaan}" tidak dikenal`
          : "Jenis pemeriksaan kosong",
        nomor,
      );
      return;
    }

    const tabung: JenisTabung[] = [];
    const errTanda: string[] = [];
    for (const k of kolom.tabung) {
      const t = bacaTanda(r[k.i]);
      if (t.error) errTanda.push(`Kolom ${k.label} ${t.error}`);
      if (t.ada) tabung.push(k.jenis);
    }
    if (errTanda.length > 0) {
      lapor(errTanda.join("; "), nomor);
      return;
    }
    if (tabung.length === 0) {
      lapor(`Tidak ada tabung (${DAFTAR.format(kolom.tabung.map((k) => k.label))} kosong)`, nomor);
      return;
    }
    tabung.sort((a, b) => URUTAN_JENIS.indexOf(a) - URUTAN_JENIS.indexOf(b));

    hasil.sampel.push({
      sheet: nama,
      baris,
      no_sampel: nomor,
      penyakit_kode: penyakit,
      jenis_pemeriksaan: pemeriksaan!,
      bulan_terima: kolom.bulan >= 0 ? teksAtauNull(r[kolom.bulan]) : null,
      hasil: kolom.hasil >= 0 ? teksAtauNull(r[kolom.hasil]) : null,
      subtipe: kolom.subtipe >= 0 ? teksAtauNull(r[kolom.subtipe]) : null,
      tabung,
    });
  });

  hasil.jenisPemeriksaan = [...jenisDitemukan].sort();
  hasil.gabungan = jenisDitemukan.size > 1;
  return hasil;
}

export type HasilGabung = {
  sampel: SampelExcel[];
  masalah: MasalahBaris[];
  /** Nomor sampel yang muncul lebih dari sekali di sheet terpilih (hanya yang pertama dipakai). */
  dobelDalamFile: MasalahBaris[];
};

/** Menggabungkan sheet terpilih dan menandai nomor sampel yang muncul lebih dari sekali. */
export function gabungkanSheet(sheets: HasilSheet[]): HasilGabung {
  const pertama = new Map<string, SampelExcel>();
  const dobelDalamFile: MasalahBaris[] = [];
  const sampel: SampelExcel[] = [];

  for (const sh of sheets) {
    for (const s of sh.sampel) {
      const ada = pertama.get(s.no_sampel);
      if (ada) {
        dobelDalamFile.push({
          sheet: s.sheet,
          baris: s.baris,
          no_sampel: s.no_sampel,
          pesan: `Nomor sampel sudah ada di sheet ${ada.sheet} baris ${ada.baris}`,
        });
        continue;
      }
      pertama.set(s.no_sampel, s);
      sampel.push(s);
    }
  }

  return { sampel, masalah: sheets.flatMap((s) => s.masalah), dobelDalamFile };
}
