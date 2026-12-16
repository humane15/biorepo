# SIGAP-BIO

Sistem biorepositori sampel **Freezer C2 (−80 °C) Labkesmas Banda Aceh**. Menggantikan pencatatan
manual di Excel: setiap tabung punya alamat well, setiap perubahan tercatat, dan laporan bisa
diekspor dengan format yang sama seperti file kiriman instalasi.

Panduan pemasangan untuk admin/IT ada di [`docs/DEPLOY.md`](docs/DEPLOY.md).

---

## Panduan petugas

### Masuk
Buka alamat SIGAP-BIO, isi email dan kata sandi yang diberikan admin. Tidak ada pendaftaran sendiri.
Lupa kata sandi? Hubungi admin.

### Apa yang bisa saya lakukan?

| Peran | Bisa |
|---|---|
| **Petugas** | Import sampel, input manual, mengoreksi inputnya sendiri di hari yang sama, cetak label, simpan, pinjam, kembalikan, distribusi, pindah |
| **Admin** | Semua yang bisa petugas, ditambah mengoreksi input manual siapa pun kapan saja, atur rak, musnahkan, kosongkan well data lama, kelola pengguna |
| **Viewer** | Hanya melihat dashboard, peta, audit trail, dan laporan |

Peran Anda tertulis di bawah nama Anda di pojok kiri bawah.

### 1. Import file dari instalasi
1. Menu **Import Sampel**, tarik file Excel kiriman instalasi ke kotak unggah.
2. Periksa sheet yang dicentang. Sheet gabungan (misalnya `TW II 2026 (2)`) sengaja tidak dicentang supaya tidak dobel.
3. Pilih **tahun** penerimaan (file hanya mencatat bulan), klik **Lihat pratinjau**.
4. Periksa pratinjau: jumlah sampel, posisi per penyakit, baris bermasalah, nomor dobel, dan nomor yang sudah pernah diimpor. Yang bermasalah tidak ikut disimpan.
5. Klik **Simpan**. Tabung berstatus **Menunggu** (sudah dapat posisi, belum ditaruh).
6. Klik **Cetak label**. Cetak di kertas stiker A4 dengan skala 100% dan tanpa margin. Kalau lembar stiker sudah terpakai sebagian, isi "Mulai dari label ke-". Label bisa dicetak ulang dari daftar **Import terakhir**.
7. Tempel label, taruh tabung di well yang tertera, lalu **konfirmasi simpan** (bagian Mutasi Tabung).

### 2. Input Manual (tanpa Excel)
Untuk sampel yang tidak punya file Excel, termasuk sampel lama yang letaknya sudah Anda ketahui.

1. Menu **Input Manual**. Pilih penyakit dan isi nomor sampel. Bulan terima, hasil, dan subtipe boleh kosong.
   Huruf kecil dan spasi dirapikan otomatis: `hpv 12a` disimpan sebagai `HPV12A`, supaya cocok dengan barcode.
2. Di bagian **Tabung**, pilih jenisnya: DNA/RNA, sampel asli (RAW), aliquot, atau slide. Satu nomor sampel boleh
   punya beberapa tabung, juga yang jenisnya sama. Klik **Tambah tabung** untuk menambah.
3. **Posisi** sudah diisi dengan well kosong di rak penyakit itu. Kalau tabungnya ada di tempat lain, ketik kode
   lokasinya sendiri, misalnya `C23111-05`. Keterangan di bawah kolom memberi tahu apakah well itu bisa dipakai.
4. **Dari well lama** diisi hanya bila tabung Anda pindahkan dari well berisi **data lama**. Well asalnya otomatis
   dikosongkan.
5. Tekan **Enter** atau klik **Simpan sampel**. Tabung langsung berstatus **Tersimpan**, dan form siap untuk nomor berikutnya.
6. Sampel yang baru disimpan otomatis tercentang di **Input Anda hari ini**. Klik **Cetak label** bila sudah selesai.

**Salah ketik atau salah posisi?** Klik **Koreksi** di daftar itu, atau **Koreksi data** di Peta Freezer.
Petugas bisa mengoreksi atau menghapus inputnya sendiri di hari yang sama; setelah itu hanya admin. Kalau nomor,
jenis, atau posisinya berubah, cetak ulang labelnya. Tabung yang sudah pernah dipindah atau dipinjam diubah lewat
**Mutasi Tabung**.

### 3. Peta Freezer C2
- Klik salah satu box di gambar freezer. Di HP, pilih **Shelf**, **Rak**, **Slot**, lalu **Box** dengan tombol di bawah gambar.
  Grid 9 × 9 menunjukkan isi box itu.
- Arti bentuk well (keterangannya juga ada di bawah grid):
  - lingkaran kosong bergaris tipis: **kosong**
  - bulatan biru penuh: **tersimpan**
  - lingkaran tipis dengan titik biru di tengah: **data lama**, tabung yang dicatat sebelum SIGAP-BIO
  - bulatan merah penuh: **menunggu**, sudah dapat posisi tapi belum dikonfirmasi
  - cincin biru tebal: **dipinjam**
  - titik merah di tengah well: sudah **beku-cair 3 kali atau lebih**, periksa kualitasnya
  - lingkar merah di luar well: **perlu dipindah**, tabungnya ada di rak yang salah
- Klik well untuk melihat detail dan tombol aksi. Setiap aksi meminta catatan dan konfirmasi.
- **Pindah**: klik Pindah, pilih well kosong tujuan (hanya di rak penyakitnya), konfirmasi, lalu pindahkan tabung fisiknya.

### 4. Mencari sampel
Kotak pencarian ada di atas setiap halaman (tekan `/` untuk langsung ke sana). Isi dengan:
- **nomor sampel**, misalnya `1116`;
- **kode lokasi**, misalnya `C21113-05` (Freezer C2, Shelf 1, Rak 1, Slot 1, Box 3, Well 05);
- atau **scan barcode label** (ID tabung, misalnya `2026-1116-RAW`, atau `2026-1116-ALIQUOT-2` untuk aliquot kedua).

Box langsung terbuka dan well-nya disorot.

### 5. Mutasi Tabung (banyak tabung sekaligus)
1. Scan label satu per satu (kotak scan selalu siap), **tempel** daftar kode, atau **Ambil dari batch import**.
2. Pilih aksi: Konfirmasi simpan, Pinjam, Kembalikan, Distribusi, atau Musnahkan (admin).
3. Tabung yang statusnya tidak cocok otomatis dilewati. Klik tombol aksi, isi catatan, konfirmasi.

Contoh paling sering: setelah menaruh semua tabung satu kiriman, **Ambil dari batch import**, lalu **Konfirmasi simpan**.

Catatan wajib diisi untuk Pinjam (siapa dan untuk apa), Distribusi (tujuan), Musnahkan (alasan), dan Pindah.
Setiap kali dipinjam, hitungan beku-cair tabung bertambah satu.

### 6. Audit Trail
Riwayat setiap import, input manual, koreksi, aksi tabung, dan pengaturan rak: kapan, oleh siapa, dan catatannya.
Bisa difilter menurut tanggal, aksi, pengguna, dan nomor sampel. Riwayat tidak bisa diubah. Bila input manual
dihapus, riwayat tabungnya diganti satu catatan **Hapus sampel** berisi alasan dan posisi tabungnya.

### 7. Dashboard dan Laporan
- **Dashboard**: isi freezer per penyakit, tabung diterima per bulan, kapasitas rak tiap penyakit, dan aktivitas terbaru.
- **Laporan**: pilih tahun, triwulan, dan penyakit, lalu **Ekspor Excel**. File berisi satu sheet per penyakit
  dengan kolom seperti file instalasi, ditambah kode lokasi dan status untuk tiap jenis tabung, serta jumlah aliquot.

### 8. Pengaturan Rak (admin)
Satu rak hanya untuk satu penyakit, dan satu penyakit boleh memakai beberapa rak. Susunan awal:

| Shelf | Penyakit |
|---|---|
| 5 (atas) | Malaria (Rak 1-2), Filaria (Rak 3), Kultur bakteri (Rak 4) |
| 4 | Pertusis (Rak 1-2), Difteri (Rak 3-4) |
| 3 | HPV |
| 2 | ILI SARI dan COVID |
| 1 (paling bawah) | TB |

TB hanya boleh di Shelf 1. Tabung TB berbahaya bila bocor, jadi tidak boleh ada shelf lain di bawahnya.

- Untuk mengganti penyakit suatu rak, misalnya saat HPV butuh rak tambahan, pilih penyakitnya di kotak rak itu.
- Tabung yang jadi salah tempat tidak pindah sendiri. Tabung itu masuk daftar **Perlu dipindah** beserta well tujuannya.
  Pindahkan tabungnya di freezer dulu, lalu klik **Catat pindah**.
- Peta Freezer juga menandai tabung yang salah rak. Petugas bisa memindahkannya dari sana.

### Tips barcode scanner
Scanner bekerja seperti keyboard: klik kotak pencarian atau kotak scan di Mutasi Tabung, lalu scan.
Scanner mengetik kode dan menekan Enter sendiri. Kalau tidak terjadi apa-apa, pastikan kursor ada di kotak itu.

### Kalau ada masalah
- **"Halaman gagal dimuat" / "Tidak dapat terhubung ke server"**: periksa internet, lalu muat ulang halaman.
- **"Well … baru saja terisi oleh import lain"**: petugas lain sedang mengimpor. Posisi sudah dihitung ulang; periksa lalu simpan lagi.
- **"Ada posisi di luar rak penyakit ini"**: admin baru mengubah pembagian rak, atau kode lokasinya salah ketik. Periksa posisinya.
- **"Status tabung sudah berubah"**: orang lain baru saja memproses tabung itu. Data sudah dimuat ulang.
- **"Akun Anda tidak punya izin"**: aksi itu bukan untuk peran Anda. Hubungi admin.
- Masalah lain: catat pesan dan kodenya (bila ada), lalu laporkan ke admin.

---

## Untuk pengembang

Next.js 16 (App Router) + Supabase (Postgres, Auth, RLS) + Tailwind CSS 4. Data pasien tidak disimpan.

```bash
cp .env.example .env.local   # isi URL dan publishable key Supabase
npm install
npm run dev                  # http://localhost:3000
npm test                     # unit test (Vitest)
npm run test:sql             # uji semua migrasi di Postgres sementara (butuh Docker)
npm run lint && npm run build
```

- Skema awal: `docs/schema_biorepo.sql`. Perubahan: `supabase/migrations/` (lihat `supabase/README.md`).
- Logika murni (parser Excel, penempatan well, aturan aksi, laporan) ada di `src/lib/` beserta test-nya.
- `docs/KODE BIOREPO.xlsx` berisi data identitas pasien dan **tidak boleh** masuk git (sudah di `.gitignore`).
