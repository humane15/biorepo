begin;
select uji.siapkan_pengguna();

-- Isi awal
select uji.sama((select count(*)::int from penyakit), 8, 'jumlah penyakit');
select uji.sama(
  (select string_agg(shelf || '.' || rak || '=' || kode, ' ' order by shelf, rak)
   from rak_penyakit r join penyakit p on p.id = r.penyakit_id),
  '1.1=TB 1.2=TB 1.3=TB 1.4=TB 2.1=ILI 2.2=ILI 2.3=ILI 2.4=ILI 3.1=HPV 3.2=HPV 3.3=HPV 3.4=HPV '
  || '4.1=PER 4.2=PER 4.3=DIF 4.4=DIF 5.1=MAL 5.2=MAL 5.3=FIL 5.4=KUL', 'susunan rak awal');
select uji.sama((select count(*)::int from rak_penyakit_log), 0, 'isi awal tidak masuk log');

-- TB ditolak database, juga lewat SQL langsung
select uji.gagal($$ update rak_penyakit set penyakit_id = (select id from penyakit where kode = 'TB')
                    where shelf = 2 and rak = 1 $$, 'WAJIB_SHELF_BAWAH');

set local role authenticated;
select uji.masuk('petugas');
select uji.gagal($$ select atur_rak(5, 4, 'HPV') $$, 'HANYA_ADMIN');
select uji.gagal($$ insert into rak_penyakit (shelf, rak, penyakit_id) values (5, 4, 1) $$, 'permission denied');
select uji.gagal($$ delete from rak_penyakit_log $$, 'permission denied');

-- Import mengikuti rak
select uji.import('1', 'HPV', uji.box(3, 1), 1);
select uji.gagal($$ select uji.import('2', 'HPV', uji.box(2, 1), 1) $$, 'BOX_TIDAK_SESUAI');
select uji.gagal($$ select uji.import('2', 'HPV', uji.box(5, 4), 1) $$, 'BOX_TIDAK_SESUAI');
select uji.sama((select sumber from sampel where no_sampel = '1'), 'IMPORT', 'sumber import');
select uji.sama((select dibuat_oleh from sampel where no_sampel = '1'), uji.id('petugas'), 'pembuat sampel');

-- Jalur langsung lewat API ikut dijaga
select uji.gagal($$ insert into tabung (sampel_id, jenis, box_id, well)
  select id, 'SLIDE', uji.box(2, 1), 5 from sampel where no_sampel = '1' $$, 'RAK_TIDAK_SESUAI:1');
select uji.gagal($$ insert into sampel (no_sampel, penyakit_id, tahun, sumber) values ('x', 1, 2026, 'MANUAL') $$,
  'row-level security');
select uji.gagal($$ insert into sampel (no_sampel, penyakit_id, tahun, dibuat_oleh)
  values ('x', 1, 2026, uji.id('petugas2')) $$, 'row-level security');

-- Admin mengatur rak
select uji.masuk('admin');
select uji.gagal($$ select atur_rak(2, 1, 'TB') $$, 'WAJIB_SHELF_BAWAH');
select uji.gagal($$ select atur_rak(6, 1, 'HPV') $$, 'RAK_TIDAK_VALID');
select uji.gagal($$ select atur_rak(5, 4, 'XXX') $$, 'PENYAKIT_TIDAK_DIKENAL:XXX');
select uji.sama(atur_rak(5, 4, 'HPV'), '{"perlu_pindah": 0}'::jsonb, 'rak kosong diberikan ke HPV');
select uji.import('2', 'HPV', uji.box(5, 4), 1);

select uji.sama((select perlu_pindah from v_tabung where no_sampel = '1'), false, 'belum perlu pindah');
select uji.sama(atur_rak(3, 1, 'ILI'), '{"perlu_pindah": 1}'::jsonb, 'rak berisi diganti');
select uji.sama((select perlu_pindah from v_tabung where no_sampel = '1'), true, 'perlu pindah');
select uji.sama((select count(*)::int from rak_penyakit_log), 2, 'log perubahan rak');
select atur_rak(3, 1, 'ILI'); -- tanpa perubahan
select uji.sama((select count(*)::int from rak_penyakit_log), 2, 'tanpa perubahan tidak dicatat');
select uji.sama((select user_id from rak_penyakit_log limit 1), uji.id('admin'), 'pelaku perubahan rak');
select uji.sama(
  (select x->'per_penyakit' from jsonb_array_elements(isi_rak()) x where x->>'shelf' = '3' and x->>'rak' = '1'),
  '{"HPV": 1}'::jsonb, 'isi rak per penyakit');
select uji.sama(jsonb_array_length(isi_rak()), 20, 'isi_rak 20 rak');
select uji.sama(atur_rak(5, 3, null), '{"perlu_pindah": 0}'::jsonb, 'rak dikosongkan');
select uji.sama(
  (select x->'penyakit_kode' from jsonb_array_elements(isi_rak()) x where x->>'shelf' = '5' and x->>'rak' = '3'),
  'null'::jsonb, 'rak tanpa penyakit');

-- Petugas (bukan admin) memindah tabung: membuktikan pindah_tabung masih security definer
select uji.masuk('petugas');
select uji.gagal($$ select pindah_tabung((select id from v_tabung where no_sampel = '1'), uji.box(2, 1), 1, 'uji') $$,
  'RAK_TIDAK_SESUAI:1');
select pindah_tabung((select id from v_tabung where no_sampel = '1'), uji.box(3, 2), 1, 'uji');
select uji.sama((select kode_lokasi from v_tabung where no_sampel = '1'), 'C23243-01', 'posisi setelah pindah');
select uji.sama((select perlu_pindah from v_tabung where no_sampel = '1'), false, 'selesai dirapikan');

-- Beberapa aliquot
insert into tabung (sampel_id, jenis, urutan, box_id, well)
select id, 'ALIQUOT', u, uji.box(3, 2), 10 + u from sampel, generate_series(1, 2) u where no_sampel = '1';
select uji.gagal($$ insert into tabung (sampel_id, jenis, urutan) select id, 'ALIQUOT', 1 from sampel where no_sampel = '1' $$,
  'duplicate key');
select uji.sama((select max(urutan) from v_tabung where no_sampel = '1' and jenis = 'ALIQUOT'), 2, 'urutan di view');

-- Data lama dan angka dashboard
select uji.sama((select count(*)::int from jsonb_each(peta_well_lama()) b, jsonb_each(b.value)), 1101, 'well lama lengkap');
select uji.sama(peta_well_lama()->(uji.box(1, 1, 1, 1)::text)->>'1', 'A101', 'kode lama per well');
select uji.sama(
  (select (x->>'kapasitas')::int from jsonb_array_elements(statistik_dashboard(2026)->'per_penyakit') x where x->>'kode' = 'HPV'),
  4 * 972, 'kapasitas HPV (3 rak Shelf 3 + 1 rak Shelf 5)');
select uji.sama((statistik_dashboard(2026)->>'perlu_pindah')::int, 0, 'jumlah perlu pindah');
select uji.sama(jsonb_array_length(laporan_sampel(2026, null)), 2, 'laporan');
select uji.sama(jsonb_array_length(daftar_batch_import(10)) > 0, true, 'daftar batch import');
reset role;
select uji.gagal($$ set local role anon; select * from rak_penyakit $$, 'permission denied');
rollback;
