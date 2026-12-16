import { describe, expect, it } from "vitest";
import { menuUntuk } from "@/components/layout/menu";
import { bolehAturRak, bolehImport, bolehKelolaPengguna, bolehMutasi, pesanIzin } from "./peran";

describe("aturan peran", () => {
  it("import dan mutasi untuk admin & petugas, kelola pengguna hanya admin", () => {
    expect([bolehImport("admin"), bolehImport("petugas"), bolehImport("viewer")]).toEqual([true, true, false]);
    expect([bolehMutasi("admin"), bolehMutasi("petugas"), bolehMutasi("viewer")]).toEqual([true, true, false]);
    expect([bolehAturRak("admin"), bolehAturRak("petugas"), bolehAturRak("viewer")]).toEqual([true, false, false]);
    expect([bolehKelolaPengguna("admin"), bolehKelolaPengguna("petugas")]).toEqual([true, false]);
  });

  it("menu mengikuti peran", () => {
    const label = (p: Parameters<typeof menuUntuk>[0]) => menuUntuk(p).map((m) => m.label);
    expect(label("viewer")).toEqual(["Dashboard", "Peta Freezer C2", "Audit Trail", "Laporan"]);
    expect(label("petugas")).toEqual([
      "Dashboard",
      "Peta Freezer C2",
      "Import Sampel",
      "Input Manual",
      "Mutasi Tabung",
      "Audit Trail",
      "Laporan",
    ]);
    expect(label("admin").slice(-2)).toEqual(["Pengaturan Rak", "Pengguna"]);
  });

  it("menerjemahkan error izin database", () => {
    expect(pesanIzin('new row violates row-level security policy for table "sampel"')).toContain("izin");
    expect(pesanIzin("permission denied for table tabung")).toContain("izin");
    expect(pesanIzin("DUPLIKAT:1")).toBeNull();
  });
});
