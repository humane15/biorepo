# Migrasi database

Skema awal ada di `docs/schema_biorepo.sql`. Perubahan sesudahnya ada di folder `migrations/`
dan dijalankan **berurutan sesuai nama file**, satu kali saja.

## Cara menjalankan

1. Buka Supabase Dashboard → **SQL Editor** → **New query**.
2. Salin seluruh isi satu file migrasi, tempel, klik **Run**.
3. Ulangi untuk file berikutnya.

| File | Isi |
|---|---|
| `20261205000001_sampel_unik_per_tahun.sql` | Nomor sampel unik per tahun |
| `20261205000002_well_lama.sql` | Tabel posisi well yang sudah terisi sebelum aplikasi dipakai |
| `20261205000003_well_lama_data.sql` | 1.101 posisi lama (tanpa data pasien) |
| `20261205000004_import.sql` | Fungsi import, cek duplikat, peta terisi, daftar batch |

## Pemeriksaan setelah menjalankan

```sql
select count(*) from well_lama;                    -- 1101
select peta_terisi() is not null;                  -- true
select conname from pg_constraint
 where conrelid = 'sampel'::regclass and contype = 'u';  -- sampel_no_sampel_tahun_key
```

## Membuat ulang data well lama

`20261205000003_well_lama_data.sql` dibuat oleh skrip dari `docs/KODE BIOREPO.xlsx`
(file itu tidak ada di git karena berisi data pasien). Skrip hanya membaca kolom kode lokasi
dan kode lama:

```bash
node scripts/buat-migrasi-well-lama.mjs
```

## Menghapus satu batch import (misalnya data uji coba)

Hanya untuk batch yang tabungnya masih berstatus MENUNGGU. Ganti nilai waktu dengan
`waktu` batch dari halaman Import Sampel atau dari `select daftar_batch_import(10);`.

```sql
begin;
with batch as (
  select t.id as tabung_id, t.sampel_id
  from mutasi m join tabung t on t.id = m.tabung_id
  where m.aksi = 'IMPORT' and m.created_at = '2026-12-05T10:00:00.000000+00:00'
)
delete from sampel where id in (select sampel_id from batch);  -- tabung & mutasi ikut terhapus (cascade)
commit;
```

## Tahap 3

| File | Isi |
|---|---|
| `20261206000005_peta.sql` | Aksi tabung (simpan, pinjam, kembali, distribusi, musnah), pindah, ringkasan freezer, kosongkan well lama |

Pemeriksaan:

```sql
select ringkasan_freezer();   -- berisi tersimpan, dipinjam, beku_cair_3, terisi, kapasitas, per_shelf
```

## Tahap 4

| File | Isi |
|---|---|
| `20261206000006_audit.sql` | View `v_audit` (riwayat mutasi + pengosongan well lama), `tabung_batch_import` dilengkapi beku-cair |

Pemeriksaan:

```sql
select aksi, count(*) from v_audit group by aksi;
```

## Tahap 5

| File | Isi |
|---|---|
| `20261206000007_laporan.sql` | `statistik_dashboard` (per penyakit, per bulan, tahun tersedia) dan `laporan_sampel` (data ekspor Excel) |

Pemeriksaan:

```sql
select statistik_dashboard(2026)->'tahun_tersedia';
select jsonb_array_length(laporan_sampel(2026, null));
```

## Tahap 6

| File | Isi |
|---|---|
| `20261207000008_peran.sql` | Peran admin/petugas/viewer di RLS; status tabung hanya berubah lewat mutasi; mutasi tidak bisa atas nama orang lain; kelola pengguna (`daftar_pengguna`, `ubah_pengguna`) |

Setelah menjalankan migrasi ini, jadikan akun Anda admin (lihat `docs/DEPLOY.md` langkah 1.5):

```sql
insert into profil (id, nama, peran)
select id, 'Nama Admin', 'admin' from auth.users where email = 'admin@contoh.go.id'
on conflict (id) do update set peran = 'admin';
```

Pemeriksaan (dijalankan di SQL Editor):

```sql
select nama, peran from profil order by peran;
select polname, polcmd from pg_policy where polrelid = 'tabung'::regclass;  -- hanya baca + tambah
```

## Rak per penyakit dan input manual

| File | Isi |
|---|---|
| `20261216000009_jenis_aliquot.sql` | Jenis tabung `ALIQUOT`. Harus dijalankan sendiri, sebelum file berikutnya |
| `20261216000010_rak_penyakit.sql` | Tabel `rak_penyakit` menggantikan `penyakit.shelf`; penyakit Difteri, Filaria, Kultur bakteri; beberapa tabung berjenis sama per sampel |
| `20261216000011_input_manual.sql` | Input manual, koreksi, hapus, dan riwayatnya (`koreksi_sampel`) |

Migrasi 10 membuat aplikasi versi lama berhenti bekerja. Baca `docs/DEPLOY.md` bagian 6 sebelum menjalankannya.

Pemeriksaan, satu per file:

```sql
-- 9: memuat ALIQUOT
select enum_range(null::jenis_tabung);

-- 10: 20 baris, TB hanya di Shelf 1
select r.shelf, r.rak, p.nama from rak_penyakit r join penyakit p on p.id = r.penyakit_id order by 1, 2;
-- jumlah tabung yang perlu dipindah ke rak barunya
select count(*) from v_tabung where perlu_pindah;

-- 11: true
select to_regprocedure('input_sampel_manual(int, jsonb)') is not null;
-- 0 baris. Nomor lama dengan huruf kecil atau spasi tidak ditemukan oleh pencarian; rapikan dulu bila ada
select no_sampel, tahun from sampel where no_sampel <> upper(regexp_replace(no_sampel, '\s+', '', 'g'));
```

## Menguji migrasi

```bash
npm run test:sql
```

Perintah ini menjalankan skema awal, semua migrasi, dan uji di `scripts/uji-sql/` pada Postgres sementara
di Docker. Database Supabase tidak disentuh.
