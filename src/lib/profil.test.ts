import { describe, expect, it } from "vitest";
import { inisial, namaAwal } from "./profil";

describe("namaAwal", () => {
  it("memakai nama dari metadata akun bila ada", () => {
    expect(namaAwal({ email: "es@lab.go.id", user_metadata: { nama: "Es Ramadona" } })).toBe(
      "Es Ramadona",
    );
    expect(namaAwal({ email: "x@y.z", user_metadata: { full_name: " Budi " } })).toBe("Budi");
  });

  it("jatuh ke bagian depan email", () => {
    expect(namaAwal({ email: "petugas.lab@labkesmas.id", user_metadata: {} })).toBe("petugas.lab");
  });

  it("tetap memberi nama kalau email kosong", () => {
    expect(namaAwal({})).toBe("Pengguna");
  });
});

describe("inisial", () => {
  it("dua huruf dari dua kata pertama", () => {
    expect(inisial("Es Ramadona")).toBe("ER");
    expect(inisial("admin")).toBe("AD");
    expect(inisial("  ")).toBe("?");
  });
});
