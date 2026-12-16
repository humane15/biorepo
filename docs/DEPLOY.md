# Panduan deploy SIGAP-BIO (Supabase + Vercel)

Untuk admin/IT. Dua layanan, keduanya punya paket gratis:
**Supabase** menyimpan data dan akun, **Vercel** menjalankan aplikasi web.
Aplikasi hanya memakai *publishable key*; *secret key* Supabase tidak pernah dipakai atau disimpan.

## 1. Siapkan Supabase

1. Buat proyek di [supabase.com](https://supabase.com). Pilih region terdekat (Singapore).
2. **SQL Editor**, jalankan berurutan, satu file per query, masing-masing satu kali:
   1. `docs/schema_biorepo.sql`
   2. semua file di `supabase/migrations/` sesuai urutan nama (0001 sampai 0011).

   Rincian dan query pemeriksaannya ada di `supabase/README.md`.
3. **Authentication, Sign In / Providers**: matikan **Allow new users to sign up**, lalu Save.
   Tanpa ini, siapa pun yang tahu alamat proyek bisa membuat akun sendiri.
4. **Authentication, Users, Add user**: buat akun Anda sendiri, centang **Auto Confirm User**.
5. Jadikan akun itu **admin pertama** lewat SQL Editor (ganti emailnya):

   ```sql
   insert into profil (id, nama, peran)
   select id, 'Nama Admin', 'admin' from auth.users where email = 'admin@contoh.go.id'
   on conflict (id) do update set peran = 'admin';
   ```

   Setelah ini, pengguna lain cukup diatur lewat menu **Pengguna** di aplikasi.
6. **Project Settings, API Keys**: catat **Project URL** dan **Publishable key** (`sb_publishable_…`).

## Cara singkat: deploy dari laptop, tanpa GitHub

Riwayat git memuat file Excel instalasi (nomor sampel dan hasil pemeriksaan), jadi cara ini lebih aman daripada GitHub.
`.vercelignore` memastikan folder `docs/`, file `.env`, dan cadangan database tidak ikut terunggah.
Setelah langkah 1 selesai, jalankan di folder proyek:

```bash
npx vercel login
npx vercel link                                                          # buat proyek baru bernama sigap-bio
npx vercel env add NEXT_PUBLIC_SUPABASE_URL production                   # tempel Project URL
npx vercel env add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY production       # tempel Publishable key
npx vercel --prod
```

Lanjutkan ke langkah 4. Untuk memperbarui aplikasi nanti, cukup jalankan `npx vercel --prod` lagi.
Langkah 2 dan 3 hanya untuk yang memakai GitHub.

## 2. Simpan kode di GitHub (pilihan lain)

Repositori **harus Private**, karena riwayat git memuat file Excel instalasi.


```bash
git remote add origin https://github.com/<organisasi>/sigap-bio.git
git push -u origin main
```

Pastikan `.env.local` dan `docs/KODE BIOREPO.xlsx` **tidak** ikut. Keduanya sudah ada di `.gitignore`.
Periksa dengan `git ls-files | grep -E "env.local|KODE BIOREPO"`; hasilnya harus kosong.

## 3. Deploy di Vercel

1. Masuk ke [vercel.com](https://vercel.com) (paket **Hobby**), klik **Add New, Project**, lalu pilih repositori `sigap-bio`.
2. Framework otomatis terdeteksi **Next.js**. Biarkan perintah build bawaan.
3. **Environment Variables**, isi untuk Production dan Preview:

   | Nama | Nilai |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL dari langkah 1.6 |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key dari langkah 1.6 |

4. Klik **Deploy**. Setelah selesai, Vercel memberi alamat seperti `https://sigap-bio.vercel.app`.

## 4. Sambungkan alamat ke Supabase

**Supabase, Authentication, URL Configuration**:
- **Site URL**: alamat Vercel, misalnya `https://sigap-bio.vercel.app`.
- **Redirect URLs**: tambahkan alamat yang sama.

(Login memakai email dan kata sandi, jadi ini terutama untuk email dari Supabase seperti reset kata sandi.)

## 5. Pemeriksaan setelah deploy

1. Buka alamat Vercel. Halaman login tampil tanpa pesan "Konfigurasi Supabase belum diisi".
2. Login sebagai admin. Menu **Pengguna** muncul.
3. **Peta Freezer C2**: well di Shelf 1 box 1-1-1 bertitik biru di tengah (data lama).
4. **Import Sampel**: unggah file kiriman instalasi, cek pratinjau. Kalau hanya uji coba, jangan simpan,
   atau hapus batch uji dengan SQL di `supabase/README.md`.
5. Buat akun viewer, login sebagai viewer: menu Import Sampel, Input Manual, dan Mutasi Tabung tidak ada.

## 6. Memperbarui aplikasi

- **Kode**: `git push` ke `main`; Vercel men-deploy otomatis. Setiap pull request mendapat alamat preview.
- **Database**: kalau ada file baru di `supabase/migrations/`, jalankan di SQL Editor **sebelum** kode barunya dipakai.
  Untuk migrasi 9 sampai 11, ikuti bagian di bawah.
- **Variabel env** diubah: Vercel, Settings, Environment Variables, lalu **Redeploy** (nilai `NEXT_PUBLIC_*` dibaca saat build).

### Memasang migrasi 9, 10, dan 11 (rak per penyakit dan input manual)

Migrasi 10 menghapus kolom `penyakit.shelf`. **Aplikasi versi lama berhenti bekerja begitu migrasi itu dijalankan**,
jadi kerjakan semua langkah sekaligus, di luar jam kerja, saat tidak ada yang memakai aplikasi.

1. **Cadangkan database.** Di Supabase, klik **Connect** dan salin *connection string* jenis **Session pooler**.
   Di komputer yang punya Docker, jalankan (ganti isi `URL`; perintah ini hanya membaca database):

   ```bash
   read -rs URL   # tempel connection string lengkap dengan kata sandinya, lalu Enter
   docker run --rm -e URL="$URL" postgres:17-alpine sh -c 'pg_dump "$URL" -n public' > cadangan-sigap-bio.sql
   ```

   Pastikan file itu ada isinya. Simpan di tempat aman dan jangan masukkan ke git.
2. Di **SQL Editor**, jalankan file migrasi 9, 10, lalu 11. **Satu file per query**, berurutan. Kalau ada yang gagal,
   berhenti di situ dan jangan lanjut ke file berikutnya.
3. Jalankan query pemeriksaan di `supabase/README.md` bagian "Rak per penyakit dan input manual".
4. Pasang aplikasi versi baru (`git push` ke `main`), tunggu Vercel selesai.
5. Login sebagai admin, buka **Pengaturan Rak**, dan cocokkan pembagiannya dengan freezer. Tabung yang tidak lagi
   berada di rak penyakitnya muncul di daftar **Perlu dipindah**.

## Batas paket gratis (perlu diketahui)

- Proyek Supabase gratis **dijeda bila beberapa hari tidak dipakai** (cek ketentuan terbaru di halaman harga Supabase).
  Kalau aplikasi tidak bisa login setelah libur panjang, buka dashboard Supabase dan klik **Restore project**.
- Supabase gratis tidak menyimpan backup harian yang bisa diunduh. Sebaiknya ekspor **Laporan** tiap triwulan sebagai arsip,
  atau pertimbangkan paket berbayar untuk backup otomatis.
