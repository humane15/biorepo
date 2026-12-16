import { describe, expect, it } from "vitest";
import { bacaPilihan, susunIsiBox, urlDariLokasi, urlPeta, type TabungDiWell } from "./peta";

const tabung = (well: number, status: TabungDiWell["status"]): TabungDiWell => ({
  id: `t${well}`,
  no_sampel: String(1000 + well),
  tahun: 2026,
  penyakit: "HPV",
  jenis: "DNA_RNA",
  urutan: 1,
  status,
  beku_cair: 0,
  hasil: null,
  subtipe: null,
  bulan_terima: null,
  kode_lokasi: `C22111-${String(well).padStart(2, "0")}`,
  well,
  penyakit_kode: "HPV",
  perlu_pindah: false,
  sampel_id: "s1",
  sumber: "IMPORT",
  dibuat_oleh: null,
  dibuat_pada: "2026-12-16T01:00:00Z",
});

describe("susunIsiBox", () => {
  it("menghasilkan 81 sel dengan keadaan sesuai status dan well lama", () => {
    const sel = susunIsiBox(
      [tabung(1, "MENUNGGU"), tabung(2, "TERSIMPAN"), tabung(3, "DIPINJAM"), tabung(4, "DIDISTRIBUSI")],
      [{ id: 9, well: 5, kode_lama: "A105" }],
    );
    expect(sel).toHaveLength(81);
    expect(sel.slice(0, 6).map((s) => s.keadaan)).toEqual([
      "menunggu",
      "tersimpan",
      "dipinjam",
      "kosong", // tabung yang sudah didistribusi tidak menempati well
      "lama",
      "kosong",
    ]);
    expect(sel[4].wellLama?.kode_lama).toBe("A105");
    expect(sel[80]).toEqual({ well: 81, keadaan: "kosong" });
  });
});

describe("URL peta", () => {
  it("membaca pilihan dengan nilai aman", () => {
    const p = (q: string) => bacaPilihan(new URLSearchParams(q));
    expect(p("shelf=2&rak=3&slot=4&box=2&well=81")).toEqual({ shelf: 2, rak: 3, slot: 4, box: 2, well: 81 });
    expect(p("")).toEqual({ shelf: 1, rak: 1, slot: 1, box: 1, well: null });
    expect(p("shelf=9&box=x&well=0")).toEqual({ shelf: 1, rak: 1, slot: 1, box: 1, well: null });
  });

  it("membentuk URL dari pilihan dan dari kode lokasi", () => {
    expect(urlPeta({ shelf: 1, rak: 1, slot: 1, box: 3 })).toBe("/peta?shelf=1&rak=1&slot=1&box=3");
    expect(urlDariLokasi({ freezer: "C2", shelf: 1, rak: 1, slot: 1, no_box: 3, well: 5 })).toBe(
      "/peta?shelf=1&rak=1&slot=1&box=3&well=5",
    );
  });
});
