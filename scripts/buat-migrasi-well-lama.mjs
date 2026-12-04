#!/usr/bin/env node
/**
 * Membuat supabase/migrations/20261205000003_well_lama_data.sql dari docs/KODE BIOREPO.xlsx.
 *
 * File Excel itu berisi data identitas pasien. Skrip ini HANYA mengambil:
 *   - kolom "KODE BARU"     → kode lokasi (contoh C21111-01)
 *   - kolom "KODE BIOREPO"  → kode lama (contoh A101)
 * dan hanya memeriksa apakah kolom nomor sampel terisi (well dianggap terpakai).
 * Nama, NIK, alamat, tanggal lahir, kontak, dan hasil TIDAK dibaca.
 *
 * Pemakaian: node scripts/buat-migrasi-well-lama.mjs [path-excel]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import * as XLSX from "xlsx";

const sumber = resolve(process.argv[2] ?? "docs/KODE BIOREPO.xlsx");
const tujuan = resolve("supabase/migrations/20261205000003_well_lama_data.sql");

const normal = (v) => String(v ?? "").replace(/\s+/g, " ").trim().toUpperCase();
const KODE = /^(C2)([1-5])([1-4])([1-4])([1-3])-(\d{2})$/;

const wb = XLSX.read(readFileSync(sumber));
const baris = [];
const perShelf = {};
const sudah = new Set();

for (const nama of wb.SheetNames) {
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[nama], { header: 1, defval: null, raw: true });
  const header = (rows[0] ?? []).map(normal);
  const iKodeBaru = header.indexOf("KODE BARU");
  const iKodeLama = header.indexOf("KODE BIOREPO");
  const iNomor = header.indexOf("NO SAMPEL");
  // Hanya sheet per shelf yang punya ketiga kolom ini.
  if (iKodeBaru < 0 || iKodeLama < 0 || iNomor < 0 || iNomor >= iKodeBaru) continue;

  for (const r of rows.slice(1)) {
    // Kolom nomor sampel bisa terpecah ke beberapa sel sebelum KODE BARU.
    const terpakai = r
      .slice(iNomor, iKodeBaru)
      .some((v) => v !== null && String(v).trim() !== "");
    if (!terpakai) continue;

    const kode = normal(r[iKodeBaru]);
    const m = KODE.exec(kode);
    if (!m) throw new Error(`Kode lokasi tidak sah di sheet "${nama}": "${kode}"`);
    if (sudah.has(kode)) throw new Error(`Kode lokasi dobel: ${kode}`);
    sudah.add(kode);

    const kodeLama = r[iKodeLama] == null ? null : String(r[iKodeLama]).trim() || null;
    const [, freezer, shelf, rak, slot, box, well] = m;
    baris.push({ freezer, shelf: +shelf, rak: +rak, slot: +slot, box: +box, well: +well, kodeLama });
    perShelf[shelf] = (perShelf[shelf] ?? 0) + 1;
  }
}

if (baris.length === 0) throw new Error("Tidak ada well terpakai yang ditemukan.");

const teks = (v) => (v == null ? "null" : `'${v.replace(/'/g, "''")}'`);
const nilai = baris
  .map((b) => `  ('${b.freezer}', ${b.shelf}, ${b.rak}, ${b.slot}, ${b.box}, ${b.well}, ${teks(b.kodeLama)})`)
  .join(",\n");

const sql = `-- =====================================================
-- Tahap 2 / Migrasi 3: data well_lama
-- DIBUAT OTOMATIS oleh scripts/buat-migrasi-well-lama.mjs dari KODE BIOREPO.xlsx.
-- Hanya berisi posisi dan kode lama; tidak ada data identitas pasien.
-- Jumlah: ${baris.length} well (${Object.entries(perShelf)
  .map(([s, n]) => `Shelf ${s}: ${n}`)
  .join(", ")})
-- =====================================================

insert into well_lama (box_id, well, kode_lama)
select b.id, v.well, v.kode_lama
from (values
${nilai}
) as v(freezer, shelf, rak, slot, no_box, well, kode_lama)
join box b
  on b.freezer = v.freezer
 and b.shelf = v.shelf
 and b.rak = v.rak
 and b.slot = v.slot
 and b.no_box = v.no_box
on conflict (box_id, well) do nothing;

-- Pemeriksaan: hasilnya harus ${baris.length}.
-- select count(*) from well_lama;
`;

writeFileSync(tujuan, sql);
console.log(`Ditulis ${tujuan}`);
console.log(`Total ${baris.length} well:`, perShelf);
