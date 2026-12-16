import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import {
  bacaTanda,
  gabungkanSheet,
  normalisasiNomor,
  parseSheet,
  type HasilSheet,
} from "./parser";

const FILE_CONTOH = resolve(__dirname, "../../../docs/BIOREPOSITORI APR-JUN 2026 (1).xlsx");

function bacaSemuaSheet(path: string): HasilSheet[] {
  const wb = XLSX.read(readFileSync(path));
  return wb.SheetNames.map((nama) => {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[nama], {
      header: 1,
      defval: null,
      raw: true,
      blankrows: true,
    });
    return parseSheet(nama, rows);
  });
}

describe("file contoh BIOREPOSITORI APR-JUN 2026", () => {
  let sheets: HasilSheet[];
  const sheet = (nama: string) => sheets.find((s) => s.nama === nama)!;

  beforeAll(() => {
    sheets = bacaSemuaSheet(FILE_CONTOH);
  });

  it("membaca jumlah sampel tiap sheet penyakit tanpa error", () => {
    const jumlah = Object.fromEntries(sheets.map((s) => [s.nama, s.sampel.length]));
    expect(jumlah).toMatchObject({
      "ILI SARI": 237,
      PERTUSIS: 12,
      MALARIA: 81,
      HPV: 182,
      TB: 36,
    });
    for (const nama of ["ILI SARI", "PERTUSIS", "MALARIA", "HPV", "TB"]) {
      expect(sheet(nama).masalah).toEqual([]);
      expect(sheet(nama).gabungan).toBe(false);
    }
  });

  it("menandai sheet rekap sebagai gabungan", () => {
    const rekap = sheet("TW II 2026 (2)");
    expect(rekap.gabungan).toBe(true);
    expect(rekap.sampel).toHaveLength(548);
  });

  it("memetakan jenis pemeriksaan ke penyakit", () => {
    expect(new Set(sheet("ILI SARI").sampel.map((s) => s.penyakit_kode))).toEqual(new Set(["ILI"]));
    expect(sheet("MALARIA").sampel[0].penyakit_kode).toBe("MAL");
    expect(sheet("PERTUSIS").sampel[0].penyakit_kode).toBe("PER");
    expect(sheet("TB").sampel[0].penyakit_kode).toBe("TB");
    expect(sheet("HPV").sampel[0].penyakit_kode).toBe("HPV");
  });

  it("sampel 1116: DNA/RNA + RAW, SLIDE berisi spasi dianggap kosong, subtipe terbaca", () => {
    const s = sheet("ILI SARI").sampel.find((x) => x.no_sampel === "1116")!;
    expect(s.tabung).toEqual(["DNA_RNA", "RAW"]);
    expect(s.hasil).toBe("Positif Flu B");
    expect(s.subtipe).toBe("Positif Victoria");
    expect(s.bulan_terima).toBe("April");
    expect(s.baris).toBe(4);
  });

  it("nomor sampel disimpan sebagai teks tanpa .0", () => {
    const semua = sheets.flatMap((s) => s.sampel);
    expect(semua.every((s) => /^\d+$/.test(s.no_sampel))).toBe(true);
  });

  it("menandai nomor dobel di file asli: 2109 tercatat dua kali di sheet HPV", () => {
    const penyakit = sheets.filter((s) => !s.gabungan);
    const g = gabungkanSheet(penyakit);
    expect(g.sampel).toHaveLength(547);
    expect(g.dobelDalamFile).toEqual([
      {
        sheet: "HPV",
        baris: 128,
        no_sampel: "2109",
        pesan: "Nomor sampel sudah ada di sheet HPV baris 85",
      },
    ]);
  });

  it("ikut memilih sheet rekap membuat semua sampelnya terdeteksi dobel", () => {
    const g = gabungkanSheet(sheets);
    expect(g.sampel).toHaveLength(547);
    expect(g.dobelDalamFile).toHaveLength(1 + 548);
  });
});

describe("parseSheet dengan data buatan", () => {
  const HEADER = [
    "NO",
    "PENERIMAAN SAMPEL",
    "NOMOR SAMPEL",
    "JENIS PEMERIKSAAN",
    "DNA/RNA",
    "SLIDE",
    "RAW SAMPEL",
    "HASIL",
    "HASIL",
    null,
    99,
  ];

  it("header tidak harus di baris pertama; nomor baris Excel tetap benar", () => {
    const rows = [
      ["Rekap triwulan"],
      [],
      HEADER,
      [1, "Juli", 3001.0, "PCR TB", "v", null, null, "Negatif", null, 1],
    ];
    const h = parseSheet("TB", rows);
    expect(h.sampel).toHaveLength(1);
    expect(h.sampel[0]).toMatchObject({ no_sampel: "3001", baris: 4, tabung: ["DNA_RNA"] });
  });

  it("melaporkan jenis pemeriksaan tidak dikenal, tanda aneh, dan sampel tanpa tabung", () => {
    const rows = [
      HEADER,
      [1, "Juli", 1, "PCR Dengue", "v", null, null, "Negatif", null],
      [2, "Juli", 2, "PCR HPV", "x", null, null, "Negatif", null],
      [3, "Juli", 3, "PCR HPV", " ", null, null, "Negatif", null],
      [4, "Juli", null, "PCR HPV", "v", null, null, "Negatif", null],
      [5, "Juli", 5, "pcr  hpv", "V", "v", null, "Negatif", null],
      [null, null, null, null, null, null, null, null, null, 7],
    ];
    const h = parseSheet("HPV", rows);
    expect(h.masalah.map((m) => [m.baris, m.pesan])).toEqual([
      [2, 'Jenis pemeriksaan "PCR Dengue" tidak dikenal'],
      [3, 'Kolom DNA/RNA berisi "x", seharusnya "v" atau kosong'],
      [4, "Tidak ada tabung (DNA/RNA, RAW SAMPEL, dan SLIDE kosong)"],
      [5, "Nomor sampel kosong"],
    ]);
    expect(h.sampel).toHaveLength(1);
    expect(h.sampel[0]).toMatchObject({ no_sampel: "5", tabung: ["DNA_RNA", "SLIDE"] });
  });

  it("sheet tanpa header NOMOR SAMPEL tidak bisa diimpor", () => {
    const h = parseSheet("Catatan", [["Isi bebas"], ["lain"]]);
    expect(h.bisaDiimpor).toBe(false);
    expect(h.masalah[0].pesan).toContain("NOMOR SAMPEL");
  });
});

describe("helper", () => {
  it("normalisasiNomor", () => {
    expect(normalisasiNomor(1114)).toEqual({ nomor: "1114" });
    expect(normalisasiNomor("1114.0")).toEqual({ nomor: "1114" });
    expect(normalisasiNomor(" 1114 ")).toEqual({ nomor: "1114" });
    expect(normalisasiNomor("1 116.0")).toEqual({ nomor: "1116" });
    expect(normalisasiNomor(" hpv 12a ")).toEqual({ nomor: "HPV12A" }); // sama dengan hasil scan barcode
    expect(normalisasiNomor(null)).toEqual({ nomor: null });
    expect(normalisasiNomor(1114.5).error).toBeDefined();
  });

  it("bacaTanda", () => {
    expect(bacaTanda("v").ada).toBe(true);
    expect(bacaTanda(" V ").ada).toBe(true);
    expect(bacaTanda("   ").ada).toBe(false);
    expect(bacaTanda(null).ada).toBe(false);
    expect(bacaTanda("ok").error).toBeDefined();
  });
});

describe("kolom ALIQUOT dan penyakit baru", () => {
  const header = ["NOMOR SAMPEL", "JENIS PEMERIKSAAN", "DNA/RNA", "SLIDE", "RAW SAMPEL"];

  it("kolom ALIQUOT bertanda v menjadi tabung aliquot", () => {
    const h = parseSheet("HPV", [
      [...header, "ALIQUOT"],
      [1116, "PCR HPV", "v", null, null, "v"],
      [1117, "PCR HPV", null, null, null, "v"],
      [1118, "PCR HPV", "v", null, null, null],
    ]);
    expect(h.masalah).toEqual([]);
    expect(h.sampel.map((s) => s.tabung)).toEqual([["DNA_RNA", "ALIQUOT"], ["ALIQUOT"], ["DNA_RNA"]]);
  });

  it("file tanpa kolom ALIQUOT tetap bisa diimpor", () => {
    const h = parseSheet("HPV", [header, [1116, "PCR HPV", "v", null, null]]);
    expect([h.bisaDiimpor, h.masalah, h.sampel[0].tabung]).toEqual([true, [], ["DNA_RNA"]]);
  });

  it("mengenali difteri dan filaria", () => {
    const h = parseSheet("REKAP", [header, [1, "PCR DIFTERI", "v"], [2, "PCR Filaria", "v"]]);
    expect(h.sampel.map((s) => s.penyakit_kode)).toEqual(["DIF", "FIL"]);
  });
});
