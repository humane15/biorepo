-- =====================================================
-- Tahap 2 / Migrasi 1: nomor sampel unik per tahun
--
-- Alasan: nomor sampel dari instalasi dimulai ulang setiap tahun
-- (keputusan pengguna 2026-12-05). Nomor 1114 tahun 2026 dan 1114
-- tahun 2027 adalah sampel yang berbeda.
-- =====================================================

alter table sampel drop constraint if exists sampel_no_sampel_key;

alter table sampel
  add constraint sampel_no_sampel_tahun_key unique (no_sampel, tahun);
