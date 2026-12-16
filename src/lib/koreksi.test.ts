import { describe, expect, it } from "vitest";
import { bolehKoreksi, pesanErrorInput, tanggalWib } from "./koreksi";

const petugas = { id: "u1", peran: "petugas" } as const;
const admin = { id: "u9", peran: "admin" } as const;
const input = (dibuat_pada: string, sumber = "MANUAL") => ({ sumber, dibuat_oleh: "u1", dibuat_pada });

describe("bolehKoreksi", () => {
  it("petugas hanya di tanggal WIB yang sama, admin kapan saja", () => {
    const malam = input("2026-12-16T23:30:00+07:00");
    const lewatTengahMalam = new Date("2026-12-17T00:30:00+07:00");
    expect(bolehKoreksi(malam, petugas, lewatTengahMalam)).toBe(false);
    expect(bolehKoreksi(malam, admin, lewatTengahMalam)).toBe(true);
  });

  it("memakai tanggal WIB, bukan UTC", () => {
    expect(tanggalWib(new Date("2026-12-15T17:30:00Z"))).toBe("2026-12-16");
    const dini = input("2026-12-16T00:30:00+07:00"); // masih 15 Des di UTC
    expect(bolehKoreksi(dini, petugas, new Date("2026-12-16T23:30:00+07:00"))).toBe(true);
  });

  it("menolak input orang lain, hasil import, dan viewer", () => {
    const pagi = "2026-12-16T08:00:00+07:00";
    const siang = new Date("2026-12-16T12:00:00+07:00");
    expect(bolehKoreksi(input(pagi), { id: "u2", peran: "petugas" }, siang)).toBe(false);
    expect(bolehKoreksi(input(pagi, "IMPORT"), admin, siang)).toBe(false);
    expect(bolehKoreksi(input(pagi), { id: "u1", peran: "viewer" }, siang)).toBe(false);
  });
});

describe("pesanErrorInput", () => {
  it("menghitung ulang posisi hanya bila isi freezer yang berubah", () => {
    expect(pesanErrorInput("WELL_TERISI:C23111-05")).toMatchObject({ hitungUlang: true });
    expect(pesanErrorInput("WELL_TERISI:C23111-05").teks).toContain("C23111-05");
    expect(pesanErrorInput("RAK_TIDAK_SESUAI:1116").hitungUlang).toBe(true);
    expect(pesanErrorInput("DUPLIKAT:1116").hitungUlang).toBe(false);
    expect(pesanErrorInput("DUPLIKAT:1116").teks).toContain("1116");
  });

  it("setiap kode error punya pesan sendiri, bukan kode mentah", () => {
    const kode = [
      "TIDAK_LOGIN", "TIDAK_BOLEH", "TAHUN_TIDAK_VALID", "NOMOR_KOSONG", "PENYAKIT_TIDAK_DIKENAL:X",
      "TANPA_TABUNG:1", "WELL_TIDAK_VALID", "WELL_LAMA_TIDAK_ADA:C21111-01", "TIDAK_DITEMUKAN",
      "BUKAN_INPUT_MANUAL", "BUKAN_MILIK_ANDA", "LEWAT_HARI", "TABUNG_SUDAH_DIPAKAI:1", "ALASAN_WAJIB",
    ];
    for (const k of kode) expect(pesanErrorInput(k).teks).not.toContain(k.split(":")[0]);
    expect(pesanErrorInput("LEWAT_HARI").teks).toBe("Input ini sudah lewat hari. Minta admin untuk mengoreksinya.");
  });

  it("gangguan jaringan", () => {
    expect(pesanErrorInput("TypeError: Failed to fetch").teks).toContain("koneksi");
  });
});
