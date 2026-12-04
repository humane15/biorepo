-- =====================================================
-- Tahap 2 / Migrasi 4: fungsi untuk import sampel
--
-- Semua fungsi SECURITY INVOKER: berjalan dengan hak pengguna yang login,
-- jadi kebijakan RLS tetap berlaku.
-- =====================================================

-- Well yang sedang terisi, per box: {"<box_id>": [well, ...]}.
-- Dikembalikan sebagai satu nilai jsonb supaya tidak terpotong batas
-- jumlah baris API Supabase.
create or replace function peta_terisi()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(jsonb_object_agg(box_id::text, wells), '{}'::jsonb)
  from (
    select box_id, jsonb_agg(well order by well) as wells
    from (
      select box_id, well
      from tabung
      where status in ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM')
        and box_id is not null
        and well is not null
      union
      select box_id, well
      from well_lama
      where dikosongkan_at is null
    ) terisi
    group by box_id
  ) per_box;
$$;

-- Nomor sampel yang sudah ada di database untuk tahun tertentu.
create or replace function cek_duplikat(p_tahun int, p_nomor text[])
returns text[]
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(array_agg(no_sampel order by no_sampel), '{}'::text[])
  from sampel
  where tahun = p_tahun
    and no_sampel = any (p_nomor);
$$;

-- Menyimpan satu batch import secara atomik.
-- p_sampel: [{no_sampel, penyakit_kode, jenis_pemeriksaan, bulan_terima,
--             hasil, subtipe, tabung: [{jenis, box_id, well}]}]
-- Seluruh batch dibatalkan bila ada satu masalah. Kode error di awal pesan:
--   DUPLIKAT:<no>, WELL_TERISI:<kode lokasi>, BOX_TIDAK_SESUAI:<no>,
--   PENYAKIT_TIDAK_DIKENAL:<kode>, TANPA_TABUNG:<no>, TAHUN_TIDAK_VALID,
--   DATA_KOSONG, TIDAK_LOGIN
create or replace function import_sampel(p_tahun int, p_catatan text, p_sampel jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  s jsonb;
  t jsonb;
  v_penyakit_id int;
  v_shelf int;
  v_sampel_id uuid;
  v_tabung_id uuid;
  v_box box%rowtype;
  v_well int;
  v_kode text;
  v_jumlah_sampel int := 0;
  v_jumlah_tabung int := 0;
begin
  if auth.uid() is null then
    raise exception 'TIDAK_LOGIN';
  end if;
  if p_tahun is null or p_tahun < 2000 or p_tahun > 2100 then
    raise exception 'TAHUN_TIDAK_VALID';
  end if;
  if p_sampel is null or jsonb_typeof(p_sampel) <> 'array' or jsonb_array_length(p_sampel) = 0 then
    raise exception 'DATA_KOSONG';
  end if;

  -- Hanya satu import yang boleh menempatkan tabung pada satu waktu.
  -- Kunci dilepas otomatis di akhir transaksi.
  perform pg_advisory_xact_lock(hashtext('sigap-bio:penempatan'));

  for s in select value from jsonb_array_elements(p_sampel) loop
    select id, shelf into v_penyakit_id, v_shelf
    from penyakit
    where kode = s->>'penyakit_kode';
    if v_penyakit_id is null then
      raise exception 'PENYAKIT_TIDAK_DIKENAL:%', s->>'penyakit_kode';
    end if;

    if exists (
      select 1 from sampel where no_sampel = s->>'no_sampel' and tahun = p_tahun
    ) then
      raise exception 'DUPLIKAT:%', s->>'no_sampel';
    end if;

    if jsonb_typeof(s->'tabung') is distinct from 'array'
       or jsonb_array_length(s->'tabung') = 0 then
      raise exception 'TANPA_TABUNG:%', s->>'no_sampel';
    end if;

    insert into sampel (no_sampel, penyakit_id, jenis_pemeriksaan, bulan_terima, tahun, hasil, subtipe)
    values (
      s->>'no_sampel',
      v_penyakit_id,
      s->>'jenis_pemeriksaan',
      s->>'bulan_terima',
      p_tahun,
      s->>'hasil',
      s->>'subtipe'
    )
    returning id into v_sampel_id;
    v_jumlah_sampel := v_jumlah_sampel + 1;

    for t in select value from jsonb_array_elements(s->'tabung') loop
      v_well := (t->>'well')::int;

      select * into v_box from box where id = (t->>'box_id')::int;
      if not found or v_box.shelf <> v_shelf then
        raise exception 'BOX_TIDAK_SESUAI:%', s->>'no_sampel';
      end if;

      v_kode := v_box.freezer || v_box.shelf || v_box.rak || v_box.slot || v_box.no_box
                || '-' || lpad(v_well::text, 2, '0');

      if exists (
           select 1 from well_lama
           where box_id = v_box.id and well = v_well and dikosongkan_at is null
         )
         or exists (
           select 1 from tabung
           where box_id = v_box.id and well = v_well
             and status in ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM')
         ) then
        raise exception 'WELL_TERISI:%', v_kode;
      end if;

      insert into tabung (sampel_id, jenis, box_id, well, status)
      values (v_sampel_id, (t->>'jenis')::jenis_tabung, v_box.id, v_well, 'MENUNGGU')
      returning id into v_tabung_id;

      -- Semua mutasi dalam satu transaksi punya created_at yang sama (now()),
      -- dan itulah penanda satu batch import.
      insert into mutasi (tabung_id, aksi, catatan)
      values (v_tabung_id, 'IMPORT', p_catatan);

      v_jumlah_tabung := v_jumlah_tabung + 1;
    end loop;
  end loop;

  return jsonb_build_object(
    'waktu', now(),
    'jumlah_sampel', v_jumlah_sampel,
    'jumlah_tabung', v_jumlah_tabung
  );
end;
$$;

-- Daftar tabung dari satu batch import (untuk daftar hasil dan cetak label).
create or replace function tabung_batch_import(p_waktu timestamptz)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', v.id,
        'no_sampel', v.no_sampel,
        'tahun', v.tahun,
        'jenis', v.jenis,
        'penyakit', v.penyakit,
        'kode_lokasi', v.kode_lokasi,
        'status', v.status
      )
      order by v.shelf, v.rak, v.slot, v.no_box, v.well
    ),
    '[]'::jsonb
  )
  from mutasi m
  join v_tabung v on v.id = m.tabung_id
  where m.aksi = 'IMPORT'
    and m.created_at = p_waktu;
$$;

-- Batch import terakhir, untuk mencetak ulang label.
create or replace function daftar_batch_import(p_batas int default 10)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(jsonb_agg(b order by b.waktu desc), '[]'::jsonb)
  from (
    select
      m.created_at as waktu,
      min(m.catatan) as catatan,
      count(*) as jumlah_tabung,
      count(distinct t.sampel_id) as jumlah_sampel
    from mutasi m
    join tabung t on t.id = m.tabung_id
    where m.aksi = 'IMPORT'
    group by m.created_at
    order by m.created_at desc
    limit greatest(1, least(coalesce(p_batas, 10), 50))
  ) b;
$$;

-- Hanya pengguna yang login yang boleh memanggil fungsi-fungsi ini.
revoke execute on function peta_terisi() from public, anon;
revoke execute on function cek_duplikat(int, text[]) from public, anon;
revoke execute on function import_sampel(int, text, jsonb) from public, anon;
revoke execute on function tabung_batch_import(timestamptz) from public, anon;
revoke execute on function daftar_batch_import(int) from public, anon;

grant execute on function peta_terisi() to authenticated;
grant execute on function cek_duplikat(int, text[]) to authenticated;
grant execute on function import_sampel(int, text, jsonb) to authenticated;
grant execute on function tabung_batch_import(timestamptz) to authenticated;
grant execute on function daftar_batch_import(int) to authenticated;
