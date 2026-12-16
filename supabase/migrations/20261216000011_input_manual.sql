-- =====================================================
-- Migrasi 11: input manual, koreksi, dan hapus
--
-- - input_sampel_manual: satu sampel per panggilan; tabung langsung TERSIMPAN.
-- - ubah_sampel_manual / hapus_sampel_manual: petugas untuk input miliknya di
--   hari yang sama (WIB), admin kapan saja. Hanya untuk sampel input manual.
-- - Data lama (well_lama) yang diganti atau dipindah dicatat di
--   well_lama.diganti_tabung_id, supaya bisa dipulihkan saat input dikoreksi.
-- - koreksi_sampel menyimpan riwayat koreksi dan tidak bergantung pada sampelnya,
--   karena mutasi ikut terhapus bila tabungnya dihapus.
--
-- Kode error: TIDAK_LOGIN, TIDAK_BOLEH, TAHUN_TIDAK_VALID, NOMOR_KOSONG,
--   PENYAKIT_TIDAK_DIKENAL:<kode>, TANPA_TABUNG:<no>, DUPLIKAT:<no>,
--   WELL_TIDAK_VALID, RAK_TIDAK_SESUAI:<no>, WELL_TERISI:<kode lokasi>,
--   WELL_LAMA_TIDAK_ADA:<kode lokasi>, TIDAK_DITEMUKAN, BUKAN_INPUT_MANUAL,
--   BUKAN_MILIK_ANDA, LEWAT_HARI, TABUNG_SUDAH_DIPAKAI:<no>, ALASAN_WAJIB
-- =====================================================

alter table well_lama add column diganti_tabung_id uuid references tabung(id) on delete set null;
-- Nomor urut tertinggi yang pernah dipakai per jenis tabung, contoh {"ALIQUOT": 3}.
-- Nomor tabung yang dihapus tidak dipakai lagi, karena labelnya mungkin sudah tercetak.
alter table sampel add column urutan_maks jsonb not null default '{}';
create index well_lama_diganti_idx on well_lama (diganti_tabung_id) where diganti_tabung_id is not null;

create table koreksi_sampel (
  id bigserial primary key,
  aksi text not null check (aksi in ('UBAH', 'HAPUS')),
  sampel_id uuid, -- sengaja tanpa foreign key: riwayat tetap ada setelah sampel dihapus
  no_sampel text not null,
  tahun int not null,
  data_lama jsonb,
  data_baru jsonb,
  alasan text,
  user_id uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now()
);
alter table koreksi_sampel enable row level security;
revoke all on koreksi_sampel from anon, authenticated;
grant select on koreksi_sampel to authenticated;
create policy "login boleh baca" on koreksi_sampel for select to authenticated using (true);

-- ===== FUNGSI INTERNAL (tidak bisa dipanggil lewat API) =====

create function kode_lokasi_box(p_box_id int, p_well int) returns text
language sql stable set search_path = public as $$
  select freezer || shelf || rak || slot || no_box || '-' || lpad(p_well::text, 2, '0') from box where id = p_box_id;
$$;

-- Memeriksa dan merapikan isian sampel. Tabung diperiksa di pasang_tabung_manual.
create function periksa_isian_manual(p_tahun int, p_sampel jsonb, p_kecuali uuid)
returns jsonb language plpgsql set search_path = public as $$
declare
  -- Huruf besar tanpa spasi, sama dengan normalisasiNomor di src/lib/excel/parser.ts.
  v_no text := upper(regexp_replace(coalesce(p_sampel->>'no_sampel', ''), '\s+', '', 'g'));
  v_penyakit_id int;
begin
  if p_tahun is null or p_tahun < 2000 or p_tahun > 2100 then
    raise exception 'TAHUN_TIDAK_VALID';
  end if;
  if v_no = '' then
    raise exception 'NOMOR_KOSONG';
  end if;
  select id into v_penyakit_id from penyakit where kode = p_sampel->>'penyakit_kode';
  if v_penyakit_id is null then
    raise exception 'PENYAKIT_TIDAK_DIKENAL:%', p_sampel->>'penyakit_kode';
  end if;
  if jsonb_typeof(p_sampel->'tabung') is distinct from 'array' or jsonb_array_length(p_sampel->'tabung') = 0 then
    raise exception 'TANPA_TABUNG:%', v_no;
  end if;
  if exists (
    select 1 from sampel where no_sampel = v_no and tahun = p_tahun and id is distinct from p_kecuali
  ) then
    raise exception 'DUPLIKAT:%', v_no;
  end if;
  return jsonb_build_object(
    'no_sampel', v_no,
    'penyakit_id', v_penyakit_id,
    'jenis_pemeriksaan', nullif(btrim(p_sampel->>'jenis_pemeriksaan'), ''),
    'bulan_terima', nullif(btrim(p_sampel->>'bulan_terima'), ''),
    'hasil', nullif(btrim(p_sampel->>'hasil'), ''),
    'subtipe', nullif(btrim(p_sampel->>'subtipe'), '')
  );
end $$;

-- Menaruh satu tabung di well pilihan petugas. p_tabung_id null = tabung baru.
-- p_t: {jenis, box_id, well, dari: {box_id, well} | null}
create function pasang_tabung_manual(p_sampel_id uuid, p_tabung_id uuid, p_t jsonb, p_urutan int)
returns uuid language plpgsql set search_path = public as $$
declare
  v_id uuid := p_tabung_id;
  v_box int := (p_t->>'box_id')::int;
  v_well int := (p_t->>'well')::int;
  v_dari_box int := (p_t->'dari'->>'box_id')::int;
  v_dari_well int := (p_t->'dari'->>'well')::int;
  v_no text;
  v_penyakit_id int;
  v_kode text;
  v_kode_lama text;
  v_kode_dari text;
begin
  if v_well is null or v_well not between 1 and 81 or not exists (select 1 from box where id = v_box) then
    raise exception 'WELL_TIDAK_VALID';
  end if;
  select no_sampel, penyakit_id into v_no, v_penyakit_id from sampel where id = p_sampel_id;
  v_kode := kode_lokasi_box(v_box, v_well);
  -- Posisi yang tidak berubah tetap sah walau raknya sudah diberikan ke penyakit lain.
  if not rak_sesuai(v_box, v_penyakit_id)
     and not exists (select 1 from tabung where id = v_id and box_id = v_box and well = v_well) then
    raise exception 'RAK_TIDAK_SESUAI:%', v_no;
  end if;
  if exists (
    select 1 from tabung
    where box_id = v_box and well = v_well and status in ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM')
      and id is distinct from v_id
  ) then
    raise exception 'WELL_TERISI:%', v_kode;
  end if;

  if v_id is null then
    insert into tabung (sampel_id, jenis, urutan, box_id, well)
    values (p_sampel_id, (p_t->>'jenis')::jenis_tabung, p_urutan, v_box, v_well)
    returning id into v_id;
    -- Trigger proses_mutasi mengubah status menjadi TERSIMPAN saat SIMPAN.
    insert into mutasi (tabung_id, aksi, catatan) values (v_id, 'IMPORT', 'Input manual');
    insert into mutasi (tabung_id, aksi, catatan) values (v_id, 'SIMPAN', 'Input manual');
  else
    update tabung
    set jenis = (p_t->>'jenis')::jenis_tabung, urutan = p_urutan, box_id = v_box, well = v_well
    where id = v_id;
  end if;

  -- Data lama di well tujuan diganti tabung ini.
  update well_lama
  set dikosongkan_at = now(), dikosongkan_oleh = auth.uid(), diganti_tabung_id = v_id,
      catatan_kosongkan = 'Diganti input manual ' || v_no
  where box_id = v_box and well = v_well and dikosongkan_at is null
  returning kode_lama into v_kode_lama;

  -- Tabung dipindah dari well data lama di tempat lain.
  if v_dari_box is not null and (v_dari_box, v_dari_well) is distinct from (v_box, v_well) then
    update well_lama
    set dikosongkan_at = coalesce(dikosongkan_at, now()), dikosongkan_oleh = coalesce(dikosongkan_oleh, auth.uid()),
        diganti_tabung_id = v_id,
        catatan_kosongkan = format('Dipindah ke %s, input manual %s', v_kode, v_no)
    where box_id = v_dari_box and well = v_dari_well
      -- Sudah dikosongkan oleh tabung ini sendiri, lalu well-nya dipakai tabung lain: tetap sah.
      and (dikosongkan_at is null or diganti_tabung_id = v_id)
    returning kode_lama into v_kode_dari;
    if not found then
      raise exception 'WELL_LAMA_TIDAK_ADA:%', kode_lokasi_box(v_dari_box, v_dari_well);
    end if;
  end if;

  -- Kaitan lama yang tidak lagi sesuai isian dilepas.
  update well_lama set diganti_tabung_id = null
  where diganti_tabung_id = v_id
    and (box_id, well) is distinct from (v_box, v_well)
    and (box_id, well) is distinct from (v_dari_box, v_dari_well);

  update tabung set kode_lama = coalesce(v_kode_dari, v_kode_lama) where id = v_id;
  return v_id;
end $$;

-- Mengembalikan data lama yang pernah diganti tabung-tabung ini,
-- kecuali well-nya sudah dipakai tabung lain. Kaitan ke well yang tidak bisa dikembalikan
-- dipertahankan, supaya asal tabung tidak hilang saat tabungnya dikoreksi.
create function pulihkan_well_lama(p_tabung uuid[]) returns void
language plpgsql set search_path = public as $$
begin
  update well_lama w
  set dikosongkan_at = null, dikosongkan_oleh = null, catatan_kosongkan = null, diganti_tabung_id = null
  where w.diganti_tabung_id = any (p_tabung)
    and not exists (
      select 1 from tabung t
      where t.box_id = w.box_id and t.well = w.well
        and t.status in ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM')
        and t.id <> all (p_tabung)
    );
end $$;

-- Isi sampel sebagai objek datar, untuk riwayat koreksi.
create function potret_sampel(p_id uuid) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'no_sampel', s.no_sampel,
    'tahun', s.tahun,
    'penyakit', p.nama,
    'bulan_terima', s.bulan_terima,
    'jenis_pemeriksaan', s.jenis_pemeriksaan,
    'hasil', s.hasil,
    'subtipe', s.subtipe,
    'tabung', (
      select string_agg(
        t.jenis || case when t.urutan > 1 then '-' || t.urutan else '' end
        || coalesce(' ' || kode_lokasi_box(t.box_id, t.well), '')
        || coalesce((
             select ' (dari ' || string_agg(kode_lokasi_box(w.box_id, w.well), ', ' order by w.id) || ')'
             from well_lama w
             where w.diganti_tabung_id = t.id and (w.box_id, w.well) is distinct from (t.box_id, t.well)
           ), ''),
        ', ' order by t.jenis, t.urutan
      )
      from tabung t where t.sampel_id = s.id
    )
  )
  from sampel s join penyakit p on p.id = s.penyakit_id
  where s.id = p_id;
$$;

-- Boleh menulis data sampel? (admin atau petugas)
create function pastikan_petugas() returns void
language plpgsql stable set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'TIDAK_LOGIN';
  end if;
  if coalesce(peran_saya(), '') not in ('admin', 'petugas') then
    raise exception 'TIDAK_BOLEH';
  end if;
end $$;

-- Mengunci sampel dan memeriksa hak koreksi. HARUS sama dengan src/lib/koreksi.ts.
create function kunci_untuk_koreksi(p_id uuid) returns sampel
language plpgsql set search_path = public as $$
declare
  s sampel;
begin
  perform pastikan_petugas();
  perform pg_advisory_xact_lock(hashtext('sigap-bio:penempatan'));
  select * into s from sampel where id = p_id for update;
  if not found then
    raise exception 'TIDAK_DITEMUKAN';
  end if;
  if s.sumber <> 'MANUAL' then
    raise exception 'BUKAN_INPUT_MANUAL';
  end if;
  if peran_saya() <> 'admin' then
    if s.dibuat_oleh is distinct from auth.uid() then
      raise exception 'BUKAN_MILIK_ANDA';
    end if;
    if (s.created_at at time zone 'Asia/Jakarta')::date <> (now() at time zone 'Asia/Jakarta')::date then
      raise exception 'LEWAT_HARI';
    end if;
  end if;
  -- aksi_tabung (pinjam, dst.) tidak memakai kunci penempatan; tunggu sampai selesai.
  perform 1 from tabung where sampel_id = p_id for update;
  return s;
end $$;

-- ===== FUNGSI UNTUK APLIKASI =====

-- p_sampel: {no_sampel, penyakit_kode, jenis_pemeriksaan, bulan_terima, hasil, subtipe,
--            tabung: [{id, jenis, box_id, well, dari: {box_id, well} | null}]}
create function input_sampel_manual(p_tahun int, p_sampel jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v jsonb;
  t jsonb;
  v_id uuid;
begin
  perform pastikan_petugas();
  -- Kunci yang sama dengan import: hanya satu penempatan pada satu waktu.
  perform pg_advisory_xact_lock(hashtext('sigap-bio:penempatan'));
  v := periksa_isian_manual(p_tahun, p_sampel, null);

  insert into sampel (no_sampel, penyakit_id, tahun, jenis_pemeriksaan, bulan_terima, hasil, subtipe, sumber)
  values (v->>'no_sampel', (v->>'penyakit_id')::int, p_tahun, v->>'jenis_pemeriksaan', v->>'bulan_terima',
          v->>'hasil', v->>'subtipe', 'MANUAL')
  returning id into v_id;

  for t in select value from jsonb_array_elements(p_sampel->'tabung') loop
    perform pasang_tabung_manual(v_id, null, t, (
      select count(*)::int + 1 from tabung where sampel_id = v_id and jenis = (t->>'jenis')::jenis_tabung
    ));
  end loop;

  return jsonb_build_object('sampel_id', v_id);
end;
$$;

create function ubah_sampel_manual(p_id uuid, p_tahun int, p_sampel jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s sampel;
  v jsonb;
  t jsonb;
  lama record;
  v_potret jsonb;
  v_potret_baru jsonb;
  v_diberi uuid[];            -- id tabung lama yang masih ada di isian
  v_disentuh uuid[] := '{}';  -- tabung yang jenis, posisi, atau asalnya berubah
  v_bergeser uuid[] := '{}';  -- tabung yang posisinya berubah
  v_dibuang uuid[];
  v_maks jsonb;               -- urutan tertinggi per jenis yang pernah dipakai
  v_urutan int;
  v_cetak_ulang boolean;
begin
  s := kunci_untuk_koreksi(p_id);
  v_potret := potret_sampel(p_id);
  v := periksa_isian_manual(p_tahun, p_sampel, p_id);
  v_cetak_ulang := s.no_sampel <> v->>'no_sampel' or s.tahun <> p_tahun;

  select coalesce(array_agg((x->>'id')::uuid), '{}') into v_diberi
  from jsonb_array_elements(p_sampel->'tabung') x where x->>'id' is not null;
  if cardinality(v_diberi) <> (select count(*) from tabung where sampel_id = p_id and id = any (v_diberi)) then
    raise exception 'TIDAK_DITEMUKAN';
  end if;

  -- 1. Cari tabung yang berubah. Yang tidak berubah tidak disentuh sama sekali.
  for t in select value from jsonb_array_elements(p_sampel->'tabung') where value->>'id' is not null loop
    select * into lama from tabung where id = (t->>'id')::uuid;
    if lama.jenis::text <> t->>'jenis'
       or (lama.box_id, lama.well) is distinct from ((t->>'box_id')::int, (t->>'well')::int) then
      v_disentuh := v_disentuh || lama.id;
      v_cetak_ulang := true;
      if (lama.box_id, lama.well) is distinct from ((t->>'box_id')::int, (t->>'well')::int) then
        v_bergeser := v_bergeser || lama.id;
      end if;
    elsif (
      case when t->'dari'->>'box_id' is null
             or ((t->'dari'->>'box_id')::int, (t->'dari'->>'well')::int) = (lama.box_id, lama.well)
        then exists (
          select 1 from well_lama w
          where w.diganti_tabung_id = lama.id and (w.box_id, w.well) is distinct from (lama.box_id, lama.well)
        )
        else not exists (
          select 1 from well_lama w
          where w.diganti_tabung_id = lama.id
            and (w.box_id, w.well) = ((t->'dari'->>'box_id')::int, (t->'dari'->>'well')::int)
        )
      end
    ) then
      v_disentuh := v_disentuh || lama.id;
    end if;
  end loop;
  select coalesce(array_agg(id), '{}') into v_dibuang from tabung where sampel_id = p_id and id <> all (v_diberi);

  -- Tabung yang sudah dipinjam, dipindah, dst. punya riwayat fisik; ubah lewat menu Mutasi.
  if exists (
    select 1 from mutasi where tabung_id = any (v_disentuh || v_dibuang) and aksi not in ('IMPORT', 'SIMPAN')
  ) then
    raise exception 'TABUNG_SUDAH_DIPAKAI:%', s.no_sampel;
  end if;

  -- 2. Kosongkan dulu semua posisi yang berubah, supaya dua tabung bisa bertukar tempat.
  select coalesce(jsonb_object_agg(jenis, n), '{}') into v_maks
  from (
    select jenis, max(n) as n
    from (
      select jenis::text as jenis, urutan as n from tabung where sampel_id = p_id
      union all
      select key, value::int from jsonb_each_text(s.urutan_maks)
    ) x
    group by jenis
  ) m;
  perform pulihkan_well_lama(v_disentuh || v_dibuang);
  delete from tabung where id = any (v_dibuang);
  update tabung set box_id = null, well = null where id = any (v_bergeser);

  -- 3. Data sampel.
  update sampel
  set no_sampel = v->>'no_sampel', penyakit_id = (v->>'penyakit_id')::int, tahun = p_tahun,
      jenis_pemeriksaan = v->>'jenis_pemeriksaan', bulan_terima = v->>'bulan_terima',
      hasil = v->>'hasil', subtipe = v->>'subtipe'
  where id = p_id;
  if s.penyakit_id <> (v->>'penyakit_id')::int and exists (
    select 1 from tabung
    where sampel_id = p_id and box_id is not null and status in ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM')
      and not rak_sesuai(box_id, (v->>'penyakit_id')::int)
  ) then
    raise exception 'RAK_TIDAK_SESUAI:%', v->>'no_sampel';
  end if;

  -- 4. Pasang tabung yang berubah dan yang baru. Nomor urut yang sudah tercetak di label
  --    tidak berubah dan tidak dipakai ulang.
  for t in select value from jsonb_array_elements(p_sampel->'tabung') loop
    if t->>'id' is not null and not ((t->>'id')::uuid = any (v_disentuh)) then
      continue;
    end if;
    select urutan into v_urutan from tabung where id = (t->>'id')::uuid and jenis::text = t->>'jenis';
    if v_urutan is null then
      v_urutan := coalesce((v_maks->>(t->>'jenis'))::int, 0) + 1;
      v_maks := v_maks || jsonb_build_object(t->>'jenis', v_urutan);
      v_cetak_ulang := true;
    end if;
    perform pasang_tabung_manual(p_id, (t->>'id')::uuid, t, v_urutan);
  end loop;

  update sampel set urutan_maks = v_maks where id = p_id;

  v_potret_baru := potret_sampel(p_id);
  if v_potret_baru <> v_potret then
    insert into koreksi_sampel (aksi, sampel_id, no_sampel, tahun, data_lama, data_baru)
    values ('UBAH', p_id, v->>'no_sampel', p_tahun, v_potret, v_potret_baru);
  end if;

  return jsonb_build_object('cetak_ulang', v_cetak_ulang);
end;
$$;

create function hapus_sampel_manual(p_id uuid, p_alasan text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s sampel;
  v_alasan text := nullif(btrim(coalesce(p_alasan, '')), '');
  v_tabung uuid[];
begin
  s := kunci_untuk_koreksi(p_id);
  if v_alasan is null then
    raise exception 'ALASAN_WAJIB';
  end if;
  select coalesce(array_agg(id), '{}') into v_tabung from tabung where sampel_id = p_id;
  if exists (
    select 1 from mutasi where tabung_id = any (v_tabung) and aksi in ('PINJAM', 'DISTRIBUSI', 'MUSNAH')
  ) then
    raise exception 'TABUNG_SUDAH_DIPAKAI:%', s.no_sampel;
  end if;

  insert into koreksi_sampel (aksi, sampel_id, no_sampel, tahun, data_lama, alasan)
  values ('HAPUS', p_id, s.no_sampel, s.tahun, potret_sampel(p_id), v_alasan);
  perform pulihkan_well_lama(v_tabung);
  delete from sampel where id = p_id; -- tabung dan mutasi ikut terhapus (cascade)

  return jsonb_build_object('no_sampel', s.no_sampel);
end;
$$;

-- ===== AUDIT =====

create or replace view v_audit with (security_invoker = true) as
select
  'mutasi-' || m.id as id,
  m.created_at as waktu,
  m.aksi::text as aksi,
  m.catatan,
  m.user_id,
  pr.nama as nama_pengguna,
  v.no_sampel,
  v.tahun,
  v.jenis::text as jenis,
  v.penyakit,
  v.kode_lokasi,
  null::text as kode_lama,
  v.urutan
from mutasi m
join v_tabung v on v.id = m.tabung_id
left join profil pr on pr.id = m.user_id

union all

select
  'well-lama-' || w.id,
  w.dikosongkan_at,
  'KOSONGKAN_LAMA',
  w.catatan_kosongkan,
  w.dikosongkan_oleh,
  pr.nama,
  null, null, null, null,
  b.freezer || b.shelf || b.rak || b.slot || b.no_box || '-' || lpad(w.well::text, 2, '0'),
  w.kode_lama,
  null
from well_lama w
join box b on b.id = w.box_id
left join profil pr on pr.id = w.dikosongkan_oleh
where w.dikosongkan_at is not null

union all

select
  'koreksi-' || k.id,
  k.created_at,
  k.aksi || '_SAMPEL',
  case k.aksi
    when 'HAPUS' then k.alasan || '. ' || coalesce(k.data_lama->>'tabung', '')
    else (
      select string_agg(
        format('%s: %s → %s', replace(l.key, '_', ' '), coalesce(l.value, '-'), coalesce(k.data_baru->>l.key, '-')), '; '
      )
      from jsonb_each_text(k.data_lama) l
      where l.value is distinct from k.data_baru->>l.key
    )
  end,
  k.user_id,
  pr.nama,
  k.no_sampel,
  k.tahun,
  null,
  k.data_lama->>'penyakit',
  null,
  null,
  null
from koreksi_sampel k
left join profil pr on pr.id = k.user_id

union all

select
  'rak-' || r.id,
  r.created_at,
  'ATUR_RAK',
  coalesce(dari.nama, 'Kosong') || ' → ' || coalesce(ke.nama, 'Kosong'),
  r.user_id,
  pr.nama,
  null, null, null, null,
  format('Shelf %s Rak %s', r.shelf, r.rak),
  null,
  null
from rak_penyakit_log r
left join penyakit dari on dari.id = r.dari_penyakit_id
left join penyakit ke on ke.id = r.ke_penyakit_id
left join profil pr on pr.id = r.user_id;

-- ===== HAK =====

revoke execute on function kode_lokasi_box(int, int) from public, anon, authenticated;
revoke execute on function periksa_isian_manual(int, jsonb, uuid) from public, anon, authenticated;
revoke execute on function pasang_tabung_manual(uuid, uuid, jsonb, int) from public, anon, authenticated;
revoke execute on function pulihkan_well_lama(uuid[]) from public, anon, authenticated;
revoke execute on function potret_sampel(uuid) from public, anon, authenticated;
revoke execute on function pastikan_petugas() from public, anon, authenticated;
revoke execute on function kunci_untuk_koreksi(uuid) from public, anon, authenticated;

revoke execute on function input_sampel_manual(int, jsonb) from public, anon;
revoke execute on function ubah_sampel_manual(uuid, int, jsonb) from public, anon;
revoke execute on function hapus_sampel_manual(uuid, text) from public, anon;
grant execute on function input_sampel_manual(int, jsonb) to authenticated;
grant execute on function ubah_sampel_manual(uuid, int, jsonb) to authenticated;
grant execute on function hapus_sampel_manual(uuid, text) to authenticated;
