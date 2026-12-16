# Desain: Rak per penyakit, tabung aliquot, dan input manual

Tanggal: 2026-12-15
Status: disetujui pengguna 2026-12-16

## Latar belakang dan alasan

1. **Bioresiko.** Hasil penetapan bioresiko menempatkan TB di kategori tertinggi. Kalau tabung TB
   bocor atau tumpah, cairannya bisa mengenai shelf di bawahnya. Karena itu TB harus berada di
   shelf paling bawah, yaitu Shelf 1.
2. **Penyakit bertambah, kapasitas tidak cukup.** Ada 8 penyakit untuk 5 shelf, jadi beberapa
   penyakit harus berbagi satu shelf. HPV diperkirakan melebihi satu shelf (3.888 well) tahun depan.
   Aturan "satu penyakit = satu shelf" tidak bisa dipertahankan.
3. **Sekitar 3.000 sampel tanpa file Excel.** Ada sampel lama maupun baru yang belum tercatat atau
   belum ditata di titik koordinatnya. File Excel-nya sudah tidak ada. Petugas biorepo tahu letak
   tiap tabung dan tahu di mana tabung itu harus dipasang.
4. **Satu nomor sampel bisa punya beberapa tabung** dengan jenis berbeda (DNA/RNA, sampel asli,
   aliquot), dan bisa lebih dari satu aliquot. Sekarang aplikasi hanya mengenal DNA_RNA, RAW, dan
   SLIDE, dengan satu tabung per jenis.

## Tujuan

- Admin bisa menentukan **rak mana untuk penyakit apa** dari aplikasi, termasuk menambah rak untuk
  HPV kalau penuh. Tidak perlu SQL lagi.
- TB hanya boleh ditempatkan di Shelf 1. Aturan ini dijaga oleh database, bukan hanya tampilan.
- Petugas bisa **mencatat sampel satu per satu lewat form**, memilih sendiri well tiap tabung atau
  menerima saran well kosong dari aplikasi. Form ini harus cukup cepat untuk sekitar 3.000 sampel.
- Satu sampel bisa punya beberapa tabung, termasuk beberapa aliquot.
- Tabung yang sudah tercatat tetapi berada di rak yang sekarang bukan milik penyakitnya muncul di
  **daftar "perlu dipindah"** supaya bisa dirapikan bertahap.
- Salah input bisa diperbaiki: petugas mengedit atau menghapus input manual miliknya pada hari yang
  sama, admin kapan saja. Riwayatnya tetap ada.

## Bukan tujuan

- Menambah atau menghapus penyakit dari aplikasi. Delapan penyakit diisi lewat migrasi.
- Mengubah struktur freezer (5 shelf × 4 rak × 4 slot × 3 box × 81 well) atau format kode lokasi.
- Mengubah format file Excel instalasi. Import Excel tetap berjalan seperti sekarang.
- Memindahkan tabung secara otomatis. Pemindahan fisik tetap dikerjakan petugas, dan aplikasi
  hanya mencatatnya.

## Yang tidak boleh terjadi (anti-tujuan)

- Ada tabung TB yang tercatat di luar Shelf 1 karena input baru.
- Dua tabung tercatat di well yang sama, termasuk well "data lama".
- Label yang sudah tercetak dan tertempel (ID `2026-1116-RAW`) jadi tidak bisa dipindai.
- Riwayat audit hilang karena sampelnya dihapus.
- Petugas harus mengetik ulang hal yang sama (tahun, penyakit, bulan) untuk setiap sampel.

## Keputusan yang sudah diambil pengguna

Susunan shelf (Shelf 1 = paling bawah):

| Shelf | Penyakit |
|---|---|
| 5 (atas) | Malaria, Filaria, Kultur bakteri |
| 4 | Pertusis, Difteri |
| 3 | HPV |
| 2 | ILI SARI & COVID-19 (satu kelompok, seperti sekarang) |
| 1 (bawah) | TB |

- Pertusis, Difteri, Malaria, Filaria, dan Kultur bakteri adalah **penyakit terpisah**, masing-masing
  dengan rak dan angka laporan sendiri.
- Pembagian dilakukan **per rak** (cara A). Cara lain yang dipertimbangkan:
  - **Per shelf:** terlalu kasar. Penyakit yang berbagi shelf akan tercampur dalam box yang sama, dan
    HPV tidak bisa diberi tambahan tempat tanpa mengambil satu shelf utuh.
  - **Per box:** paling fleksibel, tetapi admin harus mengatur 240 box. Terlalu repot.
- Ada jenis tabung **ALIQUOT**, dan satu sampel boleh punya lebih dari satu tabung berjenis sama.
- Posisi tabung pada input manual **ditentukan petugas**, dengan saran dari aplikasi.
- Koreksi salah input: **petugas untuk input miliknya sendiri pada hari yang sama, admin kapan saja.**
  Cara lain yang ditolak: hanya admin (admin kebanjiran koreksi), atau tanpa edit (nomor yang salah
  tetap tersimpan).

## Desain

### 1. Data

**Penyakit.** Tambah Difteri (`DIF`), Filaria (`FIL`), dan Kultur bakteri (`KUL`). Tambah kolom
`wajib_shelf_bawah boolean`, bernilai true untuk TB. Kolom `penyakit.shelf` dihapus. Semua bagian
yang memakainya (import, peta, dashboard, laporan, `pindah_tabung`) beralih ke tabel rak.

**Tabel baru `rak_penyakit`:** `(freezer, shelf, rak) → penyakit_id`, unik per rak. Satu rak hanya
milik satu penyakit. Rak tanpa baris berarti kosong atau cadangan. Isi awal:

| Shelf | Rak 1 | Rak 2 | Rak 3 | Rak 4 |
|---|---|---|---|---|
| 5 | Malaria | Malaria | Filaria | Kultur bakteri |
| 4 | Pertusis | Pertusis | Difteri | Difteri |
| 3 | HPV | HPV | HPV | HPV |
| 2 | ILI | ILI | ILI | ILI |
| 1 | TB | TB | TB | TB |

Pembagian di Shelf 4 dan 5 adalah usulan awal Claude. Admin bisa mengubahnya kapan saja.

Database menolak rak dengan penyakit `wajib_shelf_bawah` di luar Shelf 1, lewat constraint atau
trigger.

**Jenis tabung.** Tambah `ALIQUOT` ke enum `jenis_tabung`. Tambah kolom `tabung.urutan int not null
default 1`. Constraint unik `(sampel_id, jenis)` diganti menjadi `(sampel_id, jenis, urutan)`.

**ID tabung dan barcode.** Tabung dengan urutan 1 tetap memakai `TAHUN-NOMOR-JENIS`
(`2026-1116-RAW`), jadi label lama tetap bisa dipindai. Urutan berikutnya diberi akhiran
`-2`, `-3`, dan seterusnya (`2026-1116-ALIQUOT-2`). `parseIdTabung`, pencarian, dan pemindaian di
menu Input & Mutasi ikut menerima format ini.

### 2. Aturan penempatan

Di mana pun aturan "box harus di shelf penyakitnya" berlaku, aturan itu diganti menjadi **"box harus
berada di rak milik penyakitnya"**. Ini berlaku untuk:
- `import_sampel` (kode error `BOX_TIDAK_SESUAI` tetap dipakai)
- `pindah_tabung` (`SHELF_TIDAK_SESUAI` diganti `RAK_TIDAK_SESUAI`)
- fungsi input manual yang baru
- penempatan otomatis di `penempatan.ts`, yang mencari well kosong di rak-rak milik penyakit,
  berurutan shelf → rak → slot → box → well. Tabung dari sampel yang sama tetap berdampingan.

Tabung yang sudah ada tidak ikut berubah posisinya. Tabung yang raknya kini milik penyakit lain
dianggap **perlu dipindah** (lihat bagian 5).

### 3. Halaman admin "Pengaturan rak"

Halaman ini hanya untuk admin dan ditambahkan ke menu.
- Tampilan grid 5 shelf × 4 rak, dengan Shelf 5 di atas sesuai posisi fisiknya. Tiap rak berisi
  pilihan penyakit atau "Kosong", plus jumlah tabung yang sedang mengisinya.
- Saat rak diganti ke penyakit lain padahal masih berisi tabung, admin diberi peringatan dengan
  jumlah tabung yang akan masuk daftar "perlu dipindah". Perubahan tetap boleh disimpan.
- Pilihan TB untuk rak di luar Shelf 1 tidak bisa dipilih. Database juga menolaknya.
- Setiap perubahan tercatat (siapa, kapan, dari penyakit apa ke penyakit apa).

### 4. Input manual

Halaman baru **"Input Manual"** untuk petugas dan admin (`bolehImport`), dengan menu tersendiri di
dekat Import Sampel.

Form untuk satu sampel:

```
Tahun [2026]   Penyakit [HPV ▾]   Bulan terima [Juni ▾]      ← tetap terisi untuk sampel berikutnya
No. sampel [______]   Jenis pemeriksaan [PCR HPV]   Hasil [___]   Subtipe [___]

Tabung                      Posisi
[DNA/RNA ▾]                 [C23111-05]  ✓ kosong
[Sampel asli ▾]             [C23111-06]  ⚠ data lama A101, akan diganti
[Aliquot ▾]                 [C23111-07]  ✓ kosong
[+ tabung]                  [Isi posisi otomatis]

[Simpan]  (Enter)
```

- Kolom wajib hanya tahun, nomor sampel, penyakit, dan minimal satu tabung dengan posisi. Bulan
  terima, jenis pemeriksaan, hasil, dan subtipe boleh kosong, karena untuk sampel lama sering tidak
  diketahui. Jenis pemeriksaan otomatis diisi dari penyakit (misalnya PCR HPV) dan bisa diubah.
- Posisi diketik dalam format kode lokasi (`C23111-05`), sesuai yang tertulis di box. Petugas juga
  bisa menekan "Isi posisi otomatis" untuk mendapatkan well kosong berurutan pertama di rak penyakit
  itu. Setiap posisi langsung diperiksa dan diberi salah satu tanda: kosong, data lama (akan
  diganti), sudah terisi tabung lain (ditolak), bukan rak penyakit ini (ditolak), atau kode tidak
  valid.
- Nomor sampel yang sudah ada untuk tahun itu ditandai sebelum disimpan.
- Setelah simpan: form dikosongkan, kecuali tahun, penyakit, dan bulan. Kursor kembali ke nomor
  sampel, dan posisi otomatis berikutnya langsung disarankan. Semuanya bisa dikerjakan dengan
  keyboard.
- Di bawah form ada **daftar input sesi ini**: nomor sampel, tabung, dan posisinya, ditambah tombol
  **cetak label** untuk semua tabung dalam daftar sekaligus.

Penyimpanan memakai fungsi database baru `input_sampel_manual(p_tahun, p_sampel jsonb)`, satu sampel
per panggilan, dengan aturan yang sama seperti `import_sampel` (kunci penempatan, cek duplikat, cek
rak, cek well terisi). Bedanya:
- Kalau well berisi **data lama**, baris `well_lama` ditandai dikosongkan dengan catatan "Diganti
  input manual <nomor sampel>", lalu tabung baru dicatat di well itu. Petugas boleh melakukannya
  lewat jalur ini dan kolom "Dari well lama" (bagian 5) saja. Mengosongkan data lama secara langsung tetap hanya untuk admin.
- Status tabung langsung **TERSIMPAN**, karena petugas mencatat tabung yang sudah atau sedang
  dipasangnya di freezer. Audit mencatat `IMPORT` dengan catatan "Input manual", lalu `SIMPAN`.

### 5. Daftar "perlu dipindah"

Daftar ini menampilkan tabung aktif (MENUNGGU, TERSIMPAN, DIPINJAM) yang raknya bukan milik
penyakitnya. Isinya: nomor sampel, penyakit, posisi sekarang, dan saran posisi baru (well kosong di
rak yang benar). Tiap baris punya tombol untuk mencatat pemindahan lewat `pindah_tabung`. Daftar
ini ditampilkan di halaman Pengaturan rak dan sebagai jumlah ringkas di dashboard.

Tabung berstatus DIPINJAM tampil tanpa tombol pindah sampai dikembalikan, sesuai aturan
`pindah_tabung` sekarang.

**Data lama.** Ada 1.101 well data lama: Shelf 1 berisi 632, Shelf 2 berisi 357, Shelf 3 berisi 93,
dan Shelf 4 berisi 19. Penyakitnya tidak tercatat, tetapi posisinya mengikuti susunan shelf lama
(ILI, HPV, Malaria, TB). Dengan susunan baru, semuanya berada di shelf yang salah. Nomor sampelnya
juga tidak ada, sehingga tidak bisa dipindah lewat `pindah_tabung`. Cara merapikannya:
- Form input manual punya kolom opsional **"Dari well lama"** untuk tiap tabung. Petugas mengisi
  posisi lama dan posisi baru. Saat disimpan, tabung dicatat di posisi baru, `tabung.kode_lama` diisi,
  dan well lama dikosongkan dalam satu transaksi. Admin tidak perlu mengosongkannya satu per satu.
- Halaman Pengaturan rak menampilkan sisa data lama per rak, supaya kemajuannya terlihat.
- Well data lama tetap dianggap terisi sampai dikosongkan, jadi penempatan otomatis melewatinya.

### 6. Koreksi input manual

- **Siapa:** petugas untuk sampel yang ia input sendiri pada hari yang sama (zona waktu
  Asia/Jakarta), admin untuk semua sampel input manual. Aturan diperiksa di database. Untuk itu
  `sampel` mendapat kolom `dibuat_oleh` dan `sumber` (`IMPORT` atau `MANUAL`).
- **Edit:** tahun, nomor sampel, penyakit, bulan, jenis pemeriksaan, hasil, subtipe, jenis tabung, dan
  posisi. Semua pemeriksaan input berlaku lagi. Kalau nomor, tahun, jenis, atau posisi berubah,
  aplikasi mengingatkan bahwa label harus dicetak ulang.
- **Hapus:** menghapus sampel beserta tabungnya dan membebaskan well-nya. Kalau input itu mengganti
  atau mengosongkan data lama, data lama tersebut dipulihkan. Hapus ditolak, juga untuk admin, kalau
  salah satu tabungnya pernah dipinjam, didistribusikan, atau dimusnahkan, karena itu berarti
  sampelnya sungguh ada dan riwayatnya harus dijaga.
- **Riwayat:** `mutasi` ikut terhapus bila tabungnya dihapus (`on delete cascade`), jadi tidak cukup
  sebagai catatan. Koreksi dicatat di tabel baru `koreksi_sampel` yang tidak bergantung pada sampelnya:
  aksi, data lama, data baru, pelaku, waktu, dan alasan. Alasan wajib untuk hapus. Pengguna tidak bisa
  mengubah atau menghapus isi tabel ini. `v_audit` ikut menampilkannya.
- **Letak tombol:** di daftar input sesi ini dan di detail tabung pada Peta Freezer.

### 7. Bagian lain yang ikut disesuaikan

- **Peta Freezer:** label shelf dan rak menampilkan penyakit per rak. Tabung yang perlu dipindah
  diberi tanda.
- **Dashboard:** kapasitas dihitung per penyakit berdasarkan rak miliknya, dan menampilkan jumlah
  tabung yang perlu dipindah. Grafik per penyakit mencakup 8 penyakit.
- **Laporan Excel:** ada kolom jumlah aliquot. Tabung berjenis sama dijumlahkan.
- **Import Excel:** pemetaan jenis pemeriksaan ditambah `PCR DIFTERI → DIF` dan
  `PCR FILARIA → FIL`. Nama kolom yang tepat belum diketahui dan perlu dicek dengan file contoh
  kalau ada. Kolom `ALIQUOT` dibaca kalau ada di file, tetapi tidak wajib.

## Diserahkan ke pembangun

- Urutan dan isi migrasi, termasuk cara mengganti enum dan constraint unik tanpa merusak data.
- Nama kode error baru dan pesannya untuk petugas.
- Cara halaman label menerima banyak tabung sekaligus (daftar ID atau rentang waktu sesi).
- Tata letak rinci halaman Pengaturan rak dan Input Manual, mengikuti palet dan komponen yang ada.

## Urutan pengerjaan

1. Data dan aturan: penyakit baru, `rak_penyakit`, aturan TB, ALIQUOT dan `urutan`, serta
   penyesuaian `import_sampel`, `pindah_tabung`, dan penempatan otomatis.
2. Halaman Pengaturan rak dan daftar "perlu dipindah".
3. Input Manual, cetak label per sesi, dan koreksi input.
4. Penyesuaian peta, dashboard, laporan, dan import Excel.

Setiap tahap: build dan lint bersih, tes untuk logika murni, commit, lalu lapor sebelum tahap berikutnya.
