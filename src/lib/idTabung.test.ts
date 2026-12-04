import { describe, expect, it } from "vitest";
import { formatIdTabung, parseIdTabung } from "./idTabung";

describe("ID tabung", () => {
  it("format TAHUN-NOMOR-JENIS", () => {
    expect(formatIdTabung({ tahun: 2026, no_sampel: "1116", jenis: "RAW" })).toBe("2026-1116-RAW");
    expect(formatIdTabung({ tahun: 2026, no_sampel: "1116", jenis: "DNA_RNA" })).toBe(
      "2026-1116-DNA_RNA",
    );
  });

  it("parse bolak-balik, termasuk input scanner huruf kecil", () => {
    expect(parseIdTabung("2026-1116-DNA_RNA")).toEqual({
      tahun: 2026,
      no_sampel: "1116",
      jenis: "DNA_RNA",
    });
    expect(parseIdTabung(" 2026-1116-raw ")?.jenis).toBe("RAW");
  });

  it("menolak teks yang bukan ID tabung", () => {
    expect(parseIdTabung("C21113-05")).toBeNull();
    expect(parseIdTabung("1116")).toBeNull();
    expect(parseIdTabung("2026--RAW")).toBeNull();
    expect(parseIdTabung("2026-1116-PLASMA")).toBeNull();
  });
});
