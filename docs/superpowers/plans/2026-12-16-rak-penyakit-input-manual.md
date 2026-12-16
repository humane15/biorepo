# Rak per Penyakit, Aliquot, dan Input Manual: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Petugas bisa mencatat sampel lewat form tanpa Excel, dan admin bisa mengatur rak mana untuk penyakit apa.

**Architecture:** Aturan "satu penyakit = satu shelf" diganti tabel `rak_penyakit`. Semua aturan ditegakkan fungsi dan trigger Postgres; logika TypeScript murni di `src/lib` hanya menyiapkan saran dan pesan. Input, koreksi, dan hapus masing-masing satu RPC yang berjalan dalam satu transaksi.

**Tech Stack:** Next.js 16.5 (App Router, `cacheComponents`), React 19, Supabase/Postgres 17, Tailwind 4, Vitest. Tidak ada dependensi baru.

**Spec:** `docs/superpowers/specs/2026-12-15-rak-penyakit-input-manual-design.md`

## Global Constraints

- Next.js versi ini berbeda dari yang umum dikenal. Baca panduan terkait di `node_modules/next/dist/docs/` sebelum menulis kode halaman.
- Teks UI, nama fungsi, dan komentar memakai bahasa Indonesia, mengikuti kode yang ada.
- Warna hanya dari token di `src/app/globals.css`. Teks tombol fuchsia memakai navy. Pakai ulang `tombolUtama`, `tombolKedua`, `tombolBahaya`, `kotakError` dari `src/components/ui.ts`.
- Jangan commit atau menampilkan isi `docs/KODE BIOREPO.xlsx` (data pasien).
- Susunan rak awal: Shelf 1 TB (Rak 1-4); Shelf 2 ILI (1-4); Shelf 3 HPV (1-4); Shelf 4 PER (1-2), DIF (3-4); Shelf 5 MAL (1-2), FIL (3), KUL (4).
- Penyakit `wajib_shelf_bawah` (TB) hanya boleh di Shelf 1, ditolak oleh database.
- ID tabung urutan 1 tidak berubah: `2026-1116-RAW`. Urutan berikutnya: `2026-1116-ALIQUOT-2`.
- "Hari yang sama" selalu dihitung dengan zona `Asia/Jakarta`.
- API Supabase memotong hasil di 1.000 baris. Data seluruh freezer (1.101 well lama, peta terisi) harus lewat RPC yang mengembalikan satu `jsonb`.
- `create or replace function` mengembalikan fungsi ke `security invoker` bila `security definer` tidak ditulis lagi. Migrasi 8 membuat `pindah_tabung` dan `aksi_tabung` definer, jadi penggantinya wajib menulis `security definer set search_path = public`.
- Supabase memberi semua hak atas tabel baru ke `anon` dan `authenticated`. Tiap tabel baru: aktifkan RLS, `revoke all ... from anon, authenticated`, lalu `grant select ... to authenticated`. Tiap fungsi baru: `revoke execute ... from public, anon`, lalu grant ke `authenticated`.
- Setiap task selesai dengan `npm test`, `npm run lint`, dan `npm run build` bersih.

## Review Focus

1. Dua petugas menyimpan ke well yang sama: yang kedua mendapat `WELL_TERISI`, isian form-nya tidak hilang, dan posisi disarankan ulang (Task 5, 7).
2. Enter ditekan dua kali: hanya satu sampel tercatat (Task 5, 7).
3. Nomor sampel diketik dengan spasi atau hasil salin `1116.0`: dianggap sama dengan `1116` (Task 5, 6).
4. Edit yang menukar posisi dua tabung dalam sampel yang sama berhasil, tidak ditolak karena well "terisi" (Task 5).
5. Hapus input ketika well data lamanya sudah dipakai tabung lain: tabung lain itu tidak tertimpa data lama yang dipulihkan (Task 5).

## Urutan pengerjaan

Disetujui pengguna 2026-12-16: Input Manual dimajukan. Kerjakan Task **1, 2, 3, 5, 6, 7, 8, 4, 9, 10**. Tautan dashboard ke `/rak` (Task 3 Step 6) ditambahkan di Task 4, saat halamannya ada.

## Prasyarat (selesai 2026-12-16)

- [x] Commit perubahan palet dan `next.config.ts` yang masih menggantung sebagai commit terpisah, lalu buat branch `rak-input-manual`. Dokumen di `docs/superpowers/` ikut commit pertama di branch ini.

## Peta file

| File | Tanggung jawab |
|---|---|
| `supabase/migrations/20261216000009_jenis_aliquot.sql` | Hanya nilai enum baru |
| `supabase/migrations/20261216000010_rak_penyakit.sql` | Penyakit baru, rak, urutan tabung, aturan penempatan |
| `supabase/migrations/20261216000011_input_manual.sql` | Input, koreksi, hapus, audit |
| `scripts/uji-sql/` | Uji migrasi di Postgres sementara |
| `src/lib/rak.ts` | Logika rak: milik siapa, label, saran pindah |
| `src/lib/inputManual.ts` | Validasi form, saran posisi, susun payload |
| `src/lib/koreksi.ts` | Siapa boleh mengoreksi, pesan error |
| `src/app/(app)/rak/` | Halaman Pengaturan rak dan daftar perlu dipindah |
| `src/app/(app)/input/` | Halaman Input Manual dan mode koreksi |

---

## Tahap 1: Data dan aturan

### Task 1: Migrasi rak dan aliquot, dengan uji SQL

**Files:**
- Create: `scripts/uji-sql/jalankan.sh`, `scripts/uji-sql/persiapan.sql`, `scripts/uji-sql/uji-rak.sql`
- Create: `supabase/migrations/20261216000009_jenis_aliquot.sql`, `supabase/migrations/20261216000010_rak_penyakit.sql`
- Modify: `package.json` (skrip `"test:sql": "bash scripts/uji-sql/jalankan.sh"`)

**Interfaces, Produces (SQL):**
- `penyakit`: tanpa `shelf`, tambah `wajib_shelf_bawah boolean not null default false`. Baris baru: `DIF` Difteri, `FIL` Filaria, `KUL` Kultur bakteri.
- `rak_penyakit(freezer text default 'C2', shelf int, rak int, penyakit_id int)`, primary key `(freezer, shelf, rak)`
- `rak_penyakit_log(id, freezer, shelf, rak, dari_penyakit_id, ke_penyakit_id, user_id, created_at)`
- `tabung.urutan int not null default 1`, unik `(sampel_id, jenis, urutan)`
- `sampel.sumber text not null default 'IMPORT' check (sumber in ('IMPORT','MANUAL'))`, `sampel.dibuat_oleh uuid default auth.uid()`
- `rak_sesuai(p_box_id int, p_penyakit_id int) returns boolean`
- `atur_rak(p_shelf int, p_rak int, p_penyakit_kode text) returns jsonb` → `{"perlu_pindah": n}`; kode `null` berarti kosong
- `isi_rak() returns jsonb` → 20 elemen `{shelf, rak, penyakit_kode, data_lama, per_penyakit: {"ILI": 12}}`
- `peta_well_lama() returns jsonb` → `{"<box_id>": {"<well>": "A101"}}`, hanya yang belum dikosongkan
- `v_tabung` ditambah di akhir: `sampel_id, penyakit_kode, urutan, sumber, dibuat_oleh, dibuat_pada, perlu_pindah`
- Error: `RAK_TIDAK_SESUAI:<no_sampel>`, `WAJIB_SHELF_BAWAH`, `RAK_TIDAK_VALID`, `PENYAKIT_TIDAK_DIKENAL:<kode>`, `HANYA_ADMIN`

- [ ] **Step 1: Buat alat uji.** `jalankan.sh` memakai `set -euo pipefail`, menjalankan container `postgres:17-alpine` bernama `sigap-uji-sql` dengan `trap 'docker stop sigap-uji-sql' EXIT`, menunggu lewat `pg_isready -h 127.0.0.1` (maksimal 30 kali, jeda `sleep 1`), lalu menjalankan berurutan `persiapan.sql`, `docs/schema_biorepo.sql`, semua migrasi, dan `uji-*.sql`. Tiap file dijalankan lewat `psql -q -1 -v ON_ERROR_STOP=1`, sama seperti SQL Editor Supabase yang menjalankan satu file sebagai satu transaksi. Tidak membuka port.

`persiapan.sql` (sudah dicoba: skema dan 8 migrasi lama lolos dengan ini):

```sql
create role anon; create role authenticated;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;

-- Alat bantu uji, di luar schema public.
create schema uji;
grant usage on schema uji to authenticated;
create function uji.gagal(p_sql text, p_kode text) returns void language plpgsql as $$
begin
  begin execute p_sql;
  exception when others then
    if sqlerrm like p_kode || '%' then return; end if;
    raise exception 'diharapkan %, dapat %', p_kode, sqlerrm;
  end;
  raise exception 'diharapkan %, tetapi berhasil: %', p_kode, p_sql;
end $$;
create function uji.masuk(p_id uuid) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', p_id::text, true) $$;
```

- [ ] **Step 2: Jalankan `npm run test:sql`.** Expected: keluar 0; `select count(*) from well_lama` = 1101.

- [ ] **Step 3: Tulis `uji-rak.sql`.** Buat satu admin, dua petugas, dan satu viewer di `auth.users` dan `profil`. Jalankan pemanggilan fungsi dengan `set local role authenticated` supaya RLS ikut teruji. Pernyataan yang dibuktikan:
  - 8 penyakit; 20 baris `rak_penyakit` persis seperti Global Constraints
  - `atur_rak(2,1,'TB')` → `WAJIB_SHELF_BAWAH`; insert langsung ke `rak_penyakit` sebagai superuser juga → `WAJIB_SHELF_BAWAH`
  - `atur_rak` oleh petugas → `HANYA_ADMIN`; `atur_rak(6,1,'HPV')` → `RAK_TIDAK_VALID`
  - `import_sampel` HPV ke box Shelf 3 berhasil; HPV ke box Shelf 2 → `BOX_TIDAK_SESUAI`
  - setelah `atur_rak(5,4,'HPV')`, HPV ke Shelf 5 Rak 4 berhasil
  - insert langsung ke `tabung` oleh petugas di rak yang salah → `RAK_TIDAK_SESUAI`
  - tabung HPV di Shelf 3 Rak 1, lalu `atur_rak(3,1,'ILI')` → `{"perlu_pindah": 1}`, `v_tabung.perlu_pindah` = true, dan ada satu baris `rak_penyakit_log`
  - `pindah_tabung` tabung itu ke Shelf 3 Rak 2 berhasil **oleh petugas** (membuktikan masih definer); ke Shelf 2 → `RAK_TIDAK_SESUAI`
  - dua `ALIQUOT` urutan 1 dan 2 untuk satu sampel diterima; urutan 1 dua kali ditolak
  - petugas insert `sampel` dengan `sumber='MANUAL'` langsung → gagal `new row violates row-level security`
  - petugas `delete from rak_penyakit_log` → gagal `permission denied`
  - `statistik_dashboard(2026)` dan `laporan_sampel(2026, null)` berjalan tanpa error

- [ ] **Step 4: Jalankan `npm run test:sql`.** Expected: FAIL di `uji-rak.sql`.

- [ ] **Step 5: Tulis migrasi 9.** Isinya hanya `alter type jenis_tabung add value if not exists 'ALIQUOT' after 'RAW';`. Harus file terpisah karena nilai enum baru tidak bisa dipakai dalam transaksi yang sama.

- [ ] **Step 6: Tulis migrasi 10.** Keputusan yang tidak terlihat dari uji:
  - Isi `rak_penyakit` sebelum memasang trigger log. Trigger TB `before insert or update` pada `rak_penyakit`, memakai nilai `wajib_shelf_bawah`, bukan kode `'TB'`.
  - Trigger `before insert or update of box_id, well` pada `tabung` memanggil `rak_sesuai` dan melempar `RAK_TIDAK_SESUAI:<no_sampel>`. Lewati bila `box_id is null`. `import_sampel` memeriksa lebih dulu supaya tetap melempar `BOX_TIDAK_SESUAI`.
  - `import_sampel` disalin dari migrasi 4 dan tetap invoker. `pindah_tabung` disalin dari migrasi 5 dengan `security definer`. Yang diganti hanya pemeriksaan shelf.
  - `atur_rak` definer, mengambil kunci `pg_advisory_xact_lock(hashtext('sigap-bio:penempatan'))` seperti import.
  - Policy insert `sampel` diganti: peran admin/petugas **dan** `sumber = 'IMPORT'` **dan** `dibuat_oleh = auth.uid()`.
  - `perlu_pindah` = status MENUNGGU/TERSIMPAN/DIPINJAM, `box_id` terisi, dan `not rak_sesuai(...)`.
  - `statistik_dashboard.per_penyakit`: buang `shelf` dan `data_lama`, tambah `rak` (array `{shelf, rak}`), `kapasitas` (jumlah `box.kapasitas` di rak miliknya), `terisi` (well terisi di rak itu, termasuk data lama). Tambah kunci atas `perlu_pindah`. Urut menurut rak pertama, lalu kode. `data_lama` dibuang karena posisinya tidak lagi menunjukkan penyakitnya: 632 well ILI lama di Shelf 1 akan terbaca sebagai TB.
  - `daftar_batch_import` hanya menghitung sampel `sumber = 'IMPORT'`. Tanpa ini, ribuan input manual memenuhi daftar "Import terakhir".
  - `tabung_batch_import` dan `laporan_sampel` menyertakan `urutan`.

- [ ] **Step 7: Jalankan `npm run test:sql`.** Expected: keluar 0.

- [ ] **Step 8: Commit** `Tambah rak per penyakit dan jenis aliquot di database`

### Task 2: Urutan tabung di aplikasi

**Files:**
- Modify: `src/types/database.ts`, `src/lib/idTabung.ts`, `src/lib/pencarian.ts`, `src/lib/mutasiMassal.ts`, `src/lib/peta.ts`, `src/lib/import.ts`
- Modify pemakai: `src/components/layout/PencarianSampel.tsx`, `LembarLabel.tsx`, `HasilImport.tsx`, `Pratinjau.tsx`, `MutasiMassal.tsx`, `PetaFreezer.tsx`, `PanelDetail.tsx`, `GridBox.tsx`
- Test: `src/lib/idTabung.test.ts`, `src/lib/mutasiMassal.test.ts`

**Interfaces, Produces:**
- `type JenisTabung = "DNA_RNA" | "RAW" | "ALIQUOT" | "SLIDE"`; `URUTAN_JENIS` dengan urutan yang sama
- `type IdTabung = { tahun: number; no_sampel: string; jenis: JenisTabung; urutan: number }`
- `labelTabung(t: { jenis: JenisTabung; urutan: number }): string`
- `VTabung` dan `TabungBatch` mendapat `urutan: number`; `VTabung` juga mendapat kolom baru dari Task 1

- [ ] **Step 1: Tulis uji yang gagal**

```ts
const aliquot2 = { tahun: 2026, no_sampel: "1116", jenis: "ALIQUOT", urutan: 2 } as const;

it("urutan 1 tidak memakai akhiran, supaya label lama tetap sah", () => {
  expect(formatIdTabung({ ...aliquot2, jenis: "RAW", urutan: 1 })).toBe("2026-1116-RAW");
  expect(parseIdTabung("2026-1116-RAW")).toEqual({ ...aliquot2, jenis: "RAW", urutan: 1 });
});
it("urutan kedua memakai akhiran", () => {
  expect(formatIdTabung(aliquot2)).toBe("2026-1116-ALIQUOT-2");
  expect(parseIdTabung(" 2026-1116-aliquot-2 ")).toEqual(aliquot2);
});
it("akhiran yang tidak pernah dicetak ditolak", () => {
  for (const x of ["0", "1", "02"]) expect(parseIdTabung(`2026-1116-RAW-${x}`)).toBeNull();
});
it("label menyebut urutan hanya bila lebih dari satu", () => {
  expect(labelTabung({ jenis: "ALIQUOT", urutan: 1 })).toBe("Aliquot");
  expect(labelTabung({ jenis: "ALIQUOT", urutan: 2 })).toBe("Aliquot 2");
});
```

  Di `mutasiMassal.test.ts`: kandidat berisi ALIQUOT urutan 1 dan 2; scan `2026-1116-ALIQUOT-2` hanya mengembalikan yang kedua, dan nomor `1116` mengembalikan keduanya.

- [ ] **Step 2: Jalankan `npx vitest run src/lib/idTabung.test.ts src/lib/mutasiMassal.test.ts`.** Expected: FAIL.
- [ ] **Step 3: Implementasikan.** `LABEL_JENIS.RAW` menjadi `"Sampel asli (RAW)"`, `ALIQUOT` menjadi `"Aliquot"`.
- [ ] **Step 4: Ganti semua `LABEL_JENIS[t.jenis]` yang menampilkan satu tabung menjadi `labelTabung(t)`.** Tambahkan `urutan` ke setiap `select` dari `v_tabung`, dan `.eq("urutan", p.id.urutan)` pada pencarian ID tabung di `PencarianSampel.tsx`. Pemakaian per jenis di `Pratinjau.tsx` (kepala tabel) tetap memakai `LABEL_JENIS`.
- [ ] **Step 5: Jalankan `npm test && npm run lint && npm run build`.** Expected: bersih.
- [ ] **Step 6: Commit** `Dukung beberapa tabung berjenis sama per sampel`

### Task 3: Penempatan, import, peta, dan dashboard memakai rak

**Files:**
- Create: `src/lib/rak.ts`, `src/lib/rak.test.ts`
- Create: `src/app/(app)/_dashboard/KapasitasPenyakit.tsx`; Delete: `KapasitasShelf.tsx`
- Modify: `src/types/database.ts`, `src/lib/penempatan.ts`, `src/lib/import.ts`, `src/lib/aksi.ts`, `src/lib/peta.ts` dan tesnya
- Modify: `ImportWizard.tsx`, `Pratinjau.tsx`, `src/app/(app)/import/page.tsx`, seluruh `src/app/(app)/peta/`, `src/app/(app)/page.tsx`, `_dashboard/tipe.ts`, `GrafikPenyakit.tsx`, `src/app/(app)/laporan/page.tsx`

**Interfaces, Produces:**
- `type RakPenyakit = { shelf: number; rak: number; penyakit_kode: string }`
- `ambilRak(supabase): Promise<RakPenyakit[]>` membaca `rak_penyakit` beserta kode penyakitnya, melempar error Supabase bila gagal
- `rakMilik(rak: RakPenyakit[], kode: string): RakPenyakit[]` urut shelf lalu rak
- `labelRak(rak: { shelf: number; rak: number }[]): string`
- `Permintaan = { kunci: string; penyakit_kode: string; jumlahTabung: number }`
- `tempatkan(permintaan, boxes, rak: RakPenyakit[], terisiAwal): HasilPenempatan`
- `susunPratinjau` menerima `rak: RakPenyakit[]`; `RingkasanPenyakit.shelf` diganti `lokasi: string` dari `labelRak`

- [ ] **Step 1: Tulis uji yang gagal.** Sesuaikan uji `penempatan` dan `import` yang ada ke bentuk baru, lalu tambah:

```ts
expect(labelRak([{ shelf: 4, rak: 1 }, { shelf: 4, rak: 2 }])).toBe("Shelf 4 Rak 1-2");
expect(labelRak([{ shelf: 3, rak: 1 }, { shelf: 3, rak: 2 }, { shelf: 3, rak: 3 }, { shelf: 3, rak: 4 }, { shelf: 5, rak: 4 }]))
  .toBe("Shelf 3, Shelf 5 Rak 4");
expect(labelRak([{ shelf: 4, rak: 1 }, { shelf: 4, rak: 3 }])).toBe("Shelf 4 Rak 1, 3");
expect(labelRak([])).toBe("Belum ada rak");
```

  Di `penempatan.test.ts`: penyakit di Shelf 4 Rak 3 mendapat `C24311-01`; HPV dengan Shelf 3 penuh dan rak tambahan Shelf 5 Rak 4 mendapat `C25411-01`; penyakit tanpa rak masuk `gagal`.

- [ ] **Step 2: Jalankan `npx vitest run src/lib`.** Expected: FAIL.
- [ ] **Step 3: Implementasikan library.** Alasan gagal di `susunPratinjau`: `Rak <nama penyakit> penuh`, atau `<nama penyakit> belum punya rak`. Di `pesanErrorAksi`, ganti `SHELF_TIDAK_SESUAI` dengan `RAK_TIDAK_SESUAI` → `Rak ini bukan untuk penyakit sampel <no>. Pilih rak yang sesuai.`, dan tambah `WAJIB_SHELF_BAWAH` → `TB hanya boleh di Shelf 1 (paling bawah) karena bioresiko.`
- [ ] **Step 4: Jalankan `npx vitest run src/lib`.** Expected: PASS.
- [ ] **Step 5: Perbarui Peta.**
  - `PanelStruktur`: Shelf 5 di atas dan Shelf 1 di bawah, sesuai posisi fisik. Nama di bawah shelf adalah penyakit unik di raknya. Tombol rak memakai `keterangan` berisi nama penyakit, dan nama penyakit rak terpilih ditampilkan di bawahnya.
  - Mode pindah: `kunciShelf` diganti `rakBoleh: { shelf: number; rak: number }[] | null`. Shelf dan rak di luar daftar dinonaktifkan. **Saat mode dimulai, peta melompat ke rak pertama yang boleh bila posisi sekarang tidak termasuk.** Tanpa ini, tabung salah rak terkunci di shelf yang salah. Berlaku juga untuk `?pindah=1`.
  - Teks banner: `Pilih well kosong di <labelRak>.`
  - `SelWell` mendapat `perluPindah: boolean`. `GridBox` menandainya dengan cincin `ring-bahaya` dan teks `, perlu dipindah` di `aria-label`, plus keterangan di legenda. `PanelDetail` menampilkan kalimat `Rak ini bukan lagi untuk <penyakit>. Pindahkan ke <labelRak>.`
- [ ] **Step 6: Perbarui Dashboard.** `KapasitasPenyakit` memakai `terisi`, `kapasitas`, dan `labelRak(rak)` per penyakit, dengan tampilan dan ambang 90% yang sama. Segmen `data_lama` dihapus dari `SEGMEN`; total data lama tetap ada di kartu ringkasan. Bila `perlu_pindah > 0`, tampilkan satu baris `<n> tabung perlu dipindah` dengan tautan ke `/rak`.
- [ ] **Step 7: Jalankan `npm test && npm run lint && npm run build`,** lalu `grep -rn "penyakit.*shelf" src`. Expected: bersih, dan tidak ada sisa pemakaian `penyakit.shelf`.
- [ ] **Step 8: Commit** `Penempatan, peta, dan dashboard memakai rak per penyakit`, lalu lapor ke pengguna.

## Tahap 2: Pengaturan rak

### Task 4: Halaman Pengaturan rak dan daftar perlu dipindah

**Files:**
- Create: `src/app/(app)/rak/page.tsx`, `_komponen/GridRak.tsx`, `_komponen/PerluDipindah.tsx`
- Modify: `src/components/layout/menu.ts`, `src/lib/peran.ts`, `src/lib/rak.ts` dan tesnya

**Interfaces:**
- Consumes: `atur_rak`, `isi_rak`, `v_tabung.perlu_pindah`, `tempatkan`, `pindah_tabung`
- Produces: `bolehAturRak(p: Peran): boolean` (admin saja); `IsiRak = { shelf; rak; penyakit_kode: string | null; data_lama: number; per_penyakit: Record<string, number> }`; `jumlahAkanPindah(isi: IsiRak, kodeBaru: string | null): number`; `saranPindah(tabung: { id: string; sampel_id: string; penyakit_kode: string }[], boxes, rak, terisi): Map<string, Posisi>`

- [ ] **Step 1: Tulis uji yang gagal.** `jumlahAkanPindah` dengan `per_penyakit {HPV: 3, ILI: 2}` ke `"ILI"` = 3, ke `null` = 5. `saranPindah` memberi dua tabung sampel yang sama well berdampingan, dua sampel berbeda tidak pernah mendapat well yang sama, dan tabung tanpa tempat tidak ada di Map.
- [ ] **Step 2: Jalankan `npx vitest run src/lib/rak.test.ts`.** Expected: FAIL.
- [ ] **Step 3: Implementasikan kedua fungsi.** `saranPindah` mengelompokkan per `sampel_id`, lalu memanggil `tempatkan`.
- [ ] **Step 4: Jalankan uji lagi.** Expected: PASS.
- [ ] **Step 5: Bangun `GridRak`.** 5 baris (Shelf 5 di atas) × 4 rak. Tiap rak berisi `<select>` penyakit atau `Kosong`, jumlah tabung, dan sisa data lama. Opsi `wajib_shelf_bawah` dinonaktifkan di luar Shelf 1. Bila `jumlahAkanPindah > 0`, minta konfirmasi: `<n> tabung di rak ini akan masuk daftar perlu dipindah.` Setelah simpan, muat ulang `isi_rak` dan daftar di bawahnya.
- [ ] **Step 6: Bangun `PerluDipindah`.** 50 tabung per halaman, urut `kode_lokasi`, dengan jumlah total. Satu kolom catatan di atas daftar berlaku untuk semua baris, isi awal `Penataan ulang rak` (catatan wajib untuk `pindah_tabung`). Tiap baris: nomor, jenis, penyakit, posisi sekarang, saran, tombol `Catat pindah`, dan tautan `Pilih well lain` ke `/peta?...&pindah=1`. Status DIPINJAM menampilkan `Sedang dipinjam` tanpa tombol.
- [ ] **Step 7: Tambah menu** `{ href: "/rak", label: "Pengaturan Rak", boleh: bolehAturRak }` sebelum Pengguna, dan perbarui daftar menu di `src/lib/peran.test.ts`. Halaman memakai `TanpaAkses` seperti `pengguna/page.tsx`. Petugas tetap memindah tabung lewat Peta; tautan dashboard ke `/rak` hanya tampil untuk admin.
- [ ] **Step 8: Jalankan `npm test && npm run lint && npm run build`.** Expected: bersih.
- [ ] **Step 9: Commit** `Tambah halaman pengaturan rak`, lalu lapor ke pengguna.

## Tahap 3: Input manual dan koreksi

### Task 5: Migrasi input, koreksi, dan audit

**Files:**
- Create: `supabase/migrations/20261216000011_input_manual.sql`, `scripts/uji-sql/uji-input.sql`
- Modify: `src/types/database.ts`

**Interfaces, Produces (SQL, semua definer):**
- `input_sampel_manual(p_tahun int, p_sampel jsonb) returns jsonb` → `{"sampel_id": uuid}`
- `ubah_sampel_manual(p_id uuid, p_tahun int, p_sampel jsonb) returns jsonb` → `{"cetak_ulang": bool}`
- `hapus_sampel_manual(p_id uuid, p_alasan text) returns jsonb` → `{"no_sampel": text}`
- Bentuk `p_sampel`: `{no_sampel, penyakit_kode, jenis_pemeriksaan, bulan_terima, hasil, subtipe, tabung: [{id, jenis, box_id, well, dari: {box_id, well} | null}]}`; `id` hanya saat ubah, `null` untuk tabung baru
- `well_lama.diganti_tabung_id uuid references tabung(id) on delete set null`
- `koreksi_sampel(id, aksi 'UBAH'|'HAPUS', sampel_id uuid tanpa FK, no_sampel, tahun, data_lama jsonb, data_baru jsonb, alasan, user_id, created_at)`
- `v_audit` ditambah `urutan` di akhir, serta aksi `UBAH_SAMPEL`, `HAPUS_SAMPEL`, `ATUR_RAK`
- Error: kode di `import_sampel` ditambah `NOMOR_KOSONG`, `WELL_TIDAK_VALID`, `RAK_TIDAK_SESUAI:<no>`, `WELL_LAMA_TIDAK_ADA:<kode lokasi>`, `BUKAN_INPUT_MANUAL`, `BUKAN_MILIK_ANDA`, `LEWAT_HARI`, `TABUNG_SUDAH_DIPAKAI:<no>`, `ALASAN_WAJIB`, `TIDAK_DITEMUKAN`, `TIDAK_BOLEH`

- [ ] **Step 1: Tulis `uji-input.sql`.** Semua pemanggilan sebagai `authenticated`.
  - Input:
    - DNA_RNA + 2 ALIQUOT → status semua TERSIMPAN, urutan aliquot 1 dan 2, mutasi IMPORT lalu SIMPAN, `sumber='MANUAL'`
    - nomor `' 1116 '` disimpan `1116`; mengulang nomor yang sama → `DUPLIKAT`; nomor spasi saja → `NOMOR_KOSONG`
    - petugas kedua ke well yang sama → `WELL_TERISI`; viewer → `TIDAK_BOLEH`; TB di Shelf 2 → `RAK_TIDAK_SESUAI`
    - well berisi data lama → data lama dikosongkan dengan catatan `Diganti input manual 1116`, `kode_lama` tersalin ke tabung
    - `dari` ke well lama di Shelf 1 → well lama kosong, tabung di posisi baru; `dari` ke well tanpa data lama → `WELL_LAMA_TIDAK_ADA`
  - Ubah:
    - dua tabung bertukar posisi → berhasil
    - menghapus ALIQUOT urutan 1 → yang tersisa tetap urutan 2; menambah ALIQUOT lagi → urutan 3
    - posisi salah yang mengganti data lama diperbaiki → data lama di posisi salah pulih
    - milik petugas lain → `BUKAN_MILIK_ANDA`; `created_at` mundur satu hari → petugas `LEWAT_HARI`, admin berhasil
    - sampel hasil import → `BUKAN_INPUT_MANUAL`, juga untuk admin
    - tabung pernah dipinjam lalu posisinya diubah → `TABUNG_SUDAH_DIPAKAI`; mengubah `hasil` saja tetap berhasil
  - Hapus:
    - alasan kosong → `ALASAN_WAJIB`; pernah dipinjam → `TABUNG_SUDAH_DIPAKAI`, juga untuk admin
    - berhasil → well bebas, data lama pulih, ada baris `HAPUS` dengan `data_lama`, dan `v_audit` menampilkan `HAPUS_SAMPEL`
    - well lama asal (`dari`) sudah dipakai tabung lain → tabung lain utuh, data lama tetap dikosongkan
  - Petugas `update` atau `delete` pada `koreksi_sampel` → `permission denied`
- [ ] **Step 2: Jalankan `npm run test:sql`.** Expected: FAIL di `uji-input.sql`.
- [ ] **Step 3: Tulis migrasi 11.** Urutan langkah `ubah_sampel_manual`, yang menentukan benar tidaknya kasus tukar dan pulih:
  1. Ambil kunci penempatan, kunci baris sampel, periksa hak koreksi, simpan potret lama.
  2. Tentukan tabung yang berubah (jenis, posisi, atau `dari`) dan yang hilang dari payload. Bila salah satunya punya mutasi selain IMPORT/SIMPAN → `TABUNG_SUDAH_DIPAKAI`. Tabung yang tidak berubah tidak disentuh sama sekali.
  3. Untuk tabung berubah dan hilang: pulihkan `well_lama` yang `diganti_tabung_id`-nya menunjuk ke sana, lalu hapus yang hilang dan set `box_id, well` yang berubah menjadi null. Mengosongkan dulu inilah yang membuat tukar posisi tidak menabrak indeks `well_terisi_unik`.
  4. Perbarui kolom sampel. Bila penyakit berubah, setiap tabung aktif yang tersisa harus lolos `rak_sesuai`.
  5. Pasang tabung berubah dan baru lewat fungsi internal yang sama dengan input (`pasang_tabung_manual`, execute dicabut dari semua peran API). Jenis yang tidak berubah mempertahankan `urutan`; selain itu `max(urutan) + 1` untuk jenis tersebut. Hitung maksimum sebelum langkah 3 supaya nomor label yang sudah tercetak tidak dipakai ulang.
  6. Catat `koreksi_sampel` dengan potret lama dan baru. `cetak_ulang` true bila tahun, nomor, atau jenis/posisi tabung berubah, atau ada tabung baru.

  Pemulihan data lama (dipakai ubah dan hapus) melewati well yang kini berisi tabung aktif lain. Untuk hapus, keluarkan tabung sampel itu sendiri dari pemeriksaan ini. Potret berupa objek datar (`no_sampel, tahun, penyakit, bulan_terima, jenis_pemeriksaan, hasil, subtipe, tabung`), dengan `tabung` sebagai teks seperti `DNA_RNA C23111-05, ALIQUOT C23111-06`. Dengan bentuk ini catatan audit cukup menggabungkan kunci yang berbeda: `hasil: Negatif → Positif`. Baris `ATUR_RAK` memakai `kode_lokasi` = `Shelf 5 Rak 4` dan catatan `Filaria → HPV`.
- [ ] **Step 4: Jalankan `npm run test:sql`.** Expected: keluar 0.
- [ ] **Step 5: Perbarui `src/types/database.ts`,** jalankan `npm run build`. Expected: bersih.
- [ ] **Step 6: Commit** `Tambah fungsi input manual dan koreksi sampel`

### Task 6: Logika form input dan koreksi

**Files:**
- Create: `src/lib/inputManual.ts`, `src/lib/inputManual.test.ts`, `src/lib/koreksi.ts`, `src/lib/koreksi.test.ts`

**Interfaces, Produces:**
- `BarisTabung = { kunci: string; id: string | null; jenis: JenisTabung; posisi: string; dari: string; otomatis: boolean }`
- `Konteks = { boxes: BoxPenempatan[]; rak: RakPenyakit[]; terisi: PetaTerisi; wellLama: Map<number, Map<number, string>>; milikSendiri: Set<string> }`; `milikSendiri` berisi kode lokasi yang sudah dipegang sampel yang sedang dikoreksi
- `StatusPosisi = "belum_diisi" | "kosong" | "lama" | "terisi" | "rak_salah" | "dobel" | "tidak_valid"`
- `periksaPosisi(kode: string, penyakitKode: string, lain: string[], k: Konteks): { status: StatusPosisi; teks: string; boleh: boolean; posisi: Posisi | null }`
- `periksaDari(kode: string, k: Konteks): { boleh: boolean; teks: string; posisi: Posisi | null }`; kosong = boleh
- `sarankanPosisi(jumlah: number, penyakitKode: string, k: Konteks, setelah: string | null): string[] | null`
- `FormInput = { tahun; no_sampel; penyakit_kode; bulan_terima; jenis_pemeriksaan; hasil; subtipe; tabung: BarisTabung[] }`
- `susunPayload(form: FormInput, k: Konteks): { ok: true; data: Json } | { ok: false; pesan: string }`
- `PEMERIKSAAN_BAWAAN: Record<string, string>`: ILI `PCR IS`, HPV `PCR HPV`, MAL `PCR MALARIA`, TB `PCR TB`, PER `PCR PERTUSIS`, DIF `PCR DIFTERI`, FIL `PCR FILARIA`, KUL `KULTUR BAKTERI`
- `bolehKoreksi(s: { sumber: string; dibuat_oleh: string | null; dibuat_pada: string }, saya: { id: string; peran: Peran }, sekarang: Date): boolean`
- `pesanErrorInput(pesan: string | undefined): { hitungUlang: boolean; teks: string }`

- [ ] **Step 1: Tulis uji yang gagal.** Teks yang dipastikan:

| Keadaan | `status` | `boleh` | `teks` |
|---|---|---|---|
| well kosong di rak benar | `kosong` | ya | `Kosong` |
| data lama A101 di rak benar | `lama` | ya | `Data lama A101, akan diganti` |
| tabung lain | `terisi` | tidak | `Sudah terisi` |
| rak penyakit lain | `rak_salah` | tidak | `Bukan rak HPV (Shelf 3)` |
| dipakai baris lain di form | `dobel` | tidak | `Dipakai baris lain` |
| `C29999-99` | `tidak_valid` | tidak | `Kode tidak valid, contoh C23111-05` |

  Uji lain:
  - `c23111-05 ` dibaca sama dengan `C23111-05`; posisi di `milikSendiri` dianggap kosong
  - `sarankanPosisi(2, ...)` melewati data lama dan well terisi serta memberi dua well berdampingan; dengan `setelah = "C23111-40"` mulai dari `C23111-41` walau well 3 kosong; bila tidak ada lagi tempat setelahnya, kembali mencari dari awal; rak penuh → `null`
  - `susunPayload`: `" 1116 "` dan `"1116.0"` → `"1116"`; teks opsional kosong → `null`; nomor kosong, tanpa tabung, tahun `1999`, atau satu posisi tidak boleh → `ok: false` dengan pesan yang menyebut masalahnya
  - `bolehKoreksi`: dibuat 23.30 WIB lalu diperiksa 00.30 WIB esoknya → petugas tidak, admin ya; 00.30 WIB dan 23.30 WIB di tanggal yang sama → ya (tanggal UTC-nya berbeda); sumber `IMPORT` → selalu tidak; viewer → tidak
  - `pesanErrorInput("WELL_TERISI:C23111-05")` → `hitungUlang: true`

- [ ] **Step 2: Jalankan `npx vitest run src/lib/inputManual.test.ts src/lib/koreksi.test.ts`.** Expected: FAIL.
- [ ] **Step 3: Implementasikan.** Pakai ulang `normalisasiNomor`, `parseKodeLokasi`, dan `tempatkan`. `setelah` diwujudkan dengan menandai semua well sampai posisi itu sebagai terisi pada salinan peta. Petugas yang mencatat isi satu box berurutan dengan begitu tidak terlempar ke celah di box lain. Setiap kode error Task 5 punya pesan yang menyebut tindakan berikutnya; `LEWAT_HARI` → `Input ini sudah lewat hari. Minta admin untuk mengoreksinya.`
- [ ] **Step 4: Jalankan uji lagi.** Expected: PASS.
- [ ] **Step 5: Commit** `Tambah logika form input manual`

### Task 7: Halaman Input Manual dan cetak label

**Files:**
- Create: `src/app/(app)/input/page.tsx`, `_komponen/InputManual.tsx`, `_komponen/FormSampel.tsx`, `_komponen/BarisPosisi.tsx`, `_komponen/InputHariIni.tsx`
- Modify: `src/components/layout/menu.ts`, `src/app/(cetak)/label/page.tsx`, `LembarLabel.tsx`, `src/lib/label.ts` dan tesnya

**Interfaces:**
- Consumes: Task 5 dan 6, `ambilRak`, `peta_terisi`, `peta_well_lama`
- Produces: `FormSampel({ awal, konteks, mode: "baru" | "koreksi", saatSimpan(payload, tahun): Promise<string | null> })`; `bacaIdSampel(v: string | string[] | undefined): string[] | null` di `label.ts`

- [ ] **Step 1: Tulis uji `bacaIdSampel` yang gagal.** Daftar UUID dipisah koma → array unik; ada yang bukan UUID → `null`; lebih dari 100 → `null`; kosong → `null`.
- [ ] **Step 2: Implementasikan,** lalu `/label?sampel=<id>,<id>` mengambil `v_tabung` dengan `.in("sampel_id", ids)` dan status di freezer, urut posisi. `LembarLabel` mendapat prop `kembali: string`. `/label?waktu=` tetap berjalan. Expected: `npx vitest run src/lib/label.test.ts` PASS.
- [ ] **Step 3: Bangun halaman dan form.**
  - `page.tsx`: pola Suspense + `bolehImport` + `TanpaAkses` seperti `import/page.tsx`; tahun berjalan WIB dihitung di server dan dikirim sebagai prop.
  - Tata letak sesuai sketch di spec bagian 4. `<form>` asli, sehingga Enter menyimpan. Bulan memakai `NAMA_BULAN` plus opsi kosong. Tiap baris tabung punya jenis, posisi, `Dari well lama (opsional)`, dan tombol hapus.
  - Form awal: satu baris DNA/RNA dengan posisi tersaran. Mengganti penyakit menyarankan ulang baris `otomatis` dan memeriksa ulang baris yang diketik. Jenis pemeriksaan ikut berubah kecuali sudah diedit petugas.
  - Status posisi ditulis sebagai teks dengan ikon, bukan warna saja, dan dihubungkan lewat `aria-describedby`.
  - Nomor ganda: panggil `cek_duplikat` saat meninggalkan kolom nomor, tampilkan `Nomor 1116 tahun 2026 sudah ada`.
  - Tombol Simpan dan pengiriman form dikunci selama menyimpan, memakai ref, bukan hanya state, supaya Enter ganda tidak lolos.
  - Berhasil: kosongkan nomor, hasil, subtipe, dan `dari`. Pertahankan tahun, penyakit, bulan, jenis pemeriksaan, dan susunan jenis tabung. Muat ulang peta, sarankan posisi setelah posisi terakhir yang disimpan, fokus ke nomor sampel, umumkan hasil lewat `role="status"`.
  - Gagal: isian tetap ada. Bila `hitungUlang`, muat ulang peta dan sarankan ulang baris `otomatis` saja.
- [ ] **Step 4: Bangun `InputHariIni`.** Menampilkan input manual milik pengguna pada tanggal WIB berjalan, dibaca dari `v_tabung`, jadi daftar tidak hilang saat halaman dimuat ulang. 100 sampel terbaru, dengan total. Tiap baris punya kotak centang dan tautan `Koreksi`. Input baru otomatis tercentang; setelah `Cetak label (<n>)` ditekan, centang dibersihkan supaya label tidak tercetak dua kali. Batas 100 sampel per cetak.
- [ ] **Step 5: Tambah menu** `{ href: "/input", label: "Input Manual", boleh: bolehImport }` setelah Import Sampel. Ubah label `/mutasi` dari `Input & Mutasi` menjadi `Mutasi Tabung`, karena dua menu berawalan "Input" membingungkan; sesuaikan judul halaman, `src/lib/peran.test.ts`, README, dan `docs/DEPLOY.md`.
- [ ] **Step 6: Jalankan `npm test && npm run lint && npm run build`.** Expected: bersih.
- [ ] **Step 7: Commit** `Tambah halaman input manual`

### Task 8: Koreksi dan tampilan audit

**Files:**
- Create: `src/app/(app)/input/[id]/page.tsx`, `_komponen/KoreksiSampel.tsx`
- Modify: `PanelDetail.tsx`, `PetaFreezer.tsx`, `src/app/(app)/peta/page.tsx`, `src/lib/audit.ts` dan tesnya, `src/app/(app)/audit/page.tsx`, `src/app/(app)/page.tsx`

**Interfaces:**
- Consumes: `FormSampel`, `bolehKoreksi`, `ubah_sampel_manual`, `hapus_sampel_manual`
- Produces: `subjekAudit(r: BarisAudit): string`

- [ ] **Step 1: Tulis uji `subjekAudit` yang gagal.** Baris mutasi → `1116/2026 Aliquot 2`; `HAPUS_SAMPEL` → `1116/2026`; `ATUR_RAK` → `Shelf 5 Rak 4`; `KOSONGKAN_LAMA` → `Data lama A101`.
- [ ] **Step 2: Implementasikan** dan pakai di halaman Audit serta aktivitas dashboard. `LABEL_AKSI_AUDIT` ditambah `UBAH_SAMPEL: "Koreksi sampel"`, `HAPUS_SAMPEL: "Hapus sampel"`, `ATUR_RAK: "Atur rak"`. Expected: `npx vitest run src/lib/audit.test.ts` PASS.
- [ ] **Step 3: Bangun halaman koreksi.** Muat sampel, tabung, dan `well_lama.diganti_tabung_id`. Link di posisi tabung sekarang berarti "diganti di tempat"; link di posisi lain mengisi kolom `dari`. Bila `!bolehKoreksi`, tampilkan alasannya, bukan form. Setelah simpan dengan `cetak_ulang`, tampilkan `Label lama tidak berlaku lagi. Cetak ulang label.` dengan tautan ke `/label?sampel=<id>`. Tombol Hapus membuka `DialogKonfirmasi` dengan alasan wajib.
- [ ] **Step 4: Tambah tautan `Koreksi data`** di `PanelDetail` bila `bolehKoreksi`. `PropsPeta` mendapat `idSaya: string`, dan `TabungDiWell` mendapat `sampel_id, sumber, dibuat_oleh, dibuat_pada`.
- [ ] **Step 5: Jalankan `npm test && npm run lint && npm run build`.** Expected: bersih.
- [ ] **Step 6: Commit** `Tambah koreksi dan hapus input manual`, lalu lapor ke pengguna.

## Tahap 4: Laporan, Excel, dan serah terima

### Task 9: Laporan dan import Excel

**Files:**
- Modify: `src/lib/laporan.ts`, `src/lib/excel/parser.ts` dan tes keduanya, `LaporanEkspor.tsx`

- [ ] **Step 1: Tulis uji yang gagal.**
  - Laporan: header lama tidak bergeser; tiga kolom baru di akhir: `KODE LOKASI ALIQUOT`, `STATUS ALIQUOT`, `JUMLAH ALIQUOT`. Sampel dengan 2 aliquot → `"C23111-05, C23111-06"`, `"Tersimpan, Dipinjam"`, `2`. Dua RAW → sel RAW SAMPEL berisi `2`; satu RAW tetap `"v"`.
  - Sheet: `DIF` → `DIFTERI`, `FIL` → `FILARIA`, `KUL` → `KULTUR BAKTERI`, setelah sheet lama.
  - Parser: kolom `ALIQUOT` bertanda `v` → tabung ALIQUOT; file tanpa kolom itu tetap bisa diimpor tanpa masalah; `PCR DIFTERI` → `DIF`, `PCR FILARIA` → `FIL`.
- [ ] **Step 2: Jalankan `npx vitest run src/lib/laporan.test.ts src/lib/excel`.** Expected: FAIL.
- [ ] **Step 3: Implementasikan.** Di `LaporanEkspor`, gaya `font-mono` ditentukan dari header berawalan `KODE LOKASI`, bukan nomor kolom ganjil.
- [ ] **Step 4: Jalankan `npm test && npm run lint && npm run build`.** Expected: bersih.
- [ ] **Step 5: Commit** `Laporan dan import mendukung aliquot dan penyakit baru`

### Task 10: Dokumentasi dan pemeriksaan akhir

**Files:**
- Modify: `README.md`, `docs/DEPLOY.md`, `supabase/README.md`

- [ ] **Step 1: Perbarui dokumentasi.** README: cara input manual, koreksi, pengaturan rak, tabel peran. `supabase/README.md`: migrasi 9 sampai 11, satu query pemeriksaan per migrasi, dan `npm run test:sql`. `DEPLOY.md`: "0001 sampai 0011", ditambah peringatan bahwa migrasi 10 menghapus `penyakit.shelf`, jadi versi aplikasi lama berhenti bekerja begitu migrasi itu dijalankan. Urutannya: cadangkan database, jalankan migrasi 9, 10, 11 di luar jam kerja, lalu deploy aplikasi baru.
- [ ] **Step 2: Jalankan semua pemeriksaan:** `npm run test:sql && npm test && npm run lint && npm run build`. Expected: semuanya bersih.
- [ ] **Step 3: Minta pengguna menjalankan migrasi 9 sampai 11 di Supabase.** Jangan menjalankannya sendiri; database itu berisi data nyata.
- [ ] **Step 4: Coba di browser bersama akun pengguna,** dengan nomor berawalan `UJI-` yang dihapus lagi sesudahnya: input 3 sampel hanya dengan keyboard; Enter ganda; dua tab menyimpan ke well yang sama; memakai `Dari well lama`; koreksi lalu cetak ulang; hapus; ganti rak lalu catat pindah; scan ID `-2` di pencarian; layar selebar HP.
- [ ] **Step 5: Commit** `Perbarui panduan untuk rak dan input manual`

## Di luar rencana ini

- Pemetaan Excel untuk Kultur bakteri: nama pemeriksaannya belum diketahui.
- Memindahkan 1.101 tabung lama. Petugas mengerjakannya lewat kolom `Dari well lama`.
