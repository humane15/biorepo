/**
 * Membaca file Excel di browser. SheetJS dimuat dinamis supaya tidak
 * membebani halaman lain.
 */
import { parseSheet, type HasilSheet } from "./parser";

export const UKURAN_MAKS_MB = 10;

export async function bacaFileExcel(file: File): Promise<HasilSheet[]> {
  if (file.size > UKURAN_MAKS_MB * 1024 * 1024) {
    throw new Error(`File lebih dari ${UKURAN_MAKS_MB} MB. Pastikan ini file kiriman instalasi.`);
  }
  const XLSX = await import("xlsx");
  let wb;
  try {
    wb = XLSX.read(await file.arrayBuffer(), { dense: true });
  } catch {
    throw new Error("File tidak bisa dibaca. Pastikan formatnya Excel (.xlsx atau .xls).");
  }

  return wb.SheetNames.map((nama) => {
    const ws = wb.Sheets[nama];
    const ref = ws["!ref"];
    const barisAwal = ref ? XLSX.utils.decode_range(ref).s.r + 1 : 1;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: null,
      raw: true,
      blankrows: true,
    });
    return parseSheet(nama, rows, barisAwal);
  });
}
