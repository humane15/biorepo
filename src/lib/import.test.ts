import { describe, expect, it } from "vitest";
import type { SampelExcel } from "@/lib/excel/parser";
import { dataSimpan, pesanErrorImport, susunPratinjau } from "./import";
import type { BoxPenempatan } from "./penempatan";

const PENYAKIT = [
  { kode: "ILI", nama: "ILI SARI & COVID-19" },
  { kode: "HPV", nama: "HPV" },
];
const RAK = [
  { shelf: 1, rak: 1, penyakit_kode: "ILI" },
  { shelf: 2, rak: 1, penyakit_kode: "HPV" },
];
const BOXES: BoxPenempatan[] = [
  { id: 1, freezer: "C2", shelf: 1, rak: 1, slot: 1, no_box: 1 },
  { id: 2, freezer: "C2", shelf: 2, rak: 1, slot: 1, no_box: 1 },
];

function sampel(no: string, kode: SampelExcel["penyakit_kode"], tabung: SampelExcel["tabung"]) {
  return {
    sheet: "x",
    baris: 2,
    no_sampel: no,
    penyakit_kode: kode,
    jenis_pemeriksaan: "PCR",
    bulan_terima: "April",
    hasil: "Negatif",
    subtipe: null,
    tabung,
  } satisfies SampelExcel;
}

describe("susunPratinjau", () => {
  it("memisahkan duplikat database, menempatkan sisanya, dan meringkas per penyakit", () => {
    const p = susunPratinjau({
      sampel: [
        sampel("1", "ILI", ["DNA_RNA", "RAW"]),
        sampel("2", "ILI", ["DNA_RNA"]),
        sampel("3", "HPV", ["DNA_RNA"]),
        sampel("4", "TB", ["DNA_RNA"]),
      ],
      penyakit: PENYAKIT,
      boxes: BOXES,
      rak: RAK,
      terisi: new Map([[1, new Set([1])]]),
      nomorDiDb: new Set(["2"]),
    });

    expect(p.duplikatDb.map((s) => s.no_sampel)).toEqual(["2"]);
    expect(p.gagal.map((g) => [g.sampel.no_sampel, g.alasan])).toEqual([
      ["4", "Penyakit TB belum ada di tabel penyakit"],
    ]);
    expect(p.siap.map((s) => s.posisi.map((x) => `${x.kode_lokasi}:${x.jenis}`))).toEqual([
      ["C21111-02:DNA_RNA", "C21111-03:RAW"],
      ["C22111-01:DNA_RNA"],
    ]);
    expect(p.jumlahTabung).toBe(3);
    expect(p.ringkasan[0]).toMatchObject({
      kode: "ILI",
      lokasi: "Shelf 1 Rak 1",
      jumlahSampel: 1,
      tabung: { DNA_RNA: 1, RAW: 1, ALIQUOT: 0, SLIDE: 0 },
      kodePertama: "C21111-02",
      kodeTerakhir: "C21111-03",
    });
  });

  it("rak penuh masuk daftar gagal", () => {
    const penuh = new Map([[2, new Set(Array.from({ length: 81 }, (_, i) => i + 1))]]);
    const p = susunPratinjau({
      sampel: [sampel("9", "HPV", ["DNA_RNA"])],
      penyakit: PENYAKIT,
      boxes: BOXES,
      rak: RAK,
      terisi: penuh,
      nomorDiDb: new Set(),
    });
    expect(p.siap).toEqual([]);
    expect(p.gagal[0].alasan).toBe("Rak HPV penuh");
  });

  it("penyakit tanpa rak masuk daftar gagal dengan alasannya", () => {
    const p = susunPratinjau({
      sampel: [sampel("9", "HPV", ["DNA_RNA"])],
      penyakit: PENYAKIT,
      boxes: BOXES,
      rak: RAK.filter((r) => r.penyakit_kode !== "HPV"),
      terisi: new Map(),
      nomorDiDb: new Set(),
    });
    expect(p.gagal[0].alasan).toBe("HPV belum punya rak");
  });

  it("dataSimpan hanya membawa field yang dibutuhkan fungsi database", () => {
    const p = susunPratinjau({
      sampel: [sampel("1", "ILI", ["DNA_RNA"])],
      penyakit: PENYAKIT,
      boxes: BOXES,
      rak: RAK,
      terisi: new Map(),
      nomorDiDb: new Set(),
    });
    expect(dataSimpan(p.siap)).toEqual([
      {
        no_sampel: "1",
        penyakit_kode: "ILI",
        jenis_pemeriksaan: "PCR",
        bulan_terima: "April",
        hasil: "Negatif",
        subtipe: null,
        tabung: [{ jenis: "DNA_RNA", box_id: 1, well: 1 }],
      },
    ]);
  });
});

describe("pesanErrorImport", () => {
  it("mengenali well terisi dan duplikat", () => {
    expect(pesanErrorImport("WELL_TERISI:C21111-05").jenis).toBe("well_terisi");
    expect(pesanErrorImport("WELL_TERISI:C21111-05").teks).toContain("C21111-05");
    expect(pesanErrorImport("DUPLIKAT:1116").jenis).toBe("duplikat");
    expect(pesanErrorImport("aneh").jenis).toBe("lain");
  });
});
