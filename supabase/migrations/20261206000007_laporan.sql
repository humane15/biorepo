-- =====================================================
-- Tahap 5 / Migrasi 7: data untuk Dashboard dan Laporan
-- Hasil berupa satu nilai jsonb supaya tidak terpotong batas baris API.
-- =====================================================

-- Angka dashboard. p_tahun dipakai untuk grafik penerimaan per bulan.
create or replace function statistik_dashboard(p_tahun int)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'per_penyakit', (
      select coalesce(jsonb_agg(x order by x.shelf, x.kode), '[]'::jsonb)
      from (
        select
          p.kode,
          p.nama,
          p.shelf,
          count(t.id) filter (where t.status = 'MENUNGGU') as menunggu,
          count(t.id) filter (where t.status = 'TERSIMPAN') as tersimpan,
          count(t.id) filter (where t.status = 'DIPINJAM') as dipinjam,
          (
            select count(*)
            from well_lama w
            join box b on b.id = w.box_id
            where w.dikosongkan_at is null and b.shelf = p.shelf
          ) as data_lama
        from penyakit p
        left join sampel s on s.penyakit_id = p.id
        left join tabung t on t.sampel_id = s.id
        group by p.id
      ) x
    ),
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

-- Sampel untuk laporan Excel, lengkap dengan tabung (lokasi dan status).
-- p_penyakit = kode penyakit (ILI, HPV, ...) atau null untuk semua.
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
              jsonb_build_object('jenis', v.jenis, 'kode_lokasi', v.kode_lokasi, 'status', v.status)
              order by v.jenis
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

revoke execute on function statistik_dashboard(int) from public, anon;
revoke execute on function laporan_sampel(int, text) from public, anon;
grant execute on function statistik_dashboard(int) to authenticated;
grant execute on function laporan_sampel(int, text) to authenticated;
