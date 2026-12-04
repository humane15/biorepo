import { describe, expect, it } from "vitest";
import { apakahRutePublik, tujuanAman } from "./navigasi";

describe("tujuanAman", () => {
  it("menerima path internal", () => {
    expect(tujuanAman("/peta")).toBe("/peta");
    expect(tujuanAman("/audit?aksi=PINJAM")).toBe("/audit?aksi=PINJAM");
  });

  it("menolak URL luar dan nilai aneh", () => {
    expect(tujuanAman("https://contoh.com")).toBe("/");
    expect(tujuanAman("//contoh.com")).toBe("/");
    expect(tujuanAman("/\\contoh.com")).toBe("/");
    expect(tujuanAman(null)).toBe("/");
  });

  it("tidak mengalihkan kembali ke halaman login", () => {
    expect(tujuanAman("/login")).toBe("/");
  });
});

describe("apakahRutePublik", () => {
  it("hanya /login yang publik", () => {
    expect(apakahRutePublik("/login")).toBe(true);
    expect(apakahRutePublik("/")).toBe(false);
    expect(apakahRutePublik("/loginx")).toBe(false);
  });
});
