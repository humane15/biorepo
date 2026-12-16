-- Meniru bagian Supabase yang dipakai migrasi: peran API, auth.uid(), dan hak bawaan.
create role anon;
create role authenticated;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(), email text, last_sign_in_at timestamptz
);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;

-- Alat bantu uji, di luar schema public.
create schema uji;
grant usage on schema uji to authenticated;

-- Gagal bila p_sql berhasil atau errornya bukan p_kode.
create function uji.gagal(p_sql text, p_kode text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if position(p_kode in sqlerrm) > 0 then return; end if;
    raise exception 'diharapkan "%", dapat "%" dari: %', p_kode, sqlerrm, p_sql;
  end;
  raise exception 'diharapkan "%", tetapi berhasil: %', p_kode, p_sql;
end $$;

create function uji.sama(p_dapat anyelement, p_harap anyelement, p_ket text) returns void
language plpgsql as $$
begin
  if p_dapat is distinct from p_harap then
    raise exception '%: diharapkan "%", dapat "%"', p_ket, p_harap, p_dapat;
  end if;
end $$;

create function uji.id(p_nama text) returns uuid language sql immutable as
  $$ select md5('uji-' || p_nama)::uuid $$;

-- Masuk sebagai pengguna uji: admin, petugas, petugas2, viewer.
create function uji.masuk(p_nama text) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', uji.id(p_nama)::text, true) $$;

create function uji.siapkan_pengguna() returns void language plpgsql as $$
begin
  insert into auth.users (id, email)
  select uji.id(n), n || '@uji.test' from unnest(array['admin', 'petugas', 'petugas2', 'viewer']) n;
  insert into profil (id, nama, peran)
  values (uji.id('admin'), 'Admin', 'admin'), (uji.id('petugas'), 'Petugas', 'petugas'),
         (uji.id('petugas2'), 'Petugas 2', 'petugas'), (uji.id('viewer'), 'Viewer', 'viewer');
end $$;

-- Bawaan slot 4 box 3: box terakhir di rak, tidak berisi data lama.
create function uji.box(p_shelf int, p_rak int, p_slot int default 4, p_box int default 3)
returns int language plpgsql stable as $$
begin
  return (select id from box where shelf = p_shelf and rak = p_rak and slot = p_slot and no_box = p_box);
end $$;

-- Import satu sampel dengan satu tabung.
create function uji.import(p_no text, p_penyakit text, p_box int, p_well int, p_jenis text default 'RAW')
returns jsonb language plpgsql as $$
begin
  return import_sampel(2026, 'uji', jsonb_build_array(jsonb_build_object(
    'no_sampel', p_no, 'penyakit_kode', p_penyakit,
    'tabung', jsonb_build_array(jsonb_build_object('jenis', p_jenis, 'box_id', p_box, 'well', p_well)))));
end $$;
