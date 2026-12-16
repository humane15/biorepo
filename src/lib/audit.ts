/** Logika murni untuk halaman Audit Trail. */
import { LABEL_AKSI } from "@/lib/aksi";
import { labelTabung, rapikanNomor } from "@/lib/idTabung";
import type { Database, JenisTabung } from "@/types/database";

export const BARIS_PER_HALAMAN = 50;

export const LABEL_AKSI_AUDIT: Record<string, string> = {
  IMPORT: "Import",
  ...LABEL_AKSI,
  KOSONGKAN_LAMA: "Kosongkan well lama",
  UBAH_SAMPEL: "Koreksi sampel",
  HAPUS_SAMPEL: "Hapus sampel",
  ATUR_RAK: "Atur rak",
};

type BarisAudit = Pick<
  Database["public"]["Views"]["v_audit"]["Row"],
  "aksi" | "no_sampel" | "tahun" | "jenis" | "urutan" | "kode_lokasi" | "kode_lama"
>;

/** Yang terkena aksi: tabung, sampel, rak, atau data lama. */
export function subjekAudit(r: BarisAudit): string {
  if (r.no_sampel) {
    const tabung = r.jenis ? ` ${labelTabung({ jenis: r.jenis as JenisTabung, urutan: r.urutan ?? 1 })}` : "";
    return `${r.no_sampel}/${r.tahun}${tabung}`;
  }
  if (r.aksi === "ATUR_RAK") return r.kode_lokasi ?? "-";
  return `Data lama ${r.kode_lama ?? "-"}`;
}

export type FilterAudit = {
  dari: string | null;
  sampai: string | null;
  aksi: string | null;
  pengguna: string | null;
  nomor: string | null;
  halaman: number;
};

type Params = Record<string, string | string[] | undefined>;

const satu = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || null;
const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Membaca filter dari URL; nilai yang tidak sah diabaikan. */
export function bacaFilterAudit(p: Params): FilterAudit {
  const dari = satu(p.dari);
  const sampai = satu(p.sampai);
  const aksi = satu(p.aksi);
  const pengguna = satu(p.pengguna);
  const halaman = Number(satu(p.halaman));
  return {
    dari: dari && TANGGAL.test(dari) ? dari : null,
    sampai: sampai && TANGGAL.test(sampai) ? sampai : null,
    aksi: aksi && aksi in LABEL_AKSI_AUDIT ? aksi : null,
    pengguna: pengguna && UUID.test(pengguna) ? pengguna : null,
    nomor: rapikanNomor(satu(p.nomor)?.slice(0, 50) ?? "") || null,
    halaman: Number.isInteger(halaman) && halaman > 1 ? halaman : 1,
  };
}

/** Batas waktu untuk filter tanggal (WIB, UTC+7). `sampai` inklusif sampai akhir hari. */
export function rentangTanggal(dari: string | null, sampai: string | null) {
  let akhir: string | null = null;
  if (sampai) {
    const d = new Date(`${sampai}T00:00:00+07:00`);
    d.setUTCDate(d.getUTCDate() + 1);
    akhir = d.toISOString();
  }
  return {
    mulai: dari ? new Date(`${dari}T00:00:00+07:00`).toISOString() : null,
    akhir,
  };
}

/** URL halaman audit dengan filter yang sama dan halaman tertentu. */
export function urlAudit(f: FilterAudit, halaman: number): string {
  const q = new URLSearchParams();
  if (f.dari) q.set("dari", f.dari);
  if (f.sampai) q.set("sampai", f.sampai);
  if (f.aksi) q.set("aksi", f.aksi);
  if (f.pengguna) q.set("pengguna", f.pengguna);
  if (f.nomor) q.set("nomor", f.nomor);
  if (halaman > 1) q.set("halaman", String(halaman));
  const s = q.toString();
  return s ? `/audit?${s}` : "/audit";
}
