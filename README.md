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
| **Petugas** | Import sampel, cetak label, simpan, pinjam, kembalikan, distribusi, pindah |
| **Admin** | Semua yang bisa petugas, ditambah musnahkan, kosongkan well data lama, kelola pengguna |
| **Viewer** | Hanya melihat dashboard, peta, audit trail, dan laporan |

Peran Anda tertulis di bawah nama Anda di pojok kiri bawah.

### 1. Import file dari instalasi
1. Menu **Import Sampel**, tarik file Excel kiriman instalasi ke kotak unggah.
2. Periksa sheet yang dicentang. Sheet gabungan (misalnya `TW II 2026 (2)`) sengaja tidak dicentang supaya tidak dobel.
3. Pilih **tahun** penerimaan (file hanya mencatat bulan), klik **Lihat pratinjau**.
4. Periksa pratinjau: jumlah sampel, posisi per penyakit, baris bermasalah, nomor dobel, dan nomor yang sudah pernah diimpor. Yang bermasalah tidak ikut disimpan.
5. Klik **Simpan**. Tabung berstatus **Menunggu** (sudah dapat posisi, belum ditaruh).
6. Klik **Cetak label**. Cetak di kertas stiker A4 dengan skala 100% dan tanpa margin. Kalau lembar stiker sudah terpakai sebagian, isi "Mulai dari label ke-". Label bisa dicetak ulang dari daftar **Import terakhir**.
7. Tempel label, taruh tabung di well yang tertera, lalu **konfirmasi simpan** (langkah 3).

### 2. Peta Freezer C2
- Pilih **Shelf**, lalu **Rak**, **Slot**, **Box**. Grid 9 × 9 menunjukkan isi box.
- Arti warna well:
  - abu (lingkaran kosong): **kosong**
  - kuning: **menunggu**, sudah dapat posisi tapi belum dikonfirmasi
  - merah: **tersimpan**
  - merah gelap: **data lama**, tabung yang dicatat sebelum SIGAP-BIO
  - biru: **dipinjam**
  - titik gelap di tengah well: sudah **beku-cair 3 kali atau lebih**, periksa kualitasnya
- Klik well untuk melihat detail dan tombol aksi. Setiap aksi meminta catatan dan konfirmasi.
- **Pindah**: klik Pindah, pilih well kosong tujuan (hanya di shelf penyakitnya), konfirmasi, lalu pindahkan tabung fisiknya.

### 3. Mencari sampel
Kotak pencarian ada di atas setiap halaman (tekan `/` untuk langsung ke sana). Isi dengan:
- **nomor sampel**, misalnya `1116`;
- **kode lokasi**, misalnya `C21113-05` (Freezer C2, Shelf 1, Rak 1, Slot 1, Box 3, Well 05);
- atau **scan barcode label** (ID tabung, misalnya `2026-1116-RAW`).

Box langsung terbuka dan well-nya disorot.

### 4. Input & Mutasi (banyak tabung sekaligus)
1. Scan label satu per satu (kotak scan selalu siap), **tempel** daftar kode, atau **Ambil dari batch import**.
2. Pilih aksi: Konfirmasi simpan, Pinjam, Kembalikan, Distribusi, atau Musnahkan (admin).
3. Tabung yang statusnya tidak cocok otomatis dilewati. Klik tombol aksi, isi catatan, konfirmasi.

Contoh paling sering: setelah menaruh semua tabung satu kiriman, **Ambil dari batch import**, lalu **Konfirmasi simpan**.

Catatan wajib diisi untuk Pinjam (siapa dan untuk apa), Distribusi (tujuan), Musnahkan (alasan), dan Pindah.
Setiap kali dipinjam, hitungan beku-cair tabung bertambah satu.

### 5. Audit Trail
Riwayat setiap import, aksi tabung, dan pengosongan well lama: kapan, oleh siapa, dan catatannya.
Bisa difilter menurut tanggal, aksi, pengguna, dan nomor sampel. Riwayat tidak bisa diubah atau dihapus.

### 6. Dashboard dan Laporan
- **Dashboard**: isi freezer per penyakit, tabung diterima per bulan, kapasitas tiap shelf, dan aktivitas terbaru.
- **Laporan**: pilih tahun, triwulan, dan penyakit, lalu **Ekspor Excel**. File berisi satu sheet per penyakit
  dengan kolom seperti file instalasi, ditambah kode lokasi dan status untuk tiap jenis tabung.

### Tips barcode scanner
Scanner bekerja seperti keyboard: klik kotak pencarian atau kotak scan di Input & Mutasi, lalu scan.
Scanner mengetik kode dan menekan Enter sendiri. Kalau tidak terjadi apa-apa, pastikan kursor ada di kotak itu.

### Kalau ada masalah
- **"Halaman gagal dimuat" / "Tidak dapat terhubung ke server"**: periksa internet, lalu muat ulang halaman.
- **"Well … baru saja terisi oleh import lain"**: petugas lain sedang mengimpor. Posisi sudah dihitung ulang; periksa lalu simpan lagi.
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
npm run lint && npm run build
```

- Skema awal: `docs/schema_biorepo.sql`. Perubahan: `supabase/migrations/` (lihat `supabase/README.md`).
- Logika murni (parser Excel, penempatan well, aturan aksi, laporan) ada di `src/lib/` beserta test-nya.
- `docs/KODE BIOREPO.xlsx` berisi data identitas pasien dan **tidak boleh** masuk git (sudah di `.gitignore`).
