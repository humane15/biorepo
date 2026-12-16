import { describe, expect, it } from "vitest";
import {
  formKoreksi,
  isiOtomatis,
  periksaDari,
  periksaPosisi,
  sarankanPosisi,
  susunPayload,
  wellLamaDariJson,
  type BarisTabung,
  type FormInput,
  type Konteks,
} from "./inputManual";

// Box 1: HPV Shelf 3 Rak 1. Box 2: HPV Shelf 3 Rak 1 box 2. Box 3: ILI Shelf 2. Box 4: TB Shelf 1.
const boxes = [
  { id: 1, freezer: "C2", shelf: 3, rak: 1, slot: 1, no_box: 1 },
  { id: 2, freezer: "C2", shelf: 3, rak: 1, slot: 1, no_box: 2 },
  { id: 3, freezer: "C2", shelf: 2, rak: 1, slot: 1, no_box: 1 },
  { id: 4, freezer: "C2", shelf: 1, rak: 1, slot: 1, no_box: 1 },
];
const rak = [
  { shelf: 3, rak: 1, penyakit_kode: "HPV" },
  { shelf: 2, rak: 1, penyakit_kode: "ILI" },
  { shelf: 1, rak: 1, penyakit_kode: "TB" },
];
const konteks = (ubah: Partial<Konteks> = {}): Konteks => ({
  boxes,
  rak,
  // peta_terisi() memuat tabung DAN data lama.
  terisi: new Map([
    [1, new Set([1, 2, 6])],
    [4, new Set([1])],
  ]),
  wellLama: wellLamaDariJson({ "1": { "6": "A106" }, "4": { "1": "A101" } }),
  asal: null,
  ...ubah,
});
const baris = (posisi: string, jenis: BarisTabung["jenis"] = "RAW", dari = ""): BarisTabung => ({
  kunci: posisi + jenis,
  id: null,
  jenis,
  posisi,
  dari,
  otomatis: false,
});
const form = (ubah: Partial<FormInput> = {}): FormInput => ({
  tahun: 2026,
  no_sampel: "1116",
  penyakit_kode: "HPV",
  bulan_terima: "",
  jenis_pemeriksaan: "PCR HPV",
  hasil: " ",
  subtipe: "",
  tabung: [baris("C23111-03")],
  ...ubah,
});

describe("periksaPosisi", () => {
  const cek = (kode: string, lain: string[] = [], k = konteks()) => {
    const { status, boleh, teks } = periksaPosisi(kode, "HPV", lain, k);
    return [status, boleh, teks];
  };

  it("menilai setiap keadaan well", () => {
    expect(cek("C23111-05")).toEqual(["kosong", true, "Kosong"]);
    expect(cek("C23111-06")).toEqual(["lama", true, "Data lama A106, akan diganti"]);
    expect(cek("C23111-01")).toEqual(["terisi", false, "Sudah terisi"]);
    expect(cek("C22111-01")).toEqual(["rak_salah", false, "Bukan rak HPV (Shelf 3 Rak 1)"]);
    expect(cek("C23111-05", ["C23111-05"])).toEqual(["dobel", false, "Dipakai baris lain"]);
    expect(cek("C29999-99")).toEqual(["tidak_valid", false, "Kode tidak valid, contoh C23111-05"]);
    expect(cek("")).toEqual(["belum_diisi", false, "Isi posisi"]);
  });

  it("huruf kecil dan spasi tetap dikenali, juga saat membandingkan dengan baris lain", () => {
    expect(periksaPosisi(" c23111-05 ", "HPV", [], konteks()).posisi).toEqual({
      box_id: 1, well: 5, kode_lokasi: "C23111-05",
    });
    expect(cek("c23111-05", ["C23111-05 "])[0]).toBe("dobel");
  });

  it("saat koreksi, posisi asal sampel itu sendiri tetap boleh walau raknya sudah berganti penyakit", () => {
    const asal = { penyakit_kode: "HPV", posisi: new Set(["C23111-01"]), dari: new Set<string>() };
    expect(cek("C23111-01", [], konteks({ asal }))).toEqual(["kosong", true, "Posisi sekarang"]);
    expect(cek("C23111-01", [], konteks({ asal, rak: [] }))[1]).toBe(true);
    // Penyakitnya ikut dikoreksi: tabung harus pindah ke rak penyakit yang baru.
    expect(periksaPosisi("C23111-01", "ILI", [], konteks({ asal })).status).toBe("rak_salah");
  });
});

describe("periksaDari", () => {
  it("opsional, dan harus well yang masih berisi data lama", () => {
    expect(periksaDari("", konteks())).toMatchObject({ boleh: true, posisi: null });
    expect(periksaDari("c21111-01", konteks())).toMatchObject({
      boleh: true, teks: "Data lama A101, akan dikosongkan", posisi: { box_id: 4, well: 1 },
    });
    expect(periksaDari("C23111-01", konteks())).toMatchObject({ boleh: false, teks: "Tidak ada data lama di well ini" });
    expect(periksaDari("abc", konteks()).boleh).toBe(false);
    const asal = { penyakit_kode: "HPV", posisi: new Set<string>(), dari: new Set(["C21111-02"]) };
    expect(periksaDari("C21111-02", konteks({ asal })).boleh).toBe(true);
  });
});

describe("sarankanPosisi", () => {
  it("well kosong berdampingan pertama, melewati tabung dan data lama", () => {
    expect(sarankanPosisi(2, "HPV", konteks(), null)).toEqual(["C23111-03", "C23111-04"]);
    expect(sarankanPosisi(4, "HPV", konteks(), null)).toEqual(["C23111-07", "C23111-08", "C23111-09", "C23111-10"]);
  });

  it("melanjutkan setelah posisi terakhir walau ada celah di depan", () => {
    expect(sarankanPosisi(1, "HPV", konteks(), "C23111-40")).toEqual(["C23111-41"]);
    expect(sarankanPosisi(1, "HPV", konteks(), "C23111-81")).toEqual(["C23112-01"]);
  });

  it("kembali dari awal bila tidak ada lagi tempat setelahnya", () => {
    expect(sarankanPosisi(1, "HPV", konteks(), "C23112-81")).toEqual(["C23111-03"]);
  });

  it("tidak menyarankan well yang sudah dipakai baris lain di form", () => {
    expect(sarankanPosisi(1, "HPV", konteks(), null, ["c23111-03"])).toEqual(["C23111-04"]);
  });

  it("null bila rak penuh atau penyakit belum punya rak", () => {
    const penuh = new Set(Array.from({ length: 81 }, (_, i) => i + 1));
    expect(sarankanPosisi(1, "HPV", konteks({ terisi: new Map([[1, penuh], [2, penuh]]) }), null)).toBeNull();
    expect(sarankanPosisi(1, "KUL", konteks(), null)).toBeNull();
  });
});

describe("isiOtomatis", () => {
  const auto = (jenis: BarisTabung["jenis"]) => ({ ...baris("", jenis), otomatis: true });

  it("mengisi baris otomatis berdampingan, tidak menyentuh baris yang diketik petugas", () => {
    const hasil = isiOtomatis([auto("DNA_RNA"), baris("C23111-04"), auto("ALIQUOT")], "HPV", konteks(), null);
    expect(hasil.map((b) => b.posisi)).toEqual(["C23111-07", "C23111-04", "C23111-08"]);
  });

  it("dikosongkan bila penyakit belum dipilih atau raknya penuh", () => {
    expect(isiOtomatis([{ ...auto("RAW"), posisi: "C23111-03" }], "", konteks(), null)[0].posisi).toBe("");
  });
});

describe("susunPayload", () => {
  it("merapikan nomor dan mengosongkan teks opsional yang tidak diisi", () => {
    for (const no of [" 1116 ", "1116.0"]) {
      expect(susunPayload(form({ no_sampel: no }), konteks())).toEqual({
        ok: true,
        data: {
          no_sampel: "1116", penyakit_kode: "HPV", jenis_pemeriksaan: "PCR HPV",
          bulan_terima: null, hasil: null, subtipe: null,
          tabung: [{ id: null, jenis: "RAW", box_id: 1, well: 3, dari: null }],
        },
      });
    }
  });

  it("membawa well asal data lama", () => {
    const h = susunPayload(form({ tabung: [baris("C23111-03", "RAW", "C21111-01")] }), konteks());
    expect(h).toMatchObject({ ok: true, data: { tabung: [{ dari: { box_id: 4, well: 1 } }] } });
  });

  it("menolak isian yang belum lengkap dengan pesan yang menyebut masalahnya", () => {
    const pesan = (ubah: Partial<FormInput>) => {
      const h = susunPayload(form(ubah), konteks());
      return h.ok ? null : h.pesan;
    };
    expect(pesan({ no_sampel: "  " })).toContain("Nomor sampel");
    expect(pesan({ penyakit_kode: "" })).toContain("penyakit");
    expect(pesan({ tahun: 1999 })).toContain("Tahun");
    expect(pesan({ tahun: NaN })).toContain("Tahun");
    expect(pesan({ tabung: [] })).toContain("tabung");
    expect(pesan({ tabung: [baris("C23111-03"), baris("C23111-01", "ALIQUOT")] })).toBe(
      "Posisi tabung 2 (Aliquot): Sudah terisi.",
    );
    expect(pesan({ tabung: [baris("C23111-03"), baris("C23111-03", "ALIQUOT")] })).toContain("Dipakai baris lain");
    expect(pesan({ tabung: [baris("C23111-03", "RAW", "C21111-01"), baris("C23111-04", "RAW", "c21111-01")] })).toContain(
      "well lama yang sama",
    );
  });
});

describe("formKoreksi", () => {
  const sampel = {
    no_sampel: "1116", tahun: 2026, penyakit_kode: "HPV", bulan_terima: null,
    jenis_pemeriksaan: "PCR HPV", hasil: "Positif", subtipe: null,
  };

  it("mengisi form dari sampel, dan kolom Dari hanya untuk well lama di posisi lain", () => {
    const { awal, asal } = formKoreksi(
      sampel,
      [
        { id: "t1", jenis: "RAW", kode_lokasi: "C23111-05" },
        { id: "t2", jenis: "ALIQUOT", kode_lokasi: "C23111-03" },
      ],
      [
        { tabung_id: "t1", kode_lokasi: "C23111-05" }, // data lama diganti di tempat
        { tabung_id: "t2", kode_lokasi: "C21111-01" }, // dipindah dari sini
      ],
    );
    expect(awal).toMatchObject({ no_sampel: "1116", bulan_terima: "", hasil: "Positif", subtipe: "" });
    expect(awal.tabung.map((b) => [b.id, b.posisi, b.dari, b.otomatis])).toEqual([
      ["t1", "C23111-05", "", false],
      ["t2", "C23111-03", "C21111-01", false],
    ]);
    expect(asal.posisi).toEqual(new Set(["C23111-05", "C23111-03"]));
  });

  it("form yang tidak diubah tetap lolos walau posisinya kini tercatat terisi", () => {
    const { awal, asal } = formKoreksi(
      sampel,
      [{ id: "t1", jenis: "RAW", kode_lokasi: "C23111-01" }],
      [{ tabung_id: "t1", kode_lokasi: "C21111-01" }],
    );
    const hasil = susunPayload(awal, konteks({ asal, wellLama: new Map() }));
    expect(hasil.ok && hasil.data.tabung).toEqual([
      { id: "t1", jenis: "RAW", box_id: 1, well: 1, dari: { box_id: 4, well: 1 } },
    ]);
  });

  it("tabung yang dipindah dari well yang dulu digantinya boleh menyebut well itu sebagai asal", () => {
    const { awal, asal } = formKoreksi(
      sampel,
      [{ id: "t1", jenis: "RAW", kode_lokasi: "C23111-01" }],
      [{ tabung_id: "t1", kode_lokasi: "C23111-01" }],
    );
    const pindah = { ...awal, tabung: [{ ...awal.tabung[0], posisi: "C23111-05", dari: "C23111-01" }] };
    expect(susunPayload(pindah, konteks({ asal })).ok).toBe(true);
  });
});
