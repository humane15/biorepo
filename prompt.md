# Prompt untuk Claude Code: Aplikasi Biorepositori Labkesmas (SIGAP-BIO)

Sebelum menempel prompt ini, siapkan folder `docs/` di proyek berisi:
1. `docs/schema_biorepo.sql` (skema database)
2. `docs/mockup.jpg` (mockup lama, hanya acuan fitur, bukan acuan tampilan)
3. `docs/palet/` berisi 3 gambar palet warna (Raven Graphite, Glacier Blue, Sour Apple) dan contoh tampilan bento
4. `docs/contoh/BIOREPOSITORI_APR-JUN_2026.xlsx` (contoh file kiriman instalasi)
5. `docs/contoh/KODE_BIOREPO.xlsx` (file biorepo manual yang lama)

Lalu salin semua teks di bawah garis ke Claude Code.

---

Kamu akan membangun aplikasi web **SIGAP-BIO**, sistem biorepositori sampel untuk Freezer C2 (-80°C) di Labkesmas Banda Aceh. Saat ini pencatatan sampel dilakukan manual di Excel. Aplikasi ini menggantikan proses itu.

Gunakan Bahasa Indonesia untuk semua teks di antarmuka.

## Cara kerja yang saya minta

1. Baca dulu semua file di folder `docs/`, termasuk gambar di `docs/palet/`, `docs/mockup.jpg`, dan kedua file Excel contoh. Mockup hanya dipakai untuk memahami fitur. **Jangan meniru tampilan mockup**; ikuti bagian Desain di bawah.
2. Masuk ke plan mode dan buat rencana per tahap. Tunggu persetujuan saya sebelum menulis kode.
3. Kerjakan **satu tahap sampai selesai**, jalankan `npm run build` dan `npm run lint` sampai bersih, lalu berhenti dan laporkan hasilnya sebelum lanjut ke tahap berikutnya.
4. Buat commit git di akhir setiap tahap dengan pesan yang jelas.
5. Kalau ada hal yang ambigu, tanyakan, jangan menebak.

## Stack

1. Next.js (App Router, TypeScript, `src/`), Tailwind CSS
2. Supabase (Postgres + Auth) dengan `@supabase/ssr`
3. `xlsx` (SheetJS) untuk membaca dan menulis Excel
4. Deploy ke Vercel (paket gratis)
5. Variabel lingkungan sudah ada di `.env.local`: `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (format baru `sb_publishable_...`, bukan anon key lama). Aplikasi ini tidak memakai secret key sama sekali
6. Skema database sudah dijalankan di Supabase sesuai `docs/schema_biorepo.sql`. Jangan ubah skema tanpa bertanya. Kalau perlu perubahan, buat file migrasi baru di `supabase/migrations/` dan jelaskan alasannya.

## Konsep domain (penting)

1. **Sampel** adalah satu nomor sampel dari instalasi.
2. **Tabung** adalah benda fisik yang menempati satu well. Satu sampel bisa punya beberapa tabung: `DNA_RNA`, `RAW`, `SLIDE`. Yang ditempatkan di freezer adalah tabung, bukan sampel.
3. **Struktur lokasi**: Freezer C2 > Shelf (1 sampai 5) > Rak (1 sampai 4) > Slot (1 sampai 4) > Box (1 sampai 3) > Well (1 sampai 81, grid 9x9).
4. **Kode lokasi** dibentuk dari `freezer + shelf + rak + slot + box + "-" + well 2 digit`. Contoh: `C21113-05` berarti Freezer C2, Shelf 1, Rak 1, Slot 1, Box 3, Well 05. View `v_tabung` sudah menghasilkan kolom `kode_lokasi`.
5. **Penyakit menentukan shelf** lewat tabel `penyakit`: ILI SARI & COVID-19 di Shelf 1, HPV di Shelf 2, Malaria di Shelf 3, TB di Shelf 4, Pertusis di Shelf 5.
6. **Status tabung**: `MENUNGGU` (sudah dapat posisi, belum ditaruh), `TERSIMPAN`, `DIPINJAM`, `DIDISTRIBUSI`, `DIMUSNAHKAN`.
7. Perubahan status **selalu** dilakukan dengan menambah baris ke tabel `mutasi`. Trigger database yang mengubah status dan menambah `beku_cair` saat `PINJAM`. Jangan update status tabung langsung dari kode aplikasi.
8. Tabung dengan `beku_cair >= 3` harus diberi peringatan visual.
9. **Jangan menyimpan data identitas pasien** (nama, NIK, alamat, tanggal lahir, kontak). File `KODE_BIOREPO.xlsx` berisi data itu; gunakan hanya sebagai referensi struktur kode lokasi, jangan diimpor.

## Format file Excel kiriman instalasi

Lihat `docs/contoh/BIOREPOSITORI_APR-JUN_2026.xlsx`.

1. Satu sheet per penyakit: `ILI SARI`, `PERTUSIS`, `MALARIA`, `HPV`, `TB`. Ada juga sheet gabungan seperti `TW II 2026 (2)` yang **harus dilewati** supaya tidak dobel. Biarkan pengguna memilih sheet mana yang diimpor; sheet gabungan tidak dicentang secara default.
2. Baris header ditemukan dengan mencari sel `NOMOR SAMPEL` (jangan hardcode nomor baris).
3. Kolom berurutan: `NO`, `PENERIMAAN SAMPEL` (bulan: April, Mei, Juni), `NOMOR SAMPEL`, `JENIS PEMERIKSAAN`, `DNA/RNA`, `SLIDE`, `RAW SAMPEL`, `HASIL`, `HASIL` (kolom kedua ini adalah subtipe, misalnya "Positif Victoria"). Kolom sesudahnya berisi angka penghitung dan diabaikan.
4. Kolom `DNA/RNA`, `SLIDE`, `RAW SAMPEL` diisi `v` kalau ada. Nilai kosong atau berisi spasi saja dianggap tidak ada. Setiap `v` menjadi satu tabung.
5. Nomor sampel terbaca sebagai angka desimal (contoh `1114.0`). Simpan sebagai teks tanpa `.0`.
6. Pemetaan jenis pemeriksaan ke penyakit: `PCR IS` ke ILI, `PCR HPV` ke HPV, `PCR Malaria` ke MAL, `PCR TB` ke TB, `PCR Pertusis` ke PER. Nilai lain ditandai sebagai error di pratinjau.
7. Tahun tidak ada di file. Minta pengguna memilihnya di form import (default tahun berjalan).
8. Nomor sampel yang sudah ada di database ditampilkan sebagai duplikat dan tidak diimpor ulang.

## Desain (wajib diikuti)

Saya ingin tampilan yang **modern, estetik, dan terasa premium**, bukan dashboard admin standar. Lihat contoh di `docs/palet/`: gaya bento grid gelap seperti contoh "GRILVA".

### Palet warna aturan 60/30/10

| Nama | HEX | Porsi | Dipakai untuk |
|---|---|---|---|
| Raven Graphite | `#1F2024` | 60% (utama) | Latar halaman, kartu, sidebar |
| Glacier Blue | `#C2D4E0` | 30% (kedua) | Teks utama, angka besar, ikon, garis, data sekunder |
| Sour Apple | `#C6FF1A` | 10% (aksen) | Hanya untuk hal terpenting: tombol utama, status aktif, sorotan, angka kunci |

Aturan penting:
1. Sour Apple dipakai **hemat**. Satu layar sebaiknya hanya punya satu atau dua titik fokus berwarna Sour Apple. Teks di atas Sour Apple berwarna Raven Graphite.
2. Buat turunan warna lewat transparansi atau sedikit lebih terang, misalnya kartu `#26272C`, garis `rgba(194,212,224,0.08)`, teks redup Glacier Blue 50%.
3. Tambahkan satu warna peringatan yang lembut, misalnya `#FF6B5B`, hanya untuk beku-cair 3 kali atau lebih, error, dan aksi Musnahkan.
4. Simpan semua warna sebagai token di konfigurasi Tailwind dan CSS variable (`graphite`, `glacier`, `apple`, `danger`). Jangan menulis kode HEX langsung di komponen.

### Gaya visual
1. **Tema gelap** sebagai bawaan.
2. **Bento grid**: kartu dengan ukuran berbeda-beda, sudut membulat besar (`rounded-3xl`), border tipis, jarak antar kartu lega. Boleh efek kaca halus (backdrop blur) dan glow Sour Apple yang sangat samar di belakang elemen penting.
3. **Tipografi**: font Geist atau Inter. Judul besar, tebal, dan rapat (tracking ketat), misalnya "4.028 tabung" dengan sebagian kata berwarna Glacier Blue redup seperti contoh "Two patties. Zero regrets.". Label kecil di atas kartu ditulis HURUF BESAR, ukuran kecil, letter spacing lebar, warna redup.
4. **Angka besar** sebagai pusat perhatian di kartu statistik, dengan satuan kecil di sebelahnya.
5. **Visual data yang menarik**: gauge setengah lingkaran untuk kapasitas freezer, sparkline atau bar tipis untuk tren bulanan, cincin konsentris untuk sorotan. Garis tipis dan aksen Sour Apple.
6. **Animasi halus**: hover kartu sedikit terangkat, transisi 150 sampai 250 ms, angka statistik menghitung naik saat halaman dibuka. Hormati `prefers-reduced-motion`.
7. Ikon dari `lucide-react` dengan garis tipis.
8. Navigasi: sidebar ramping (ikon dengan label, bisa diciutkan) atau top bar mengambang. Pilih yang paling bersih. Logo teks "SIGAP-BIO" dengan huruf berjarak lebar seperti contoh "GRILVA".

### Warna well di Peta Freezer
1. Kosong: lingkaran garis tipis Glacier Blue 15%, tanpa isi.
2. Menunggu ditaruh: garis putus-putus Glacier Blue.
3. Tersimpan: isi Glacier Blue.
4. Dipinjam: isi Sour Apple dengan glow tipis.
5. Beku-cair 3 kali atau lebih: titik kecil `danger` di pojok well.
6. Well terpilih: cincin Sour Apple di luar lingkaran.
7. Tampilkan legenda warna di bawah grid.

### Contoh susunan Dashboard (bento)
1. Kartu besar kiri atas: judul besar "Freezer C2" dengan suhu atau total tabung.
2. Kartu gauge kapasitas terisi.
3. Kartu kecil: Tersimpan, Dipinjam, Beku-cair 3x atau lebih, Masuk bulan ini.
4. Kartu lebar: tabung per penyakit (bar horizontal tipis per shelf).
5. Kartu aktivitas terbaru dari audit trail.

Setelah Tahap 1 selesai, tunjukkan satu halaman contoh (misalnya Dashboard dengan data dummy) supaya saya bisa menyetujui gaya visualnya sebelum tahap berikutnya.

## Tahapan

### Tahap 1: Fondasi dan login
1. Klien Supabase untuk server dan browser, middleware untuk proteksi rute.
2. Halaman login email dan password (akun dibuat admin lewat dashboard Supabase, tanpa halaman daftar).
3. Setelah login pertama, kalau baris `profil` belum ada, buat dengan peran `petugas`.
4. Layout dengan navigasi sesuai bagian Desain: Dashboard, Peta Freezer C2, Import Sampel, Input & Mutasi, Audit Trail, Laporan. Nama pengguna di bawah sidebar.
5. Buat file tipe TypeScript untuk semua tabel.

### Tahap 2: Import Excel
1. Halaman Import: unggah file, pilih sheet, pilih tahun.
2. Parsing dilakukan di browser, lalu tampilkan pratinjau: jumlah sampel, jumlah tabung per jenis, daftar error dan duplikat.
3. **Penempatan otomatis**: untuk tiap tabung, cari well kosong pertama di shelf penyakitnya, urut rak, slot, box, lalu well. Well dianggap terisi kalau ada tabung berstatus `MENUNGGU`, `TERSIMPAN`, atau `DIPINJAM`. Tabung dari sampel yang sama diletakkan berdampingan.
4. Simpan lewat satu fungsi Postgres (RPC) supaya atomik dan aman dari dua petugas yang mengimpor bersamaan. Status awal `MENUNGGU`, dan tambahkan baris mutasi `IMPORT`.
5. Setelah tersimpan, tampilkan daftar hasil penempatan dan tombol **Cetak Label** (halaman siap cetak berisi kode lokasi, nomor sampel, jenis tabung, dan barcode Code128).

### Tahap 3: Peta Freezer
1. Kartu ringkasan di atas: Total Tersimpan, Kapasitas Terisi (%), Dipinjam, dan jumlah tabung dengan beku-cair 3 kali atau lebih.
2. Panel kiri: daftar shelf dengan nama penyakitnya, lalu pilihan Rak, Slot, Box.
3. Panel tengah: grid 9x9 dengan warna well sesuai bagian Desain.
4. Klik well menampilkan panel detail: nomor sampel, kode lokasi, jenis, hasil, status, jumlah beku-cair, serta tombol aksi sesuai status (Konfirmasi Simpan, Pinjam, Kembalikan, Distribusi, Musnahkan, Pindah). Setiap aksi meminta catatan dan konfirmasi.
5. Kotak pencarian di header untuk nomor sampel atau kode lokasi, langsung membuka box dan menyorot well-nya. Dukung input dari barcode scanner (scanner bertindak seperti keyboard lalu Enter).

### Tahap 4: Mutasi dan Audit Trail
1. Halaman Input & Mutasi untuk aksi massal: scan atau ketik beberapa kode, lalu pilih aksi (misalnya konfirmasi simpan untuk satu batch import).
2. Aksi Pindah memilih well tujuan yang kosong.
3. Halaman Audit Trail: tabel mutasi dengan filter tanggal, aksi, pengguna, dan nomor sampel. Hanya bisa dibaca.

### Tahap 5: Dashboard dan Laporan
1. Dashboard: jumlah tabung per penyakit, per bulan, kapasitas tiap shelf, aktivitas terbaru.
2. Laporan: filter tahun, triwulan, dan penyakit, lalu **Ekspor Excel** dengan format yang sama seperti file kiriman instalasi (satu sheet per penyakit, kolom yang sama), ditambah kolom Kode Lokasi dan Status.

### Tahap 6: Peran dan deploy
1. Peran: `admin` (semua, termasuk musnahkan dan kelola pengguna), `petugas` (import dan mutasi kecuali musnahkan), `viewer` (hanya lihat). Terapkan di UI dan di kebijakan RLS Supabase lewat migrasi baru.
2. Panduan deploy ke Vercel dan README singkat dalam Bahasa Indonesia untuk petugas.

## Standar kode

1. Komponen kecil dan mudah dibaca, logika parsing Excel dan penempatan well dipisah ke `src/lib/` sebagai fungsi murni.
2. Buat unit test (Vitest) untuk parser Excel memakai file contoh di `docs/contoh/` dan untuk logika penempatan well.
3. Tampilan responsif, nyaman dipakai di laptop dan tablet, dan wajib mengikuti bagian Desain.
4. Tangani error dengan pesan yang jelas untuk pengguna, jangan biarkan halaman blank.

Mulai dengan membaca `docs/`, lalu tampilkan rencana Tahap 1.