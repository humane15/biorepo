-- =====================================================
-- Migrasi 10: rak per penyakit dan beberapa tabung berjenis sama
--
-- PERHATIAN: menghapus kolom penyakit.shelf. Versi aplikasi sebelum fitur ini
-- berhenti bekerja setelah migrasi dijalankan. Cadangkan database dulu.
--
-- - Satu rak hanya milik satu penyakit; satu penyakit boleh punya banyak rak.
-- - Penyakit wajib_shelf_bawah (TB, bioresiko) hanya boleh di Shelf 1.
-- - Tabung yang sudah ada tidak ikut pindah; v_tabung.perlu_pindah menandainya.
-- =====================================================

-- 1. PENYAKIT
alter table penyakit add column wajib_shelf_bawah boolean not null default false;
update penyakit set wajib_shelf_bawah = true where kode = 'TB';
alter table penyakit drop column shelf;
insert into penyakit (kode, nama) values
  ('DIF', 'Difteri'),
  ('FIL', 'Filaria'),
  ('KUL', 'Kultur bakteri');

-- 2. RAK PENYAKIT
create table rak_penyakit (
  freezer text not null default 'C2',
  shelf int not null check (shelf between 1 and 5),
  rak int not null check (rak between 1 and 4),
  penyakit_id int not null references penyakit(id),
  primary key (freezer, shelf, rak)
);

insert into rak_penyakit (shelf, rak, penyakit_id)
select v.shelf, v.rak, p.id
from (values
  (1, 1, 'TB'),  (1, 2, 'TB'),  (1, 3, 'TB'),  (1, 4, 'TB'),
  (2, 1, 'ILI'), (2, 2, 'ILI'), (2, 3, 'ILI'), (2, 4, 'ILI'),
  (3, 1, 'HPV'), (3, 2, 'HPV'), (3, 3, 'HPV'), (3, 4, 'HPV'),
  (4, 1, 'PER'), (4, 2, 'PER'), (4, 3, 'DIF'), (4, 4, 'DIF'),
  (5, 1, 'MAL'), (5, 2, 'MAL'), (5, 3, 'FIL'), (5, 4, 'KUL')
) as v(shelf, rak, kode)
join penyakit p on p.kode = v.kode;

create table rak_penyakit_log (
  id bigserial primary key,
  freezer text not null,
  shelf int not null,
  rak int not null,
  dari_penyakit_id int references penyakit(id),
  ke_penyakit_id int references penyakit(id),
  user_id uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now()
);

create function cek_shelf_bawah() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.shelf <> 1 and (select wajib_shelf_bawah from penyakit where id = new.penyakit_id) then
    raise exception 'WAJIB_SHELF_BAWAH';
  end if;
  return new;
end $$;
create trigger trg_cek_shelf_bawah
before insert or update on rak_penyakit
for each row execute function cek_shelf_bawah();

create function catat_rak_penyakit() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    insert into rak_penyakit_log (freezer, shelf, rak, dari_penyakit_id)
    values (old.freezer, old.shelf, old.rak, old.penyakit_id);
  elsif tg_op = 'INSERT' then
    insert into rak_penyakit_log (freezer, shelf, rak, ke_penyakit_id)
    values (new.freezer, new.shelf, new.rak, new.penyakit_id);
  elsif old.penyakit_id <> new.penyakit_id then
    insert into rak_penyakit_log (freezer, shelf, rak, dari_penyakit_id, ke_penyakit_id)
    values (new.freezer, new.shelf, new.rak, old.penyakit_id, new.penyakit_id);
  end if;
  return null;
end $$;
create trigger trg_catat_rak_penyakit
after insert or update or delete on rak_penyakit
for each row execute function catat_rak_penyakit();

alter table rak_penyakit enable row level security;
alter table rak_penyakit_log enable row level security;
revoke all on rak_penyakit, rak_penyakit_log from anon, authenticated;
grant select on rak_penyakit, rak_penyakit_log to authenticated;
create policy "login boleh baca" on rak_penyakit for select to authenticated using (true);
create policy "login boleh baca" on rak_penyakit_log for select to authenticated using (true);

-- Apakah box berada di rak milik penyakit ini?
create function rak_sesuai(p_box_id int, p_penyakit_id int) returns boolean
language sql stable set search_path = public as $$
  select exists (
    select 1
    from box b
    join rak_penyakit r on (r.freezer, r.shelf, r.rak) = (b.freezer, b.shelf, b.rak)
    where b.id = p_box_id and r.penyakit_id = p_penyakit_id
  );
$$;

-- 3. SAMPEL: asal data dan pembuatnya (dipakai untuk hak koreksi input manual)
alter table sampel
  add column sumber text not null default 'IMPORT' check (sumber in ('IMPORT', 'MANUAL')),
  add column dibuat_oleh uuid references auth.users(id) default auth.uid();

drop policy "petugas boleh tambah" on sampel;
create policy "petugas boleh tambah" on sampel for insert to authenticated
  with check (
    peran_saya() in ('admin', 'petugas')
    and sumber = 'IMPORT'
    and dibuat_oleh = auth.uid()
  );

-- 4. TABUNG: beberapa tabung berjenis sama, dan penjaga rak untuk semua jalur
alter table tabung add column urutan int not null default 1 check (urutan >= 1);
alter table tabung drop constraint tabung_sampel_id_jenis_key;
alter table tabung add constraint tabung_sampel_id_jenis_urutan_key unique (sampel_id, jenis, urutan);

create function cek_rak_tabung() returns trigger
language plpgsql set search_path = public as $$
declare
  v_penyakit_id int;
  v_no_sampel text;
begin
  if new.box_id is null then
    return new;
  end if;
  -- Posisi tidak berubah: tabung boleh tetap di rak yang sudah berganti penyakit sampai dipindah.
  if tg_op = 'UPDATE' and (new.box_id, new.well) = (old.box_id, old.well) then
    return new;
  end if;
  select penyakit_id, no_sampel into v_penyakit_id, v_no_sampel from sampel where id = new.sampel_id;
  if not rak_sesuai(new.box_id, v_penyakit_id) then
    raise exception 'RAK_TIDAK_SESUAI:%', v_no_sampel;
  end if;
  return new;
end $$;
create trigger trg_cek_rak_tabung
before insert or update of box_id, well on tabung
for each row execute function cek_rak_tabung();

create or replace view v_tabung with (security_invoker = true) as
select
  t.id, s.no_sampel, p.nama as penyakit, t.jenis, t.status, t.beku_cair,
  s.hasil, s.subtipe, s.bulan_terima, s.tahun,
  b.freezer, b.shelf, b.rak, b.slot, b.no_box, t.well,
  b.freezer || b.shelf || b.rak || b.slot || b.no_box || '-' || lpad(t.well::text, 2, '0') as kode_lokasi,
  t.sampel_id,
  p.kode as penyakit_kode,
  t.urutan,
  s.sumber,
  s.dibuat_oleh,
  s.created_at as dibuat_pada,
  (
    t.status in ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM')
    and t.box_id is not null
    and r.penyakit_id is distinct from s.penyakit_id
  ) as perlu_pindah
from tabung t
join sampel s on s.id = t.sampel_id
join penyakit p on p.id = s.penyakit_id
left join box b on b.id = t.box_id
left join rak_penyakit r on (r.freezer, r.shelf, r.rak) = (b.freezer, b.shelf, b.rak);

-- 5. FUNGSI LAMA yang memakai aturan shelf
-- Sama dengan migrasi 4, kecuali pemeriksaan rak.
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
    select id into v_penyakit_id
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
      if not found or not rak_sesuai(v_box.id, v_penyakit_id) then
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

-- Sama dengan migrasi 5 (dibuat security definer di migrasi 8), kecuali pemeriksaan rak.
create or replace function pindah_tabung(p_id uuid, p_box_id int, p_well int, p_catatan text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_peran text;
  v_catatan text := nullif(btrim(coalesce(p_catatan, '')), '');
  v_status status_tabung;
  v_box_lama int;
  v_well_lama int;
  v_penyakit_id int;
  v_no_sampel text;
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

  select t.status, t.box_id, t.well, s.penyakit_id, s.no_sampel
    into v_status, v_box_lama, v_well_lama, v_penyakit_id, v_no_sampel
  from tabung t
  join sampel s on s.id = t.sampel_id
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
  if not rak_sesuai(v_tujuan.id, v_penyakit_id) then
    raise exception 'RAK_TIDAK_SESUAI:%', v_no_sampel;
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
        'urutan', v.urutan,
        'penyakit', v.penyakit,
        'kode_lokasi', v.kode_lokasi,
        'status', v.status,
        'beku_cair', v.beku_cair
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

-- Hanya batch dari file; input manual punya daftarnya sendiri.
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
    join sampel s on s.id = t.sampel_id
    where m.aksi = 'IMPORT'
      and s.sumber = 'IMPORT'
    group by m.created_at
    order by m.created_at desc
    limit greatest(1, least(coalesce(p_batas, 10), 50))
  ) b;
$$;

-- per_penyakit: rak milik penyakit, kapasitas dan well terisi di rak itu (termasuk data lama),
-- serta jumlah tabung per status.
create or replace function statistik_dashboard(p_tahun int)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'per_penyakit', (
      select coalesce(jsonb_agg(to_jsonb(x) - 'urut' order by x.urut nulls last, x.kode), '[]'::jsonb)
      from (
        select
          p.kode,
          p.nama,
          min(r.urut) as urut,
          coalesce(min(r.rak::text)::jsonb, '[]'::jsonb) as rak,
          coalesce(min(r.kapasitas), 0) as kapasitas,
          coalesce(min(r.terisi), 0) as terisi,
          count(t.id) filter (where t.status = 'MENUNGGU') as menunggu,
          count(t.id) filter (where t.status = 'TERSIMPAN') as tersimpan,
          count(t.id) filter (where t.status = 'DIPINJAM') as dipinjam
        from penyakit p
        left join (
          -- Satu baris per penyakit: rak miliknya, kapasitas, dan well yang terisi di sana.
          select
            rp.penyakit_id,
            min(rp.shelf * 10 + rp.rak) as urut,
            jsonb_agg(jsonb_build_object('shelf', rp.shelf, 'rak', rp.rak) order by rp.shelf, rp.rak) as rak,
            sum(i.kapasitas)::int as kapasitas,
            sum(i.terisi)::int as terisi
          from rak_penyakit rp
          join (
            select b.freezer, b.shelf, b.rak, sum(b.kapasitas) as kapasitas, sum(coalesce(pb.n, 0)) as terisi
            from box b
            left join (
              select box_id, count(*) as n
              from (
                select box_id from tabung where status in ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM')
                union all
                select box_id from well_lama where dikosongkan_at is null
              ) isi
              group by box_id
            ) pb on pb.box_id = b.id
            group by b.freezer, b.shelf, b.rak
          ) i on (i.freezer, i.shelf, i.rak) = (rp.freezer, rp.shelf, rp.rak)
          group by rp.penyakit_id
        ) r on r.penyakit_id = p.id
        left join sampel s on s.penyakit_id = p.id
        left join tabung t on t.sampel_id = s.id
        group by p.id
      ) x
    ),
    'perlu_pindah', (select count(*) from v_tabung where perlu_pindah),
    'per_bulan', (
      select coalesce(jsonb_agg(y), '[]'::jsonb)
      from (
        select
          s.bulan_terima,
          count(distinct s.id) as jumlah_sampel,
          count(t.id) as jumlah_tabung
        from sampel s
        left join tabung t on t.sampel_id = s.id
        where s.tahun = p_tahun
        group by s.bulan_terima
      ) y
    ),
    'tahun_tersedia', (
      select coalesce(jsonb_agg(tahun order by tahun desc), '[]'::jsonb)
      from (select distinct tahun from sampel) z
    )
  );
$$;

create or replace function laporan_sampel(p_tahun int, p_penyakit text default null)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'no_sampel', s.no_sampel,
        'tahun', s.tahun,
        'bulan_terima', s.bulan_terima,
        'jenis_pemeriksaan', s.jenis_pemeriksaan,
        'hasil', s.hasil,
        'subtipe', s.subtipe,
        'penyakit_kode', p.kode,
        'created_at', s.created_at,
        'tabung', (
          select coalesce(
            jsonb_agg(
              jsonb_build_object(
                'jenis', v.jenis, 'urutan', v.urutan, 'kode_lokasi', v.kode_lokasi, 'status', v.status
              )
              order by v.jenis, v.urutan
            ),
            '[]'::jsonb
          )
          from v_tabung v
          join tabung t on t.id = v.id
          where t.sampel_id = s.id
        )
      )
      order by
        case when s.no_sampel ~ '^\d+$' then s.no_sampel::numeric end nulls last,
        s.no_sampel
    ),
    '[]'::jsonb
  )
  from sampel s
  join penyakit p on p.id = s.penyakit_id
  where s.tahun = p_tahun
    and (p_penyakit is null or p.kode = p_penyakit);
$$;

-- 6. PENGATURAN RAK
-- Admin menetapkan penyakit untuk satu rak. Kode null = rak dikosongkan.
create function atur_rak(p_shelf int, p_rak int, p_penyakit_kode text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_penyakit_id int;
begin
  if auth.uid() is null then
    raise exception 'TIDAK_LOGIN';
  end if;
  if peran_saya() is distinct from 'admin' then
    raise exception 'HANYA_ADMIN';
  end if;
  if p_shelf is null or p_rak is null
     or not exists (select 1 from box where freezer = 'C2' and shelf = p_shelf and rak = p_rak) then
    raise exception 'RAK_TIDAK_VALID';
  end if;

  -- Kunci yang sama dengan import dan pindah, supaya aturan tidak berubah di tengah penempatan.
  perform pg_advisory_xact_lock(hashtext('sigap-bio:penempatan'));

  if p_penyakit_kode is null then
    delete from rak_penyakit where freezer = 'C2' and shelf = p_shelf and rak = p_rak;
  else
    select id into v_penyakit_id from penyakit where kode = p_penyakit_kode;
    if v_penyakit_id is null then
      raise exception 'PENYAKIT_TIDAK_DIKENAL:%', p_penyakit_kode;
    end if;
    insert into rak_penyakit (shelf, rak, penyakit_id) values (p_shelf, p_rak, v_penyakit_id)
    on conflict (freezer, shelf, rak) do update set penyakit_id = excluded.penyakit_id;
  end if;

  return jsonb_build_object('perlu_pindah', (
    select count(*) from v_tabung where shelf = p_shelf and rak = p_rak and perlu_pindah
  ));
end;
$$;

-- Isi ke-20 rak untuk halaman Pengaturan rak.
create function isi_rak() returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_agg(
    jsonb_build_object(
      'shelf', k.shelf,
      'rak', k.rak,
      'penyakit_kode', p.kode,
      'data_lama', (
        select count(*) from well_lama w join box b on b.id = w.box_id
        where w.dikosongkan_at is null and (b.freezer, b.shelf, b.rak) = (k.freezer, k.shelf, k.rak)
      ),
      'per_penyakit', (
        select coalesce(jsonb_object_agg(x.penyakit_kode, x.n), '{}'::jsonb)
        from (
          select v.penyakit_kode, count(*) as n
          from v_tabung v
          where v.status in ('MENUNGGU', 'TERSIMPAN', 'DIPINJAM')
            and (v.freezer, v.shelf, v.rak) = (k.freezer, k.shelf, k.rak)
          group by v.penyakit_kode
        ) x
      )
    )
    order by k.shelf, k.rak
  )
  from (select distinct freezer, shelf, rak from box) k
  left join rak_penyakit r on (r.freezer, r.shelf, r.rak) = (k.freezer, k.shelf, k.rak)
  left join penyakit p on p.id = r.penyakit_id;
$$;

-- Well data lama yang belum dikosongkan: {"<box_id>": {"<well>": "A101"}}.
-- Satu nilai jsonb karena jumlahnya melebihi batas 1.000 baris API.
create function peta_well_lama() returns jsonb
language sql stable security invoker set search_path = public as $$
  select coalesce(jsonb_object_agg(box_id::text, wells), '{}'::jsonb)
  from (
    select box_id, jsonb_object_agg(well::text, kode_lama) as wells
    from well_lama
    where dikosongkan_at is null
    group by box_id
  ) x;
$$;

revoke execute on function rak_sesuai(int, int) from public, anon;
revoke execute on function atur_rak(int, int, text) from public, anon;
revoke execute on function isi_rak() from public, anon;
revoke execute on function peta_well_lama() from public, anon;
grant execute on function rak_sesuai(int, int) to authenticated;
grant execute on function atur_rak(int, int, text) to authenticated;
grant execute on function isi_rak() to authenticated;
grant execute on function peta_well_lama() to authenticated;
