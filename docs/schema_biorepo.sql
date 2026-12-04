-- =====================================================
-- SKEMA DATABASE BIOREPOSITORI LABKESMAS (Supabase)
-- Jalankan sekali di Supabase: SQL Editor > New query > Run
-- =====================================================

-- 1. MASTER PENYAKIT (penyakit disimpan di shelf mana)
create table penyakit (
  id serial primary key,
  kode text unique not null,          -- ILI, HPV, MAL, TB, PER
  nama text not null,
  shelf int not null check (shelf between 1 and 5)
);

-- Sesuai file KODE BIOREPO. Pertusis belum punya shelf, sementara di Shelf 5 (cek lagi)
insert into penyakit (kode, nama, shelf) values
  ('ILI', 'ILI SARI & COVID-19', 1),
  ('HPV', 'HPV', 2),
  ('MAL', 'Malaria', 3),
  ('TB',  'TB', 4),
  ('PER', 'Pertusis', 5);

-- 2. BOX (setiap box punya 81 well)
create table box (
  id serial primary key,
  freezer text not null default 'C2',
  shelf int not null,
  rak int not null,
  slot int not null,
  no_box int not null,
  kapasitas int not null default 81,
  unique (freezer, shelf, rak, slot, no_box)
);

-- Buat semua box: 5 shelf x 4 rak x 4 slot x 3 box
insert into box (shelf, rak, slot, no_box)
select s, r, sl, b
from generate_series(1,5) s,
     generate_series(1,4) r,
     generate_series(1,4) sl,
     generate_series(1,3) b;

-- 3. SAMPEL (satu nomor sampel dari instalasi)
create table sampel (
  id uuid primary key default gen_random_uuid(),
  no_sampel text unique not null,
  penyakit_id int not null references penyakit(id),
  jenis_pemeriksaan text,             -- PCR IS, PCR HPV, dst
  bulan_terima text,                  -- April, Mei, Juni
  tahun int not null default extract(year from now()),
  hasil text,
  subtipe text,                       -- misal: Victoria, Plasmodium knowlesi
  created_at timestamptz not null default now()
);

-- 4. TABUNG (yang benar benar menempati well)
create type jenis_tabung as enum ('DNA_RNA', 'RAW', 'SLIDE');
create type status_tabung as enum ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM', 'DIDISTRIBUSI', 'DIMUSNAHKAN');

create table tabung (
  id uuid primary key default gen_random_uuid(),
  sampel_id uuid not null references sampel(id) on delete cascade,
  jenis jenis_tabung not null,
  box_id int references box(id),
  well int check (well between 1 and 81),
  status status_tabung not null default 'MENUNGGU',
  beku_cair int not null default 0,
  kode_lama text,                     -- kode lama seperti A101, kalau ada
  created_at timestamptz not null default now(),
  unique (sampel_id, jenis)
);

-- Satu well hanya boleh diisi satu tabung yang masih ada di freezer
create unique index well_terisi_unik
  on tabung (box_id, well)
  where status in ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM');

-- 5. PROFIL PENGGUNA (terhubung ke login Supabase)
create table profil (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null,
  peran text not null default 'petugas' check (peran in ('admin', 'petugas', 'viewer'))
);

-- 6. MUTASI / AUDIT TRAIL
create type aksi_mutasi as enum ('IMPORT', 'SIMPAN', 'PINJAM', 'KEMBALI', 'DISTRIBUSI', 'MUSNAH', 'PINDAH');

create table mutasi (
  id bigserial primary key,
  tabung_id uuid not null references tabung(id) on delete cascade,
  aksi aksi_mutasi not null,
  catatan text,
  user_id uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now()
);

-- Otomatis: tiap PINJAM menambah hitungan beku cair dan mengubah status
create or replace function proses_mutasi() returns trigger
language plpgsql as $$
begin
  if new.aksi = 'PINJAM' then
    update tabung set status = 'DIPINJAM', beku_cair = beku_cair + 1 where id = new.tabung_id;
  elsif new.aksi in ('KEMBALI', 'SIMPAN') then
    update tabung set status = 'TERSIMPAN' where id = new.tabung_id;
  elsif new.aksi = 'DISTRIBUSI' then
    update tabung set status = 'DIDISTRIBUSI' where id = new.tabung_id;
  elsif new.aksi = 'MUSNAH' then
    update tabung set status = 'DIMUSNAHKAN' where id = new.tabung_id;
  end if;
  return new;
end $$;

create trigger trg_proses_mutasi
after insert on mutasi
for each row execute function proses_mutasi();

-- 7. VIEW: tabung lengkap dengan kode lokasi (contoh: C21113-05)
create view v_tabung with (security_invoker = true) as
select
  t.id, s.no_sampel, p.nama as penyakit, t.jenis, t.status, t.beku_cair,
  s.hasil, s.subtipe, s.bulan_terima, s.tahun,
  b.freezer, b.shelf, b.rak, b.slot, b.no_box, t.well,
  b.freezer || b.shelf || b.rak || b.slot || b.no_box || '-' || lpad(t.well::text, 2, '0') as kode_lokasi
from tabung t
join sampel s on s.id = t.sampel_id
join penyakit p on p.id = s.penyakit_id
left join box b on b.id = t.box_id;

-- 8. KEAMANAN (RLS): hanya pengguna yang sudah login yang bisa akses
alter table penyakit enable row level security;
alter table box      enable row level security;
alter table sampel   enable row level security;
alter table tabung   enable row level security;
alter table profil   enable row level security;
alter table mutasi   enable row level security;

create policy "login boleh baca" on penyakit for select to authenticated using (true);
create policy "login boleh baca" on box      for select to authenticated using (true);
create policy "login full akses" on sampel   for all    to authenticated using (true) with check (true);
create policy "login full akses" on tabung   for all    to authenticated using (true) with check (true);
create policy "login boleh baca" on profil   for select to authenticated using (true);
-- Pengguna hanya bisa membuat profilnya sendiri dengan peran petugas. Ganti peran lewat dashboard Supabase.
create policy "buat profil sendiri" on profil for insert to authenticated with check (id = auth.uid() and peran = 'petugas');
create policy "login boleh baca"   on mutasi for select to authenticated using (true);
create policy "login boleh tambah" on mutasi for insert to authenticated with check (true);
-- Mutasi sengaja tidak bisa diubah atau dihapus, supaya audit trail tetap utuh

-- 9. IZIN AKSES API untuk pengguna yang login (RLS di atas tetap berlaku)
grant usage on schema public to authenticated;
grant select on penyakit, box, profil, v_tabung to authenticated;
grant select, insert, update, delete on sampel, tabung to authenticated;
grant select, insert on mutasi to authenticated;
grant insert on profil to authenticated;
grant usage, select on all sequences in schema public to authenticated;