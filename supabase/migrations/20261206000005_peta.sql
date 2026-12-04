-- =====================================================
-- Tahap 3 / Migrasi 5: fungsi untuk Peta Freezer
--
-- - aksi_tabung: konfirmasi simpan, pinjam, kembali, distribusi, musnah.
--   Memvalidasi transisi status lalu MENAMBAH BARIS MUTASI; perubahan status
--   tetap dilakukan trigger proses_mutasi (tidak ada update status langsung).
-- - pindah_tabung: memindahkan tabung ke well kosong di shelf penyakitnya.
--   Trigger tidak menangani PINDAH, jadi posisi diubah di sini bersama
--   baris mutasi PINDAH dalam satu transaksi.
-- - ringkasan_freezer: angka untuk kartu ringkasan dan persentase per shelf.
-- - kosongkan_well_lama: admin menandai well lama sudah kosong.
-- =====================================================

alter table well_lama add column if not exists catatan_kosongkan text;

-- Aksi status tabung. Aturan (harus sama dengan src/lib/aksi.ts):
--   SIMPAN      dari MENUNGGU
--   PINJAM      dari TERSIMPAN                      (catatan wajib)
--   KEMBALI     dari DIPINJAM
--   DISTRIBUSI  dari TERSIMPAN, DIPINJAM            (catatan wajib)
--   MUSNAH      dari MENUNGGU, TERSIMPAN, DIPINJAM  (catatan wajib, hanya admin)
-- Viewer tidak boleh melakukan aksi apa pun.
create or replace function aksi_tabung(p_ids uuid[], p_aksi aksi_mutasi, p_catatan text)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_peran text;
  v_catatan text := nullif(btrim(coalesce(p_catatan, '')), '');
  v_boleh status_tabung[];
  v_jumlah_id int;
  v_jumlah int := 0;
  r record;
begin
  if auth.uid() is null then
    raise exception 'TIDAK_LOGIN';
  end if;
  select peran into v_peran from profil where id = auth.uid();
  if v_peran is null or v_peran = 'viewer' then
    raise exception 'TIDAK_BOLEH';
  end if;
  if p_aksi = 'MUSNAH' and v_peran <> 'admin' then
    raise exception 'HANYA_ADMIN';
  end if;

  v_boleh := case p_aksi
    when 'SIMPAN' then array['MENUNGGU']::status_tabung[]
    when 'PINJAM' then array['TERSIMPAN']::status_tabung[]
    when 'KEMBALI' then array['DIPINJAM']::status_tabung[]
    when 'DISTRIBUSI' then array['TERSIMPAN', 'DIPINJAM']::status_tabung[]
    when 'MUSNAH' then array['MENUNGGU', 'TERSIMPAN', 'DIPINJAM']::status_tabung[]
    else null
  end;
  if v_boleh is null then
    raise exception 'AKSI_TIDAK_VALID';
  end if;
  if p_aksi in ('PINJAM', 'DISTRIBUSI', 'MUSNAH') and v_catatan is null then
    raise exception 'CATATAN_WAJIB';
  end if;

  select count(distinct x) into v_jumlah_id from unnest(p_ids) as x;
  if coalesce(v_jumlah_id, 0) = 0 then
    raise exception 'DATA_KOSONG';
  end if;

  -- Kunci baris supaya dua petugas tidak mengubah tabung yang sama bersamaan.
  perform 1 from tabung where id = any (p_ids) order by id for update;

  for r in
    select v.id, v.status, v.kode_lokasi, v.no_sampel
    from v_tabung v
    where v.id = any (p_ids)
    order by v.kode_lokasi
  loop
    if not (r.status = any (v_boleh)) then
      raise exception 'STATUS_TIDAK_SESUAI:%', coalesce(r.kode_lokasi, r.no_sampel);
    end if;
    insert into mutasi (tabung_id, aksi, catatan) values (r.id, p_aksi, v_catatan);
    v_jumlah := v_jumlah + 1;
  end loop;

  if v_jumlah <> v_jumlah_id then
    raise exception 'TABUNG_TIDAK_DITEMUKAN';
  end if;

  return jsonb_build_object('jumlah', v_jumlah);
end;
$$;

-- Memindahkan tabung ke well kosong di shelf penyakit sampelnya.
create or replace function pindah_tabung(p_id uuid, p_box_id int, p_well int, p_catatan text)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_peran text;
  v_catatan text := nullif(btrim(coalesce(p_catatan, '')), '');
  v_status status_tabung;
  v_box_lama int;
  v_well_lama int;
  v_shelf_penyakit int;
  v_dari text;
  v_tujuan box%rowtype;
  v_ke text;
begin
  if auth.uid() is null then
    raise exception 'TIDAK_LOGIN';
  end if;
  select peran into v_peran from profil where id = auth.uid();
  if v_peran is null or v_peran = 'viewer' then
    raise exception 'TIDAK_BOLEH';
  end if;
  if v_catatan is null then
    raise exception 'CATATAN_WAJIB';
  end if;
  if p_well is null or p_well < 1 or p_well > 81 then
    raise exception 'WELL_TIDAK_VALID';
  end if;

  -- Kunci yang sama dengan import: penempatan dan pemindahan tidak berjalan bersamaan.
  perform pg_advisory_xact_lock(hashtext('sigap-bio:penempatan'));

  select t.status, t.box_id, t.well, p.shelf
    into v_status, v_box_lama, v_well_lama, v_shelf_penyakit
  from tabung t
  join sampel s on s.id = t.sampel_id
  join penyakit p on p.id = s.penyakit_id
  where t.id = p_id
  for update of t;
  if not found then
    raise exception 'TABUNG_TIDAK_DITEMUKAN';
  end if;

  select kode_lokasi into v_dari from v_tabung where id = p_id;

  if v_status not in ('MENUNGGU', 'TERSIMPAN') then
    raise exception 'STATUS_TIDAK_SESUAI:%', v_dari;
  end if;

  select * into v_tujuan from box where id = p_box_id;
  if not found then
    raise exception 'BOX_TIDAK_VALID';
  end if;
  if v_tujuan.shelf <> v_shelf_penyakit then
    raise exception 'SHELF_TIDAK_SESUAI:%', v_shelf_penyakit;
  end if;

  v_ke := v_tujuan.freezer || v_tujuan.shelf || v_tujuan.rak || v_tujuan.slot || v_tujuan.no_box
          || '-' || lpad(p_well::text, 2, '0');

  if v_box_lama = p_box_id and v_well_lama = p_well then
    raise exception 'WELL_SAMA';
  end if;
  if exists (
       select 1 from well_lama
       where box_id = p_box_id and well = p_well and dikosongkan_at is null
     )
     or exists (
       select 1 from tabung
       where box_id = p_box_id and well = p_well
         and status in ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM')
     ) then
    raise exception 'WELL_TERISI:%', v_ke;
  end if;

  update tabung set box_id = p_box_id, well = p_well where id = p_id;
  insert into mutasi (tabung_id, aksi, catatan)
  values (p_id, 'PINDAH', format('Dari %s ke %s. %s', v_dari, v_ke, v_catatan));

  return jsonb_build_object('dari', v_dari, 'ke', v_ke);
end;
$$;

-- Angka untuk kartu ringkasan Peta Freezer.
create or replace function ringkasan_freezer()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with terisi as (
    select box_id from tabung
    where status in ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM') and box_id is not null
    union all
    select box_id from well_lama where dikosongkan_at is null
  ),
  per_box as (
    select box_id, count(*) as jumlah from terisi group by box_id
  ),
  per_shelf as (
    select b.shelf, sum(b.kapasitas)::int as kapasitas, coalesce(sum(pb.jumlah), 0)::int as terisi
    from box b
    left join per_box pb on pb.box_id = b.id
    group by b.shelf
  )
  select jsonb_build_object(
    'tersimpan', (select count(*) from tabung where status = 'TERSIMPAN'),
    'menunggu', (select count(*) from tabung where status = 'MENUNGGU'),
    'dipinjam', (select count(*) from tabung where status = 'DIPINJAM'),
    'beku_cair_3', (
      select count(*) from tabung
      where beku_cair >= 3 and status in ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM')
    ),
    'well_lama', (select count(*) from well_lama where dikosongkan_at is null),
    'terisi', (select coalesce(sum(terisi), 0) from per_shelf),
    'kapasitas', (select coalesce(sum(kapasitas), 0) from per_shelf),
    'per_shelf', (
      select coalesce(
        jsonb_object_agg(shelf::text, jsonb_build_object('terisi', terisi, 'kapasitas', kapasitas)),
        '{}'::jsonb
      )
      from per_shelf
    )
  );
$$;

-- Admin menandai well lama sudah kosong (tabung lama dibuang/dipindah keluar).
-- SECURITY DEFINER karena well_lama sengaja tidak punya policy update.
create or replace function kosongkan_well_lama(p_id int, p_catatan text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_catatan text := nullif(btrim(coalesce(p_catatan, '')), '');
  v_kode_lama text;
begin
  if auth.uid() is null then
    raise exception 'TIDAK_LOGIN';
  end if;
  if not exists (select 1 from profil where id = auth.uid() and peran = 'admin') then
    raise exception 'HANYA_ADMIN';
  end if;
  if v_catatan is null then
    raise exception 'CATATAN_WAJIB';
  end if;

  update well_lama
  set dikosongkan_at = now(), dikosongkan_oleh = auth.uid(), catatan_kosongkan = v_catatan
  where id = p_id and dikosongkan_at is null
  returning kode_lama into v_kode_lama;
  if not found then
    raise exception 'TIDAK_DITEMUKAN';
  end if;

  return jsonb_build_object('kode_lama', v_kode_lama);
end;
$$;

revoke execute on function aksi_tabung(uuid[], aksi_mutasi, text) from public, anon;
revoke execute on function pindah_tabung(uuid, int, int, text) from public, anon;
revoke execute on function ringkasan_freezer() from public, anon;
revoke execute on function kosongkan_well_lama(int, text) from public, anon;

grant execute on function aksi_tabung(uuid[], aksi_mutasi, text) to authenticated;
grant execute on function pindah_tabung(uuid, int, int, text) to authenticated;
grant execute on function ringkasan_freezer() to authenticated;
grant execute on function kosongkan_well_lama(int, text) to authenticated;
