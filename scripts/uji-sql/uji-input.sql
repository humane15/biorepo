begin;
select uji.siapkan_pengguna();

-- Alat bantu khusus file ini
create function uji.t(p_jenis text, p_box int, p_well int, p_id uuid default null, p_dari jsonb default null)
returns jsonb language sql as $$
  select jsonb_build_object('id', p_id, 'jenis', p_jenis, 'box_id', p_box, 'well', p_well, 'dari', p_dari)
$$;
create function uji.s(p_no text, p_penyakit text, variadic p_tabung jsonb[]) returns jsonb language sql as $$
  select jsonb_build_object('no_sampel', p_no, 'penyakit_kode', p_penyakit, 'hasil', 'Negatif', 'tabung', to_jsonb(p_tabung))
$$;
create function uji.sampel(p_no text) returns uuid language plpgsql stable as $$
begin return (select id from sampel where no_sampel = p_no and tahun = 2026); end $$;
create function uji.tabung(p_no text, p_jenis text, p_urutan int default 1) returns uuid language plpgsql stable as $$
begin return (select id from v_tabung where no_sampel = p_no and jenis = p_jenis::jenis_tabung and urutan = p_urutan); end $$;
create function uji.ringkas(p_no text) returns text language plpgsql stable as $$
begin return (select string_agg(jenis::text || urutan || '=' || kode_lokasi, ' ' order by jenis, urutan) from v_tabung where no_sampel = p_no); end $$;
create function uji.lama_aktif(p_box int, p_well int) returns boolean language plpgsql stable as $$
begin return exists (select 1 from well_lama where box_id = p_box and well = p_well and dikosongkan_at is null); end $$;
-- Memundurkan waktu input (butuh hak pemilik tabel).
create function uji.mundur(p_no text, p_selang interval) returns void language sql security definer set search_path = public as
  $$ update sampel set created_at = now() - p_selang where no_sampel = p_no $$;

set local role authenticated;
select uji.masuk('petugas');

-- ===== INPUT =====
select input_sampel_manual(2026, uji.s(' 1116 ', 'HPV',
  uji.t('DNA_RNA', uji.box(3, 1), 1), uji.t('ALIQUOT', uji.box(3, 1), 2), uji.t('ALIQUOT', uji.box(3, 1), 3)));
select uji.sama(uji.ringkas('1116'), 'DNA_RNA1=C23143-01 ALIQUOT1=C23143-02 ALIQUOT2=C23143-03', 'input: tabung dan urutan');
select uji.sama((select string_agg(distinct status::text, ',') from v_tabung where no_sampel = '1116'), 'TERSIMPAN', 'input: status');
select uji.sama((select string_agg(aksi::text, ',' order by id) from mutasi where tabung_id = uji.tabung('1116', 'DNA_RNA')),
  'IMPORT,SIMPAN', 'input: mutasi');
select uji.sama((select sumber || '/' || (dibuat_oleh = uji.id('petugas')) from sampel where no_sampel = '1116'), 'MANUAL/true', 'input: sumber');

select uji.gagal($$ select input_sampel_manual(2026, uji.s('1116', 'HPV', uji.t('RAW', uji.box(3, 1), 4))) $$, 'DUPLIKAT:1116');
select uji.gagal($$ select input_sampel_manual(2026, uji.s('  ', 'HPV', uji.t('RAW', uji.box(3, 1), 4))) $$, 'NOMOR_KOSONG');
select uji.gagal($$ select input_sampel_manual(1999, uji.s('1', 'HPV', uji.t('RAW', uji.box(3, 1), 4))) $$, 'TAHUN_TIDAK_VALID');
select uji.gagal($$ select input_sampel_manual(2026, '{"no_sampel":"1","penyakit_kode":"HPV","tabung":[]}') $$, 'TANPA_TABUNG:1');
select uji.gagal($$ select input_sampel_manual(2026, uji.s('1', 'HPV', uji.t('RAW', uji.box(3, 1), 82))) $$, 'WELL_TIDAK_VALID');
select uji.gagal($$ select input_sampel_manual(2026, uji.s('1', 'HPV', uji.t('RAW', uji.box(3, 1), null))) $$, 'WELL_TIDAK_VALID');
select uji.gagal($$ select input_sampel_manual(2026, uji.s('1', 'XXX', uji.t('RAW', uji.box(3, 1), 4))) $$, 'PENYAKIT_TIDAK_DIKENAL:XXX');
select uji.gagal($$ select input_sampel_manual(2026, uji.s('1', 'TB', uji.t('RAW', uji.box(2, 1), 4))) $$, 'RAK_TIDAK_SESUAI:1');
select uji.gagal($$ select input_sampel_manual(2026, uji.s('1', 'HPV', uji.t('RAW', uji.box(3, 1), 4), uji.t('ALIQUOT', uji.box(3, 1), 4))) $$,
  'WELL_TERISI:C23143-04');
select uji.sama(uji.sampel('1'), null::uuid, 'input gagal tidak menyisakan data');

select uji.masuk('petugas2');
select uji.gagal($$ select input_sampel_manual(2026, uji.s('1117', 'HPV', uji.t('RAW', uji.box(3, 1), 1))) $$, 'WELL_TERISI:C23143-01');
select uji.masuk('viewer');
select uji.gagal($$ select input_sampel_manual(2026, uji.s('1117', 'HPV', uji.t('RAW', uji.box(3, 1), 9))) $$, 'TIDAK_BOLEH');
select uji.gagal($$ select ubah_sampel_manual(uji.sampel('1116'), 2026, '{}') $$, 'TIDAK_BOLEH');
select uji.gagal($$ select hapus_sampel_manual(uji.sampel('1116'), 'x') $$, 'TIDAK_BOLEH');

-- Data lama di well yang sama: diganti
select uji.masuk('petugas');
select input_sampel_manual(2026, uji.s('1200', 'HPV', uji.t('RAW', uji.box(3, 1, 1, 1), 5)));
select uji.sama(uji.lama_aktif(uji.box(3, 1, 1, 1), 5), false, 'data lama diganti');
select uji.sama((select catatan_kosongkan from well_lama where box_id = uji.box(3, 1, 1, 1) and well = 5),
  'Diganti input manual 1200', 'catatan data lama');
select uji.sama((select kode_lama is not null from tabung where id = uji.tabung('1200', 'RAW')), true, 'kode lama tersalin');

-- Dipindah dari well lama di Shelf 1 ke rak ILI
select input_sampel_manual(2026, uji.s('1300', 'ILI',
  uji.t('RAW', uji.box(2, 4), 1, null, jsonb_build_object('box_id', uji.box(1, 1, 1, 1), 'well', 1))));
select uji.sama(uji.lama_aktif(uji.box(1, 1, 1, 1), 1), false, 'well asal dikosongkan');
select uji.sama((select kode_lama from tabung where id = uji.tabung('1300', 'RAW')), 'A101', 'kode lama dari well asal');
select uji.gagal($$ select input_sampel_manual(2026, uji.s('1301', 'ILI',
  uji.t('RAW', uji.box(2, 4), 2, null, jsonb_build_object('box_id', uji.box(1, 1, 1, 1), 'well', 1)))) $$,
  'WELL_LAMA_TIDAK_ADA:C21111-01');

-- ===== UBAH =====
-- Tukar posisi dua tabung, isi lain tetap
select uji.sama(ubah_sampel_manual(uji.sampel('1116'), 2026, uji.s('1116', 'HPV',
    uji.t('DNA_RNA', uji.box(3, 1), 2, uji.tabung('1116', 'DNA_RNA')),
    uji.t('ALIQUOT', uji.box(3, 1), 1, uji.tabung('1116', 'ALIQUOT', 1)),
    uji.t('ALIQUOT', uji.box(3, 1), 3, uji.tabung('1116', 'ALIQUOT', 2)))),
  '{"cetak_ulang": true}'::jsonb, 'tukar posisi');
select uji.sama(uji.ringkas('1116'), 'DNA_RNA1=C23143-02 ALIQUOT1=C23143-01 ALIQUOT2=C23143-03', 'hasil tukar posisi');

-- Aliquot pertama dihapus: nomor yang tersisa tetap, nomor baru tidak memakai ulang
select ubah_sampel_manual(uji.sampel('1116'), 2026, uji.s('1116', 'HPV',
    uji.t('DNA_RNA', uji.box(3, 1), 2, uji.tabung('1116', 'DNA_RNA')),
    uji.t('ALIQUOT', uji.box(3, 1), 3, uji.tabung('1116', 'ALIQUOT', 2))));
select uji.sama(uji.ringkas('1116'), 'DNA_RNA1=C23143-02 ALIQUOT2=C23143-03', 'aliquot pertama dihapus');
select ubah_sampel_manual(uji.sampel('1116'), 2026, uji.s('1116', 'HPV',
    uji.t('DNA_RNA', uji.box(3, 1), 2, uji.tabung('1116', 'DNA_RNA')),
    uji.t('ALIQUOT', uji.box(3, 1), 3, uji.tabung('1116', 'ALIQUOT', 2)),
    uji.t('ALIQUOT', uji.box(3, 1), 4)));
select uji.sama(uji.ringkas('1116'), 'DNA_RNA1=C23143-02 ALIQUOT2=C23143-03 ALIQUOT3=C23143-04', 'aliquot baru');

-- Hanya hasil yang berubah: label tetap berlaku
select uji.sama(ubah_sampel_manual(uji.sampel('1200'), 2026,
    uji.s('1200', 'HPV', uji.t('RAW', uji.box(3, 1, 1, 1), 5, uji.tabung('1200', 'RAW'))) || '{"hasil": "Positif"}'),
  '{"cetak_ulang": false}'::jsonb, 'ubah hasil saja');
select uji.sama(uji.lama_aktif(uji.box(3, 1, 1, 1), 5), false, 'tabung tak berubah: data lama tidak dipulihkan');
select uji.sama((select data_lama->>'hasil' || '>' || (data_baru->>'hasil') from koreksi_sampel where no_sampel = '1200'),
  'Negatif>Positif', 'riwayat koreksi');
select uji.sama((select catatan from v_audit where aksi = 'UBAH_SAMPEL' and no_sampel = '1200'),
  'hasil: Negatif → Positif', 'catatan audit koreksi');

-- Posisi salah di atas data lama diperbaiki: data lama pulih
select ubah_sampel_manual(uji.sampel('1200'), 2026,
  uji.s('1200', 'HPV', uji.t('RAW', uji.box(3, 1), 20, uji.tabung('1200', 'RAW'))));
select uji.sama(uji.lama_aktif(uji.box(3, 1, 1, 1), 5), true, 'data lama pulih setelah posisi dikoreksi');

-- Nomor dan penyakit
select uji.gagal($$ select ubah_sampel_manual(uji.sampel('1200'), 2026,
  uji.s('1116', 'HPV', uji.t('RAW', uji.box(3, 1), 20, uji.tabung('1200', 'RAW')))) $$, 'DUPLIKAT:1116');
select uji.gagal($$ select ubah_sampel_manual(uji.sampel('1200'), 2026,
  uji.s('1200', 'ILI', uji.t('RAW', uji.box(3, 1), 20, uji.tabung('1200', 'RAW')))) $$, 'RAK_TIDAK_SESUAI:1200');
select uji.gagal($$ select ubah_sampel_manual(uji.sampel('1200'), 2026,
  uji.s('1200', 'HPV', uji.t('RAW', uji.box(3, 1), 20, uji.tabung('1116', 'DNA_RNA')))) $$, 'TIDAK_DITEMUKAN');

-- Hak koreksi
select uji.masuk('petugas2');
select uji.gagal($$ select hapus_sampel_manual(uji.sampel('1200'), 'salah') $$, 'BUKAN_MILIK_ANDA');
select uji.masuk('petugas');
select uji.mundur('1200', interval '1 day');
select uji.gagal($$ select ubah_sampel_manual(uji.sampel('1200'), 2026,
  uji.s('1200', 'HPV', uji.t('RAW', uji.box(3, 1), 20, uji.tabung('1200', 'RAW')))) $$, 'LEWAT_HARI');
select uji.masuk('admin');
select ubah_sampel_manual(uji.sampel('1200'), 2026,
  uji.s('1201', 'HPV', uji.t('RAW', uji.box(3, 1), 20, uji.tabung('1200', 'RAW'))));
select uji.sama(uji.ringkas('1201'), 'RAW1=C23143-20', 'admin mengoreksi input lama');
select uji.import('1400', 'HPV', uji.box(3, 1), 30);
select uji.gagal($$ select hapus_sampel_manual(uji.sampel('1400'), 'salah') $$, 'BUKAN_INPUT_MANUAL');

-- Tabung yang sudah dipakai
select uji.masuk('petugas');
select aksi_tabung(array[uji.tabung('1116', 'DNA_RNA')], 'PINJAM', 'uji');
select uji.gagal($$ select ubah_sampel_manual(uji.sampel('1116'), 2026, uji.s('1116', 'HPV',
    uji.t('DNA_RNA', uji.box(3, 1), 9, uji.tabung('1116', 'DNA_RNA')),
    uji.t('ALIQUOT', uji.box(3, 1), 3, uji.tabung('1116', 'ALIQUOT', 2)),
    uji.t('ALIQUOT', uji.box(3, 1), 4, uji.tabung('1116', 'ALIQUOT', 3)))) $$, 'TABUNG_SUDAH_DIPAKAI:1116');
select ubah_sampel_manual(uji.sampel('1116'), 2026, uji.s('1116', 'HPV',
    uji.t('DNA_RNA', uji.box(3, 1), 2, uji.tabung('1116', 'DNA_RNA')),
    uji.t('ALIQUOT', uji.box(3, 1), 3, uji.tabung('1116', 'ALIQUOT', 2)),
    uji.t('ALIQUOT', uji.box(3, 1), 4, uji.tabung('1116', 'ALIQUOT', 3))) || '{"hasil": "Positif"}');
select uji.sama((select hasil from sampel where no_sampel = '1116'), 'Positif', 'hasil tetap bisa diubah');
select uji.sama((select status::text from v_tabung where id = uji.tabung('1116', 'DNA_RNA')), 'DIPINJAM', 'status tidak berubah');

-- ===== HAPUS =====
select uji.gagal($$ select hapus_sampel_manual(uji.sampel('1300'), '  ') $$, 'ALASAN_WAJIB');
select uji.gagal($$ select hapus_sampel_manual(uji.sampel('1116'), 'salah') $$, 'TABUNG_SUDAH_DIPAKAI:1116');
select uji.masuk('admin');
select uji.gagal($$ select hapus_sampel_manual(uji.sampel('1116'), 'salah') $$, 'TABUNG_SUDAH_DIPAKAI:1116');
select uji.masuk('petugas');
select uji.sama(hapus_sampel_manual(uji.sampel('1300'), 'salah ketik'), '{"no_sampel": "1300"}'::jsonb, 'hapus');
select uji.sama(uji.sampel('1300'), null::uuid, 'sampel terhapus');
select uji.sama(uji.lama_aktif(uji.box(1, 1, 1, 1), 1), true, 'well asal pulih');
select uji.sama((select data_lama->>'tabung' from koreksi_sampel where aksi = 'HAPUS'), 'RAW C22443-01 (dari C21111-01)', 'potret sebelum hapus');
select uji.sama((select no_sampel || ' ' || catatan || ' ' || nama_pengguna from v_audit where aksi = 'HAPUS_SAMPEL'),
  '1300 salah ketik. RAW C22443-01 (dari C21111-01) Petugas', 'audit hapus');
select uji.gagal($$ select hapus_sampel_manual(uji.id('tidak ada'), 'x') $$, 'TIDAK_DITEMUKAN');

-- Well data lama sudah dipakai tabung lain: jangan dipulihkan di atasnya
select input_sampel_manual(2026, uji.s('1500', 'HPV', uji.t('RAW', uji.box(3, 1), 40, null,
  jsonb_build_object('box_id', uji.box(3, 1, 1, 1), 'well', 7))));
select input_sampel_manual(2026, uji.s('1501', 'HPV', uji.t('RAW', uji.box(3, 1, 1, 1), 7)));
select hapus_sampel_manual(uji.sampel('1500'), 'salah');
select uji.sama(uji.lama_aktif(uji.box(3, 1, 1, 1), 7), false, 'tidak menimpa tabung lain');
select uji.sama(uji.ringkas('1501'), 'RAW1=C23111-07', 'tabung lain utuh');

-- ===== AUDIT DAN HAK =====
select uji.gagal($$ update koreksi_sampel set alasan = 'x' $$, 'permission denied');
select uji.gagal($$ delete from koreksi_sampel $$, 'permission denied');
select uji.gagal($$ insert into koreksi_sampel (aksi, no_sampel, tahun) values ('HAPUS', 'x', 2026) $$, 'permission denied');
select uji.gagal($$ select pasang_tabung_manual(uji.sampel('1501'), null, uji.t('RAW', uji.box(3, 1), 50), 2) $$, 'permission denied');
select uji.sama((select count(*)::int from jsonb_array_elements(daftar_batch_import(50)) b where (b->>'jumlah_sampel')::int > 1), 0,
  'input manual tidak masuk daftar import');
select uji.masuk('admin');
select atur_rak(5, 4, 'HPV');
select uji.sama((select kode_lokasi || ' ' || catatan from v_audit where aksi = 'ATUR_RAK'),
  'Shelf 5 Rak 4 Kultur bakteri → HPV', 'audit rak');
rollback;
