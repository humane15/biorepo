/** Mengenali isi kotak pencarian: kode lokasi, ID tabung (scan label), atau nomor sampel. */
import { parseIdTabung, type IdTabung } from "@/lib/idTabung";
import { parseKodeLokasi, type Lokasi } from "@/lib/lokasi";

export type Pencarian =
  | { jenis: "lokasi"; lokasi: Lokasi }
  | { jenis: "idTabung"; id: IdTabung }
  | { jenis: "nomor"; nomor: string }
  | { jenis: "kosong" };

export function kenaliPencarian(teks: string): Pencarian {
  const t = teks.trim();
  if (!t) return { jenis: "kosong" };
  const lokasi = parseKodeLokasi(t);
  if (lokasi) return { jenis: "lokasi", lokasi };
  const id = parseIdTabung(t);
  if (id) return { jenis: "idTabung", id };
  return { jenis: "nomor", nomor: t.replace(/^(\d+)\.0+$/, "$1") };
}
