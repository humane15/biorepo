-- =====================================================
-- Migrasi 9: jenis tabung ALIQUOT
--
-- Sengaja file terpisah: nilai enum baru tidak bisa dipakai di transaksi
-- yang sama dengan pembuatannya. Jalankan file ini dulu, baru migrasi 10.
-- =====================================================

alter type jenis_tabung add value if not exists 'ALIQUOT' after 'RAW';
