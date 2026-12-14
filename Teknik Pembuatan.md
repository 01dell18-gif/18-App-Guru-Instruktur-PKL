# Teknik Pembuatan Web — SIM-Nilai PKL SMK (v2.1)

Dokumen ini menjelaskan arsitektur teknis, stack teknologi, struktur folder, skema basis data, keamanan, mesin penilaian, generator dokumen cetak (PDF A4 & Word `.doc`), serta prosedur instalasi, build, pengujian, dan deployment aplikasi **SIM-Nilai PKL SMK**.

---

## 1. Tujuan & Landasan Kurikulum

Aplikasi dirancang khusus untuk mengelola **Mata Pelajaran Praktik Kerja Lapangan (PKL) SMK** sesuai:
- **Panduan Mata Pelajaran Praktik Kerja Lapangan SMK Revisi 27/8/2026**.
- **8 Dokumen Konsentrasi Keahlian**: `DKV`, `AK` (Akuntansi), `BANK` (Layanan Perbankan), `BD` (Bisnis Digital), `FAR` (Layanan Penunjang Kefarmasian Klinis & Komunitas), `MP` (Manajemen Perkantoran), `TKJ` (Teknik Komputer & Jaringan), dan `TSM` (Teknik Sepeda Motor).

Prinsip inti sistem:
- **Training Rotation System (TRS)**: satu murid dapat memiliki lebih dari satu penempatan DUDI (`Rotasi 1`, `Rotasi 2`, dst.) dan seluruh nilai TP dikonsolidasi otomatis.
- **Standar 4 TP · 12/8 Indikator**: `2 TP Instruktur DUDI` (masing-masing `12` indikator observasi biner `0/1`, bobot `3.5 + 3.5 = 70%`) + `2 TP Guru Pembimbing` (masing-masing `8` indikator biner `0/1`, bobot `1.5 + 1.5 = 30%`).
- **4 Portal Terpisah Berbasis Peran**:
  1. **Admin Sekolah** (`/login` -> `/dashboard/admin/*`)
  2. **Guru Pembimbing PKL** (`/login` -> `/dashboard/*`)
  3. **Instruktur Dunia Kerja / DUDI** (`/dudi/[accessToken]`, tanpa buat akun — Magic Link + PIN 6-Digit)
  4. **Murid Peserta PKL** (`/murid`, NIS + PIN 6-Digit)

---

## 2. Stack Teknologi

| Lapisan | Teknologi & Versi | Fungsi Teknis |
| :--- | :--- | :--- |
| **Framework Full-Stack** | **Next.js 15 (App Router)** + **React 19** | Server Components, Route Handlers REST API, Client Interactive UI |
| **Bahasa & Validasi** | **TypeScript (strict)** + **Zod** | Validasi skema request API, tipe data ketat antar server-client |
| **Styling UI & Ikon** | **Tailwind CSS v4** + **Lucide React** | Tema gradasi biru-hijau-putih minimal, responsif mobile/desktop, CSS `@media print` A4 |
| **ORM & Database** | **Prisma ORM v6** + **SQLite** (`prisma/dev.db`) | Manajemen skema, migrasi non-destruktif (`prisma migrate deploy`), relasi & transaksi |
| **Kriptografi & Auth** | `bcryptjs`, Node `crypto` (HMAC-SHA256 + AES-256-GCM) | Hashing password guru/admin, cookie session `HttpOnly`, enkripsi PIN 6-digit DUDI & Murid |
| **Excel Impor/Ekspor** | `xlsx` (SheetJS) | Parsing template `.xls/.xlsx` & ekspor spreadsheet Murid dan Mitra DUDI |
| **AI Integration** | **Google Gemini REST API** (`generativelanguage.googleapis.com`) | Auto-deteksi model kompatibel, penyusunan Modul Ajar PKL 6 Bulan & Deskripsi Nilai TP Guru |
| **Cetak & Ekspor** | Browser `@media print` A4 + **MSO HTML Word (`.doc`)** | PDF siap cetak Kop Surat A4 + ekspor `.doc` **Arial Narrow 12pt** kompatibel Microsoft Word |

---

## 3. Struktur Folder & Modul Utama

```text
├── prisma/
│   ├── schema.prisma               # 12 model data relasional
│   ├── migrations/                 # Riwayat migrasi SQLite non-destruktif
│   └── seed.ts                     # Seeder awal akun Admin/Guru & preset contoh
├── public/
│   ├── branding/                   # Asset lokal default logo sekolah & kop surat resmi
│   └── favicon/                    # Ikon aplikasi
├── src/
│   ├── lib/
│   │   ├── auth.ts                 # Session signing (HMAC), bcrypt, AES-256-GCM PIN, RBAC guards
│   │   ├── scoring.ts              # Rumus skor biner 0/1, KKM, pembobotan Hal. 222, predikat
│   │   ├── consolidation.ts        # Mesin konsolidasi multi-DUDI TRS per murid
│   │   ├── rubrics-presets.ts      # Katalog 25 preset 4-TP (12 DUDI + 8 Guru) 8 jurusan
│   │   ├── dkv-presets.ts          # 6 paket bidang DUDI DKV (Fotografi, Percetakan, Hotel, dll.)
│   │   ├── presets-bisman.ts       # Preset BANK, AK, BD, MP
│   │   ├── presets-tekfar.ts       # Preset FAR, TKJ, TSM
│   │   ├── module-generator.ts     # Builder Modul Ajar 6 Bulan Lokal & Gemini + Word .doc
│   │   ├── student-deliverables.ts # Skema Zod & bundle portofolio tugas Murid (Panduan 2026)
│   │   ├── admin-portals.ts        # Direktori terpadu Portal Murid & Portal DUDI untuk Admin
│   │   ├── word-export.ts          # Engine Word (.doc) Arial Narrow 12pt (WordSection1, Kop, TTD)
│   │   ├── system-settings.ts      # Pengaturan sistem terpusat & branding global
│   │   ├── branding.ts / -server.ts# Resolusi URL logo, kop surat Google Drive, dan keamanan SVG
│   │   ├── portal-url.ts           # Resolusi URL domain dinamis (x-forwarded-host/host/browser) & base URL opsional
│   │   └── audit.ts                # Pencatatan AuditLog + auto-prune batas maksimal (default 50)
│   ├── components/
│   │   ├── TeacherShell.tsx        # Sidebar navigasi Dashboard + grup accordion mutual-exclusion Admin & Guru
│   │   ├── PortalDirectoryClient.tsx # Direktori terpadu Akun Portal Murid & DUDI (Admin semua data; Guru bimbingannya)
│   │   ├── RoleGuidePanel.tsx      # Alur kerja interaktif per peran (Admin/Guru/DUDI/Murid)
│   │   ├── SignaturePadField.tsx   # Kanvas tanda tangan digital HTML5 + upload gambar
│   │   ├── ReportPrintClient.tsx   # Cetak Daftar Nilai Akhir, Lembar Observasi & Multi-Tugas
│   │   ├── DudiRubricPrintClient.tsx# Cetak Matriks TP & Instrumen Observasi per DUDI
│   │   ├── ModulePrintClient.tsx   # Cetak Modul Ajar PKL 6 Bulan A4
│   │   ├── StudentPortfolioPrintClient.tsx # Cetak PDF A4 Tugas, Job Sheet, Refleksi & Logbook Murid
│   │   └── AdminPortalsPrintClient.tsx     # Cetak PDF Tabel / Kartu Akun Portal Murid & DUDI
│   └── app/
│       ├── (public) /              # Beranda portal & informasi alur PKL
│       ├── login/                  # Login Admin/Guru + tombol lihat password
│       ├── dudi/[accessToken]/     # Portal Penilaian Instruktur DUDI (PIN 6-digit)
│       ├── murid/ & murid/report/  # Portal Murid (Ringkasan, TP, Modul, Tugas/Job Sheet, Jurnal, Cetak PDF)
│       ├── dashboard/              # Dashboard Guru & Admin (Students, DUDI, Rubrics, Modules, Settings, Profile)
│       ├── dashboard/admin/        # Kelola Guru & Log Audit, API Key AI, Pengaturan Sistem, Portal Murid & DUDI
│       ├── reports/                # Rute khusus Cetak PDF A4 seluruh dokumen resmi
│       └── api/                    # REST Route Handlers terproteksi RBAC
└── Jalankan-Web.cmd                # Skrip Windows satu-klik untuk build & jalankan server produksi
```

---

## 4. Skema Basis Data (Prisma + SQLite)

12 model inti pada `prisma/schema.prisma`:
1. `Teacher` — Akun `ADMIN` / `TEACHER`, `email`, `username` opsional, `nip`, `avatarUrl`, `signatureUrl` (TTD digital), `loginAttempts` & `loginLockedUntil`.
2. `SystemSetting` — Penyimpanan key-value terpusat (Nama/Alamat Sekolah, Kota Titimangsa, Tahun Ajaran, Kepala Sekolah, Logo, Kop Surat, API Key Gemini, Model AI, Batas Auto-Prune Log, Kebijakan Portal Murid).
3. `AssessmentConfig` — Konfigurasi KKM (`minPassingScore`), batas tindak lanjut, mode predikat (`KOMPETEN_BK` / `PREDIKAT_4_LEVEL`), agregasi (`AVERAGE` / `WEIGHTED`), pembulatan (`ONE_DECIMAL` / `INTEGER`).
4. `DudiPartner` — Data DUDI, Instruktur, `accessSlug` (Magic Link), `accessPin` (AES-256-GCM), `instructorSignatureUrl`, proteksi brute-force `pinAttempts` / `pinLockedUntil`.
5. `Student` — Identitas murid (`nis`, `name`, `className`, `programKeahlian`, `concentration`), `portalPin` (terenkripsi AES-256-GCM).
6. `Placement` — Relasi `Student` <-> `DudiPartner`, `rotationOrder`, `startDate`, `endDate`, `status`.
7. `LearningObjective` — Rumusan TP (`assessorRole`: `INSTRUCTOR` atau `TEACHER`), `dudiId` (null untuk TP Guru berbasis konsentrasi), `weight`, `templateGroup`, `defaultFollowUp`.
8. `Indicator` — Butir indikator observasi biner (`0/1`) milik tiap `LearningObjective`.
9. `Assessment` & `AssessmentDetail` — Skor per `taskNumber`, tanggal, catatan, tindak lanjut, dan rincian skor per indikator.
10. `StudentAttendanceAndNote` — Absensi S/I/A, `teacherFinalNote`, `instructorFinalNote`, deskripsi kustom per TP (`customDescriptionsJson`), serta status `finalizedAt` (kunci rapor).
11. `StudentLogbook` — Jurnal kegiatan harian & refleksi harian murid dari Portal Murid.
12. `StudentTaskSubmission` *(baru di v2.1)* — Deliverable tugas murid terstruktur Panduan 2026 (`JOB_SHEET` tertaut ke `learningObjectiveId`, `SELF_ASSESSMENT` B/S, `REFLECTION`, `PORTFOLIO_BUSINESS`) beserta `evidenceUrl`, `status` (`SUBMITTED`/`REVIEWED`), dan `reviewerNote` dari Guru Pembimbing.
13. `TeachingModule` & `AuditLog` — Penyimpanan Modul Ajar 6 Bulan JSON + jejak audit aktivitas sekolah dengan auto-prune terkonfigurasi.

---

## 5. Keamanan, Enkripsi & Kontrol Akses (RBAC)

1. **Sesi HttpOnly Tertandatangani HMAC-SHA256** (`src/lib/auth.ts`):
   - `sim_pkl_teacher_session` (7 hari), `sim_pkl_dudi_session` (12 jam), `sim_pkl_student_session` (12 jam).
   - Wajib memiliki `SESSION_SECRET` minimal 32 karakter saat mode produksi (`next start`).
2. **Enkripsi PIN 6-Digit (AES-256-GCM)**:
   - Baik `DudiPartner.accessPin` maupun `Student.portalPin` disimpan dengan prefix `enc:v1:<iv>:<tag>:<ciphertext>` menggunakan kunci turunan SHA-256 dari `SESSION_SECRET`. Admin dan Guru yang berwenang dapat mendekripsi untuk disalin/cetak kartu akun.
3. **Proteksi Brute-Force**:
   - Login Admin/Guru dibatasi 8 percobaan gagal / 5 menit; login PIN DUDI & Murid dibatasi 5 percobaan gagal / 5 menit.
4. **Isolasi Data & Anti-Kebocoran**:
   - Guru reguler hanya mengakses murid, DUDI, rubrik, dan modul miliknya (`teacherId`); Admin dapat memantau lintas guru serta membuka `/dashboard/admin/*`.
   - Pada Portal Murid (`/api/student-portal/me`), kunci jawaban B/S (`expectedAnswer`) pada modul **dihapus sepenuhnya di sisi server** sebelum JSON dikirim ke browser.
   - Tautan bukti karya murid (`evidenceUrl`) dan URL gambar profil/TTD disanitasi ketat (`http(s):` atau data URI gambar non-SVG) untuk mencegah XSS `javascript:`.

---

## 6. Mesin Ekspor PDF A4 & Microsoft Word (`.doc`)

Seluruh dokumen resmi tersedia dalam **dua format identik**:
- **Cetak / Simpan PDF A4**: Komponen React khusus di `/reports/*` & `/murid/report` memanfaatkan `@media print`, `.print-sheet` ukuran A4, `.avoid-break` agar tabel & blok tanda tangan tidak terpotong di tengah halaman, serta toggle `Kop Gambar` dan `Tampilkan TTD Digital`.
- **Unduh Word (`.doc`)**: Engine di `src/lib/word-export.ts` menghasilkan dokumen **MSO HTML** yang langsung dibuka oleh Microsoft Word dengan spesifikasi:
  - Font standar **Arial Narrow ukuran 12pt** (`font-family: "Arial Narrow", Arial, sans-serif; font-size: 12pt;`).
  - Deklarasi `@page WordSection1 { size: A4 ...; margin: 1.5cm; }` di dalam `<div class="WordSection1">` agar margin & orientasi (Portrait / Landscape pada Rekap Portal Admin) konsisten.
  - `table-layout: fixed; word-wrap: break-word;` dan lebar kolom persentase/poin agar tabel tidak meluber keluar kertas.
  - Gambar Kop Surat & TTD Digital dikonversi ke **Base64 Data URI** lokal/tersemat dengan atribut HTML `width="655"` (Portrait) / `width="950"` (Landscape) serta `height="54"` pada TTD supaya otomatis proporsional saat dibuka offline di MS Word.

---

## 7. Prosedur Setup, Menjalankan Web & Mengatasi Masalah Umum

### Prasyarat & Setup Awal
1. Node.js 20 LTS atau lebih baru + `npm`.
2. Salin `.env.example` menjadi `.env`, isi `DATABASE_URL="file:./dev.db"` dan `SESSION_SECRET` minimal 32 karakter acak.
3. Jalankan migrasi & build:
   ```powershell
   npm.cmd install
   npx.cmd prisma generate
   npx.cmd prisma migrate deploy
   npm.cmd run build
   ```

### Cara Menjalankan Web (Menghindari Error `.next\server\pages\_document.js`)
> **Penting**: Jangan menjalankan `next dev` dan `next start` secara bergantian di folder `.next` yang sama tanpa rebuild/cleanup, karena `next dev` akan menimpa manifest produksi `.next` dan menimbulkan galat `ENOENT: .next/server/pages/_document.js`.

Gunakan **`Jalankan-Web.cmd`** (atau perintah manual berikut):
- `Jalankan-Web.cmd` mengecek apakah `.next\BUILD_ID` tersedia; jika belum ada, otomatis menjalankan `npm.cmd run build`, lalu menjalankan **`npm.cmd run start`** (mode produksi `next start` pada `http://localhost:3000`).
- Untuk pengembangan kode aktif, hentikan server terlebih dahulu, hapus `.next`, lalu jalankan `npm.cmd run dev`. Saat kembali ke pemakaian harian, jalankan ulang `npm.cmd run build` sebelum `npm.cmd run start`.

### Verifikasi & Pembaruan Aman
- Cek TypeScript & build produksi: `npm.cmd run build` dilanjutkan `npx.cmd tsc --noEmit`.
- Pastikan tidak pernah menjalankan `prisma migrate reset` pada database berisi data sekolah; selalu gunakan `prisma migrate deploy` dan backup `prisma/dev.db` terlebih dahulu.
