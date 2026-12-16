# Desain ulang tampilan: tiga warna

Disetujui pengguna pada 2026-12-16 lewat contoh desain yang bisa diklik.

## Tujuan
Tampilan lebih menarik dan benar-benar hanya memakai tiga warna. Cara kerja aplikasi dan database tidak berubah.

## Warna
| Nama | Nilai | Dipakai untuk |
|---|---|---|
| Sky Blue | `#2C99D6` | latar semua halaman, well tersimpan |
| Cloud White | `#F8FAFC` | lembar isi, badan freezer, judul besar, menu aktif |
| Scarlet Red | `#EB2F33` | tombol utama, pilihan aktif, menunggu konfirmasi, error |

Nada dari warna yang sama: `#17628F` (dalam freezer, tombol kedua), `#06283B` (teks kecil), `#CF2024` (merah saat disentuh kursor), `#C41F23` (teks error).
Tidak ada warna lain. Pengecualian: logo Kemenkes dan label cetak (hitam putih supaya bisa di-scan).

Kontras: putih di atas Sky Blue 3,0:1 dan putih di atas Scarlet 4,0:1, jadi keduanya hanya untuk teks besar
(minimal 24px, atau tebal minimal 18,7px).

## Tata letak
- Menu, pencarian, dan judul halaman langsung di atas Sky Blue. Isi halaman di satu lembar Cloud White.
- Gambar freezer (5 shelf, 4 rak, 240 box, Shelf 1 paling bawah) menjadi pusat Dashboard dan Peta. Tinggi warna putih
  di tiap kotak menunjukkan seberapa penuh box itu. Klik kotak membuka box-nya.
- Di layar kecil pilihan Shelf, Rak, Slot, dan Box tetap ada, karena kotaknya terlalu kecil untuk jari.
- Dashboard: sisa tempat dan hal yang perlu ditangani di atas, lalu isi rak per penyakit, aktivitas, dan grafik bulanan.
  Rincian status per penyakit ada di "Lihat sebagai tabel".
- Login: gambar freezer tanpa data asli, dengan awan di bagian bawah.
- Huruf: Archivo (judul dilebarkan), IBM Plex Mono untuk kode lokasi.

## Status well (dibedakan lewat bentuk)
Kosong: lingkaran garis. Tersimpan: biru penuh. Data lama: titik kecil biru. Menunggu: merah penuh.
Dipinjam: cincin biru. Beku-cair 3× atau lebih: titik merah di tengah. Perlu dipindah: cincin merah di luar.
Well terpilih: bingkai kotak gelap, supaya tidak tertukar dengan cincin "perlu dipindah".

## Pilihan yang dipertimbangkan
- Cornflower/Navy/Fuchsia dengan lembar putih: ditolak, karena putih menjadi warna keempat.
- Cornflower/Navy/Fuchsia tanpa putih: diganti pengguna dengan palet ini.
- Sky Blue/Cloud White/Scarlet Red: dipilih.
