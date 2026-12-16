import { describe, expect, it } from "vitest";
import { aksiTersedia, catatanWajib, pesanErrorAksi } from "./aksi";

describe("aksiTersedia", () => {
  it("mengikuti tabel aksi per status untuk admin", () => {
    expect(aksiTersedia("MENUNGGU", "admin")).toEqual(["SIMPAN", "PINDAH", "MUSNAH"]);
    expect(aksiTersedia("TERSIMPAN", "admin")).toEqual(["PINJAM", "DISTRIBUSI", "PINDAH", "MUSNAH"]);
    expect(aksiTersedia("DIPINJAM", "admin")).toEqual(["KEMBALI", "DISTRIBUSI", "MUSNAH"]);
    expect(aksiTersedia("DIDISTRIBUSI", "admin")).toEqual([]);
    expect(aksiTersedia("DIMUSNAHKAN", "admin")).toEqual([]);
  });

  it("petugas tidak bisa memusnahkan, viewer tidak punya aksi", () => {
    expect(aksiTersedia("TERSIMPAN", "petugas")).toEqual(["PINJAM", "DISTRIBUSI", "PINDAH"]);
    expect(aksiTersedia("TERSIMPAN", "viewer")).toEqual([]);
  });
});

describe("catatanWajib", () => {
  it("wajib untuk pinjam, distribusi, musnah, pindah", () => {
    expect(["SIMPAN", "PINJAM", "KEMBALI", "DISTRIBUSI", "MUSNAH", "PINDAH"].filter((a) =>
      catatanWajib(a as never),
    )).toEqual(["PINJAM", "DISTRIBUSI", "MUSNAH", "PINDAH"]);
  });
});

describe("pesanErrorAksi", () => {
  it("menerjemahkan kode error database", () => {
    expect(pesanErrorAksi("RAK_TIDAK_SESUAI:1116")).toContain("1116");
    expect(pesanErrorAksi("WAJIB_SHELF_BAWAH")).toContain("Shelf 1");
    expect(pesanErrorAksi("WELL_TERISI:C21111-01")).toContain("C21111-01");
    expect(pesanErrorAksi("HANYA_ADMIN")).toBe("Aksi ini hanya untuk admin.");
    expect(pesanErrorAksi("TypeError: Failed to fetch")).toContain("koneksi");
  });
});
