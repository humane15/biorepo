-- =====================================================
-- Tahap 4 / Migrasi 6: view Audit Trail
--
-- Menggabungkan semua mutasi tabung dan tindakan admin "kosongkan well lama"
-- menjadi satu riwayat yang hanya bisa dibaca. Tidak ada tabel baru;
-- tabel mutasi memang tidak bisa diubah/dihapus lewat API.
-- kode_lokasi = lokasi tabung SAAT INI (posisi lama untuk aksi PINDAH ada di catatan).
-- =====================================================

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
  null::text as kode_lama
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
  null,
  null,
  null,
  null,
  b.freezer || b.shelf || b.rak || b.slot || b.no_box || '-' || lpad(w.well::text, 2, '0'),
  w.kode_lama
from well_lama w
join box b on b.id = w.box_id
left join profil pr on pr.id = w.dikosongkan_oleh
where w.dikosongkan_at is not null;

revoke all on v_audit from public, anon;
grant select on v_audit to authenticated;

-- tabung_batch_import (migrasi 4) dilengkapi beku_cair untuk halaman Input & Mutasi.
-- Tanda tangan fungsi tidak berubah, jadi halaman label tetap berjalan.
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
