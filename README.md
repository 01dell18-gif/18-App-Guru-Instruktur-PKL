# SIM-Nilai PKL SMK (Panduan 2026)

Sistem Informasi Manajemen **Perencanaan Pembelajaran, Pemantauan Tugas, & Penilaian Praktik Kerja Lapangan (PKL) SMK** yang disusun selaras dengan **Panduan Mata Pelajaran PKL SMK Revisi 27 Agustus 2026** serta 8 dokumen konsentrasi keahlian (`DKV`, `AK`, `BANK`, `BD`, `FAR`, `MP`, `TKJ`, `TSM`).

---

## Fitur Utama

### 4 Peran Terintegrasi & Terisolasi Ketat
1. **Admin Sekolah / Administrator (`/dashboard/admin/*`)** *(peran murni Administrator, terpisah dari daftar Guru Pembimbing)*
   - **Grup Database Master (`/dashboard/admin/database/*`)**: Kelola **Data Murid** (plotting Guru Pembimbing berbasis pencarian ketik cepat, filter & impor/ekspor `.xlsx`), **Data Guru** (direktori guru untuk pembuatan akun login cepat), dan **Data Dudi** (plotting **multi-guru** berbasis pencarian `+ Tambah` menjadi chip, filter, & integrasi langsung).
   - Kelola akun Guru Pembimbing (`Akun Guru & Rekap`), pantau progres & rekap nilai lintas jurusan, hapus/kelola Log Audit (auto-prune default 50 log terbaru).
   - **Pengaturan Sekolah**: Identitas sekolah, Kepala Sekolah, Logo Web, Kop Surat Resmi A4, kebijakan Portal Murid, **Domain / URL Portal Publik** dinamis, serta tombol **Hapus Data Sekolah** aman (konfirmasi Password Admin + `HAPUS DATA`, tetap mempertahankan akun Admin dan pengaturan default sekolah).
   - **Akun Portal Murid & DUDI**: Direktori lengkap NIS + PIN Murid dan Magic Link + PIN DUDI dengan multi-filter, cetak PDF Tabel/Kartu Potong, dan Word `.doc`.
   - **Kunci API AI (Gemini)**: Tersimpan terenkripsi AES-256-GCM, terlindungi password sekunder, dan auto-deteksi model kompatibel.
2. **Guru Pembimbing PKL (`/dashboard/*`)**
   - **Data Murid & Nilai**: Kelola peserta didik, **Ambil dari Database** murid yang diplot Admin, atur/samakan **PIN Portal 6-digit awal** (individu, impor Excel, maupun massal), rotasi multi-DUDI (**Training Rotation System / TRS**), impor/ekspor Excel (`.xlsx`), konsolidasi skor berbobot (`70% DUDI : 30% Guru`), generator deskripsi Lokal & AI, finalisasi kunci rapor (`423 Locked`), dan verifikasi tugas murid.
   - **Mitra DUDI & PIN**: **Ambil dari Database** mitra DUDI yang diplot Admin, kelola DUDI, **TTD Digital Instruktur**, salin/kirim WhatsApp Magic Link + PIN 6-digit dinamis sesuai domain web.
   - **Akun Portal Murid & DUDI** (`/dashboard/portals`): Direktori terisolasi khusus murid & DUDI bimbingan guru bersangkutan, atur/samakan PIN murid, lengkap dengan cetak kartu PDF & Word `.doc`.
   - **Tujuan & Rubrik PKL**: 25 paket template resmi 4-TP (`12 indikator DUDI + 8 indikator Guru`), cetak lembar kontrak TP & instrumen PDF/Word.
   - **Modul Ajar PKL**: Generator Modul Ajar 6 Bulan (24 Minggu) Lokal maupun AI Gemini dengan pratinjau langsung, TTD digital, serta ekspor PDF A4 & Word `.doc`.
3. **Instruktur Dunia Kerja (`/dudi/[accessToken]`)**
   - Akses langsung lewat **Magic Link + PIN 6-Digit** tanpa perlu registrasi akun, ramah HP, observasi biner `Ya (1)` / `Tidak (0)` per indikator & catatan akhir terisolasi per penempatan TRS.
4. **Murid Peserta PKL (`/murid`)**
   - Masuk memakai **NIS + PIN 6-Digit**, lihat DUDI & target 4 TP, baca Modul Ajar (tanpa kunci jawaban `expectedAnswer`), kerjakan **Tugas & Lembar Kerja Panduan 2026** sesuai urutan resmi (`1. Asesmen Mandiri B/S → 2. Job Sheet → 3. Jurnal Refleksi → 4. Alur Bisnis & Wirausaha`) dilengkapi **Toggle Switch** (`Upload File/Foto` ⇄ `Tautan URL`) dan penjelasan bukti pada tiap tugas, isi **Jurnal Harian**, atur **Profil, ganti PIN pribadi & TTD Elektronik**, lalu ekspor **PDF A4 & Word (`.doc`)** (foto bukti tampil di lembar Lampiran baru; rekap jurnal otomatis disembunyikan bila kosong).

### Desain Minimalis Flat + Morph & Mode Mobile Responsif (Semua Peran)
- **Tampilan Flat Design Minimalis Biru–Hijau–Putih** dengan transisi & micro-animasi **Morph** (kartu, tombol, pill tab, accordion sidebar, & bottom sheet drawer), mendukung aksesibilitas `prefers-reduced-motion`.
- **Navigasi Bawah Mobile (*Bottom Navigation Bar*) khusus tiap peran** (`lg:hidden`, ramah jempol dengan indikator aktif morph & *safe-area*):
  - **Admin**: `Beranda · Guru · Database · Portal · Menu` (+ sub-tab Database mobile).
  - **Guru Pembimbing**: `Beranda · Murid · DUDI · Rubrik · Menu`.
  - **Instruktur DUDI**: Filter cepat `Murid · Belum · BK · Panduan · Kunci` serta *Mobile Action Dock* (`TP 1..n · Catatan · Simpan`) di halaman observasi `0/1`.
  - **Murid PKL**: `Ringkas · Nilai · Tugas · Jurnal · Lainnya` (Modul, Profil & TTD, Cetak PDF, Unduh `.doc`, Keluar).

### Kualitas Ekspor Dokumen Resmi
- **PDF A4 (`@media print`)**: Kop Surat terintegrasi, TTD Digital Guru + Instruktur + Murid (+ Kepala Sekolah opsional), kartu potong kredensial Portal Murid & Magic Link DUDI lengkap dengan **QR Code offline otomatis** (juga pada Tabel Rekap & Word `.doc`), serta Lampiran foto pada halaman tersendiri.
- **Microsoft Word (`.doc`)**: Font resmi **Arial Narrow 12pt**, layout `WordSection1`, tabel proporsional, Kop Surat & TTD Digital tersemat **Base64 offline**, serta lampiran foto/jurnal konsisten 1:1 dengan PDF.

---

## Cara Menjalankan Cepat

### Opsi 1 — Windows Lintas Perangkat (`Jalankan-Web.cmd`)
Cocok untuk dijalankan di laptop/PC sekolah atau disalin ke perangkat Windows lain (membutuhkan **Node.js 20 LTS / 22 LTS**):

1. Klik dua kali **`Jalankan-Web.cmd`** (atau jalankan lewat Command Prompt / PowerShell).
2. Skrip otomatis menangani perangkat baru:
   - Membuat `.env` dari `.env.example` dengan `SESSION_SECRET` acak 64-hex & `COOKIE_SECURE="auto"`.
   - Memasang `node_modules` bila belum ada (`npm install`).
   - Menjalankan `prisma generate` & `prisma migrate deploy` untuk menyiapkan `prisma/dev.db`.
   - Membuat akun Admin awal **hanya jika database masih kosong** (`admin@smk.sch.id` / `AdminPKL#2026` — segera ubah di **Profil & TTD Saya**).
   - Membangun aplikasi produksi (`npm run build`) dan menjalankan server di port `3000` (`http://localhost:3000` serta IP LAN agar bisa diakses dari HP pada Wi-Fi yang sama).
3. Jika baru memperbarui kode (`git pull`), jalankan:
   ```cmd
   Jalankan-Web.cmd rebuild
   ```

### Opsi 2 — Docker & Docker Compose (Linux / Windows / Server Sekolah)
Membutuhkan **Docker Desktop / Docker Engine**:

```bash
docker compose up -d --build
```
- Aplikasi aktif di `http://localhost:3000` (port dapat diubah melalui `PORT=8080 docker compose up -d`).
- Database SQLite & `SESSION_SECRET` persisten otomatis tersimpan di volume Docker `sim_pkl_data` (`/app/data`).
- Jika ingin menentukan kredensial admin awal pada instalasi baru, atur variabel `INIT_ADMIN_EMAIL` dan `INIT_ADMIN_PASSWORD` sebelum menjalankan `docker compose up -d`.
- Untuk melihat log: `docker compose logs -f sim-nilai-pkl`.

### Opsi 3 — Pengembangan Lokal (`npm run dev`)
```powershell
copy .env.example .env
# Isi SESSION_SECRET minimal 32 karakter acak
npm.cmd install
npx.cmd prisma generate
npx.cmd prisma migrate deploy
npx.cmd tsx prisma/seed.ts   # Opsional: HANYA untuk database kosong berisi data contoh demo
npm.cmd run dev
```
> **Penting:** Jangan mencampur `next dev` dan `next start` di folder `.next` yang sama. Jika selesai `next dev` dan ingin memakai `Jalankan-Web.cmd`, jalankan `Jalankan-Web.cmd rebuild`.

---

## Dokumentasi Lanjutan
- [`Panduan.md`](./Panduan.md) — Alur kerja lengkap Admin, Guru Pembimbing, Instruktur DUDI, dan Murid.
- [`Teknik Pembuatan.md`](./Teknik%20Pembuatan.md) — Arsitektur, skema database, keamanan RBAC/enkripsi, mesin penilaian, dan PDF/Word engine.
- [`Catatan.md`](./Catatan.md) — Pedoman aturan proteksi data dan riwayat pembaruan sistem.

---

## Catatan Keamanan Repositori
File `.env*`, database produksi (`prisma/dev.db*`), log, serta PDF panduan pihak ketiga dikecualikan melalui `.gitignore` dan `.dockerignore` agar kredensial dan data asli sekolah tetap terjaga aman.
