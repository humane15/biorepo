-- =====================================================
-- Tahap 2 / Migrasi 2: tabel well_lama
--
-- Alasan: sebelum SIGAP-BIO dipakai, sekitar 1.100 well di Freezer C2
-- sudah terisi tabung yang dicatat manual (file KODE BIOREPO.xlsx).
-- Penempatan otomatis harus melewati well tersebut. Sesuai keputusan
-- pengguna, yang disimpan HANYA posisi dan kode lama (A101 dst),
-- tanpa data identitas pasien.
--
-- Admin nanti dapat menandai well lama sebagai dikosongkan
-- (dikosongkan_at / dikosongkan_oleh); fiturnya dibuat di tahap berikutnya.
-- =====================================================

create table well_lama (
  id serial primary key,
  box_id int not null references box(id),
  well int not null check (well between 1 and 81),
  kode_lama text,
  dikosongkan_at timestamptz,
  dikosongkan_oleh uuid references auth.users(id),
  unique (box_id, well)
);

alter table well_lama enable row level security;

create policy "login boleh baca" on well_lama for select to authenticated using (true);

grant select on well_lama to authenticated;
