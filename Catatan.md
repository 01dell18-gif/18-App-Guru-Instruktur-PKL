# Catatan.md — Pedoman Arsitektur, Aturan Proteksi & Log Update SIM-Nilai PKL SMK

> **WAJIB DIBACA & DIPERBARUI SEBELUM SETIAP UPDATE TERBARU.**  
> Dokumen ini adalah sumber kebenaran (*source of truth*) mengenai apa yang **TIDAK BOLEH DIHAPUS / DIRUSAK**, apa yang **BOLEH DIUBAH / DIHAPUS**, struktur teknis, aturan keamanan, serta riwayat perubahan **SIM-Nilai PKL SMK** (SMK Negeri 1 Klungkung).

---

## 1. Identitas & Lingkungan Proyek

- **Nama Aplikasi:** SIM-Nilai PKL SMK (*Sistem Informasi Manajemen Penilaian & Perencanaan PKL*)
- **Unit Pengguna Lokal:** SMK Negeri 1 Klungkung
- **Acuan Kurikulum:** *Panduan Mata Pelajaran Praktik Kerja Lapangan SMK — Revisi 27 Agustus 2026* (Pusat Kurikulum dan Pembelajaran, 230 hal.) + 7 panduan konsentrasi keahlian terpisah (`BANK`, `AK`, `BD`, `FAR`, `MP`, `TKJ`, `TSM`) + `DKV`.
- **Stack Teknis:**
  - Next.js `15.5.29` (App Router) · React 19 · TypeScript (`strict`) · Tailwind CSS v4
  - Prisma ORM `v6.19.3` (JANGAN upgrade ke Prisma v7 tanpa migrasi konfigurasi `prisma.config.ts`)
  - SQLite (`prisma/dev.db`, WAL mode)
  - Library inti: `exceljs`, `bcryptjs`, `zod`, `lucide-react`, `qrcode`
- **Shell Lokal Windows:** Windows PowerShell 5.1 → gunakan `npm.cmd` / `npx.cmd` dan pemisah `;` (bukan `&&`/`||`).
- **Repositori GitHub:** `https://github.com/01dell18-gif/18-App-Guru-Instruktur-PKL.git` (branch `main`). **Aturan pengguna:** selalu `git push origin main` setiap selesai update & verifikasi.
- **Port Server Lokal:** `http://localhost:3000` (`npx.cmd next start -p 3000`).

---

## 2. Daftar HAL YANG **TIDAK BOLEH DIHAPUS / DIRUSAK**

1. **Database Produksi Lokal (`prisma/dev.db`) — DATA ASLI SEKOLAH:**
   - **DILARANG** menjalankan `prisma migrate reset`, `prisma db push --force-reset`, menghapus `prisma/dev.db`, atau menjalankan `prisma/seed.ts` yang menimpa data asli.
   - Seluruh perubahan skema DB **wajib aditif** (tambah tabel baru / kolom nullable / kolom dengan default), didahului **backup** `prisma/dev.db` terlebih dahulu, dan selalu dicatat migrasi SQL-nya di `prisma/migrations/`.
   - Pengujian otomatis (E2E) **wajib** menggunakan akun guru sementara (`@test.local`) yang dihapus bersih pada blok `finally`, lalu memverifikasi jumlah baris asli (`teachers, students, dudis, rubrics, placements, assessments`) tidak berubah.

2. **Kebijakan RBAC & Portal Murid Terbatas:**
   - 3 peran pengelolaan penilaian: `ADMIN` (akses penuh lintas guru, kelola akun guru, *Pengaturan Sistem*, & *API Key AI*), `TEACHER` (terisolasi ketat hanya data miliknya), dan `INSTRUCTOR` DUDI (akses tanpa akun lewat **Magic Link + PIN 6-digit** terenkripsi).
   - Mulai **v2.0**, tersedia **Portal Murid Terisolasi (`/murid`)** berbasis **NIS + PIN 6-digit terenkripsi** (tanpa registrasi akun, dapat diaktifkan/dinonaktifkan Admin di *Pengaturan Sistem*), khusus bagi murid untuk melihat jadwal/penempatan DUDI, target TP & modul DUDI (*tanpa* kunci jawaban Asesmen Mandiri), mengisi **Jurnal Kegiatan Harian & Refleksi** (`StudentLogbook`), serta melihat progres & nilai akhir (*read-only*, nilai sementara hanya tampil bila diizinkan Admin). Murid **dilarang keras** mengakses atau mengubah penilaian DUDI/Guru.
   - Isolasi lintas guru (`TEACHER` A tidak boleh membaca/mengedit/mencetak data `TEACHER` B → `403`/`404`) dan isolasi lintas murid (`Student` A tidak boleh membaca/menghapus logbook `Student` B → `403`/`404`).
   - Portal DUDI & Portal Murid wajib menolak (`403`/`401`) bila akun `Teacher` pemiliknya berstatus `isActive: false`.

3. **Integritas Penilaian & Penguncian Finalisasi (`423 Locked`):**
   - Skor observasi wajib *tri-state* (`0` / `1` / belum dinilai `null`), anti *double-rounding* (pembulatan di tahap akhir).
   - `instructorNote` tersimpan terisolasi per `Placement` agar aman pada **Training Rotation System (TRS)**.
   - Data murid/penempatan/DUDI/rubrik/penilaian yang sudah **difinalisasi** (`finalizedAt != null`) tidak boleh diubah/dihapus (HTTP `423 Locked`) sampai kunci dibuka secara eksplisit oleh Guru/Admin.
   - Hapus Massal (`bulk-delete`) wajib konfirmasi 2 langkah (`HAPUS MURID` / `HAPUS DUDI`) dan **otomatis melindungi** data berstatus `Final`.

4. **Keamanan Kredensial, Enkripsi & Privasi GitHub:**
   - **DILARANG** mem-push file berikut ke GitHub (dijaga `.gitignore`):
     - `.env`, `.env.*` (kecuali `.env.example` yang hanya berisi placeholder)
     - `prisma/dev.db`, `prisma/dev.db-journal`, `prisma/dev.db-shm`, `prisma/dev.db-wal`
     - `/*.pdf` (file panduan resmi pihak ketiga)
     - `node_modules/`, `.next/`, `*.tsbuildinfo`, `*.log`
   - **DILARANG** menulis plaintext **Gemini API Key**, `SESSION_SECRET`, password akun admin/guru, atau password kunci menu AI ke dalam file kode sumber, `Catatan.md`, atau riwayat commit Git.
   - PIN 6-digit DUDI dan **Gemini API Key** wajib disimpan terenkripsi **AES-256-GCM** (`enc:v1:...` via `SESSION_SECRET`) di SQLite.
   - Password login & password buka menu **API Key AI** wajib disimpan sebagai hash **`bcryptjs`** dan diverifikasi di server (cookie `HttpOnly` bertanda tangan HMAC + *rate limiter*).
   - Validasi URL Logo & Kop Surat wajib **menolak** `javascript:`, `data:image/svg+xml` (anti-XSS), `http://` remote, `//host`, dan path traversal `..`.
   - Ekspor Excel/CSV wajib memakai *formula-injection guard*, header `X-Content-Type-Options: nosniff`, dan `Cache-Control: no-store`.

5. **28 Template Rubrik Resmi & Aturan Deduplikasi (`src/lib/presets*.ts`):**
   - Jangan menghapus `FARMASI_2026` (6 TP Panduan Umum Hal. 58–65) dan `TSM_2026` (4 TP Panduan Umum Hal. 90–97) demi kompatibilitas ke belakang `templateGroup`.
   - Jangan mengubah judul kanonik `TEACHER` TP (`GURU1` & `GURU2`) antar-bidang dalam 1 jurusan (diperlukan agar `load-preset` otomatis men-deduplikasi saat multi-DUDI / rotasi TRS).
   - **Jangan menghapus pengecekan `concentration`** pada deduplikasi `TEACHER` TP di `src/app/api/rubrics/load-preset/route.ts` — karena 5 jurusan (`DKV`, `AK`, `BD`, `MP`, `TKJ`) memiliki judul verbatim `GURU1` yang identik!
   - **Jangan mengubah `isVerbatim: false` menjadi `true`** untuk indikator adaptasi. Hanya indikator yang 100% cocok dengan PDF asli yang boleh bertanda `isVerbatim: true`.
   - Nama `concentration` di preset wajib sama persis dengan `CONCENTRATION_OPTIONS` di `src/lib/concentrations.ts`.

6. **Preferensi UI/UX Final dari Pengguna (Jangan Dikembalikan ke Versi Lama!):**
   - **Tanpa teks/tombol demo** di Beranda (`/`), Login (`/login`), dan Portal DUDI (`/dudi/[accessToken]`) (`NEXT_PUBLIC_SHOW_DEMO_HINTS="false"`).
   - **Kartu profil login di sidebar** (`TeacherShell.tsx`) hanya menampilkan **badge peran + nama saja** (TIDAK perlu menampilkan nama sekolah dan NIP).
   - **Garis border input yang jelas** (`1.5px solid #7ea6b5` di `src/app/globals.css`, di luar `@layer base` agar tidak tertimpa Tailwind v4).
   - **Tema warna gradasi Biru–Hijau–Putih** (`.bg-app-gradient`, `.bg-sidebar-gradient`, `.bg-hero-banner`, `.bg-brand-gradient`, `.bg-accent-strip`, `.card-glass`, dinetralkan otomatis pada `@media print`).
   - **Default Logo & Kop Surat resmi SMK Negeri 1 Klungkung:**
     - Logo default URL: `https://drive.google.com/file/d/1RsaYOlG2TzvyCb6scUUeZT8tJrUAg0sY/view?usp=drive_link` + fallback offline `public/branding/default-logo.png` (jangan dihapus!).
     - Kop Surat default URL: `https://drive.google.com/file/d/1vJK6bToB_nc631DX6leYeLRJpwzg8jMy/view?usp=drive_link` + fallback offline `public/branding/default-kop.png` (jangan dihapus!).
     - Seluruh halaman cetak PDF (`/reports/[studentId]`, `/reports/dudi-rubric/[dudiId]`, `/reports/module/[id]`) **wajib** memakai `<PrintLetterhead />` (jangan menggandakan teks sekolah + garis ganda saat kop gambar aktif).
   - **Menu Murid & Nilai (`/dashboard/students`):** wajib ringkas (tampilan default Grid Kartu kompak + opsi Tabel Ringkas + aksi **Lihat** detail/TRS dalam modal agar tidak terlalu penuh).
   - **Menu API Key AI (`/dashboard/admin/ai-settings`):** **hanya** tampil & dapat diakses oleh role **`ADMIN`**, dilindungi kunci password sekunder (default lokal tersimpan sebagai hash di DB, bisa diganti Admin).

---

## 3. Daftar HAL YANG **BOLEH DIHAPUS / DIUBAH / DIOPTIMASI**

- Cache build `.next/`, file `tsconfig.tsbuildinfo`, serta skrip uji sementara di folder *scratch* di luar repositori.
- Redaksi/teks label UI non-verbatim, teks panduan ringkas, serta tata letak responsif (selama tetap memakai gradasi biru–hijau–putih dan garis border input).
- Data TP kustom (`templateGroup = "CUSTOM"`), modul ajar draft di `TeachingModule`, serta indikator yang disesuaikan oleh guru masing-masing di aplikasi.
- Optimasi performa lanjutan:
  - Memecah `presets` dari `GET /api/rubrics` (`~219 KB`) ke endpoint lazy-load `GET /api/rubrics/presets`.
  - Menambahkan mode agregasi **Role-Bucket Weighting** (`70%` rerata semua TP DUDI + `30%` rerata semua TP Guru agar konsisten pada rotasi TRS ≥ 2 DUDI).
  - Menambahkan preset 4 TP untuk `BR - Panduan PKL Bisnis Retail.pdf` (sudah tersedia di folder lokal, belum diminta diaktifkan).
  - Menambahkan pilihan ukuran kertas cetak `A4 / F4 (Folio)`.
  - Mengganti `public/branding/default-kop.png` (saat ini `661×142 px` / ≈ 91 DPI) dengan versi resolusi tinggi (`≥ 1450×310 px` / 200–300 DPI) bila sudah tersedia dari sekolah.
  - Memindahkan *rate limiter* dari *in-memory* ke store persisten jika deploy multi-instance.
  - Menyimpan *snapshot* KKM/predikat saat rapor difinalisasi agar perubahan KKM semester baru tidak memengaruhi rapor final lama.

---

## 4. Peta File & Rute Penting

| Area | Lokasi Utama | Fungsi |
| :--- | :--- | :--- |
| **Skema DB & Migrasi** | `prisma/schema.prisma`, `prisma/migrations/*` | Model `Teacher` (+`username`, `phone`, `avatarUrl`, `signatureUrl`), `Student` (+`portalPin`), `StudentLogbook`, **`StudentTaskSubmission`** (v2.1), `DudiPartner` (+`instructorSignatureUrl`), `Placement`, `AssessmentConfig`, `LearningObjective`, `Indicator`, `Assessment`, `AuditLog`, `SystemSetting`, `TeachingModule` |
| **Auth, RBAC & Enkripsi** | `src/lib/auth.ts`, `src/lib/rate-limit.ts`, `src/lib/audit.ts` | Sesi HMAC cookie (Guru/Admin, DUDI, & Murid), bcrypt, AES-256-GCM (PIN DUDI/Murid & API Key AI), auto-prune log audit |
| **Pengaturan Sistem & KKM** | `src/lib/system-settings.ts`, `src/app/dashboard/{admin/system-settings,settings}` | Pemisahan Pengaturan Sistem (Admin-only: Kop/Logo/Identitas Sekolah/Batas Log/Portal Murid) & Pengaturan KKM (Admin + Guru) |
| **Direktori Portal Admin** | `src/lib/admin-portals.ts`, `src/app/dashboard/admin/portals/page.tsx`, `src/app/reports/admin-portals/page.tsx` | Cek semua akun Portal Murid (NIS + PIN) & Portal DUDI (Magic Link + PIN), filter multi-kriteria, cetak PDF Tabel/Kartu & Word `.doc` |
| **Profil, TTD & Ekspor Word** | `src/components/SignaturePadField.tsx`, `src/lib/word-export.ts`, `src/lib/module-generator.ts` | Canvas/upload TTD digital (anti-SVG), ekspor Word `.doc` (`Arial Narrow 12pt`, `@page WordSection1`, `table-layout: fixed`, `width="655"/"950"`) + base64 Kop/TTD offline di semua PDF & `.doc` |
| **Scoring, Konsolidasi & AI** | `src/lib/scoring.ts`, `src/lib/consolidation.ts`, `src/lib/description-generator.ts` | Kalkulasi rasio `0/1`, pembulatan akhir, predikat, TRS multi-DUDI, generator deskripsi konsolidasi Lokal & Gemini AI |
| **Template Rubrik (28 Preset)** | `src/lib/presets.ts`, `src/lib/dkv-presets.ts`, `src/lib/presets-bisman.ts`, `src/lib/presets-tekfar.ts`, `src/lib/concentrations.ts` | 25 preset bidang DUDI (`12 indikator DUDI + 8 indikator Guru` per TP) untuk 8 jurusan + 3 preset referensi + `sync-preset` |
| **Branding & Kop Surat** | `src/lib/branding.ts`, `src/lib/branding-server.ts`, `src/components/BrandImages.tsx`, `public/branding/*` | Normalisasi link Google Drive, validasi anti-XSS, fallback lokal offline, `BrandLogo` & `PrintLetterhead` |
| **AI Gemini & Modul Ajar** | `src/lib/ai-config.ts`, `src/lib/module-generator.ts`, `src/lib/module-types.ts` | API Key terenkripsi, deteksi model kompatibel, test koneksi, generator modul 6 bulan lokal & Gemini AI, ekspor Word `.doc` |
| **Impor / Ekspor Excel** | `src/lib/spreadsheet.ts`, `src/app/api/{students,dudi-partners}/{export,import,bulk-delete}/route.ts` | Template `.xlsx`, impor `.xlsx`/HTML `.xls`/CSV, tolak BIFF8 `.xls` lama dengan panduan, guard formula-injection |
| **Halaman Dashboard** | `src/app/dashboard/{page,profile,guide,students,dudi,rubrics,modules,settings,admin}` | Dashboard, Profil Saya, Panduan Alur, Murid & Nilai (+PIN Murid), Mitra DUDI (+TTD), Rubric Builder (Accordion), Generator Modul, Pengaturan KKM, Admin, Pengaturan Sistem, API Key AI |
| **Halaman Cetak PDF & Word** | `src/app/reports/{[studentId],dudi-rubric/[dudiId],module/[id],student-portfolio/[studentId],admin-portals}/page.tsx`, `src/app/api/reports/*/export-word/route.ts` | Rapor Nilai Akhir, Cetak TP per DUDI, Modul Ajar 6 Bulan, Portofolio Tugas Murid, & Direktori Akun Portal Admin (semua mendukung PDF A4 & Word `.doc Arial Narrow 12pt` + TTD Digital) |
| **Portal DUDI, Portal Murid & Docs** | `src/app/dudi/[accessToken]/*`, `src/app/murid/{page,report}/page.tsx`, `Panduan.md`, `Teknik Pembuatan.md` | Portal Instruktur DUDI, Portal Murid + 4 jenis Tugas Panduan 2026 & Cetak PDF/Word (`src/lib/student-deliverables.ts`), serta `Panduan.md` & `Teknik Pembuatan.md` |

---

## 5. Protokol Wajib Sebelum & Sesudah Update

1. **Baca & perbarui `Catatan.md`** (tambahkan rencana/perubahan & aturan baru bila ada).
2. **Backup database:** salin `prisma/dev.db` ke folder cadangan aman sebelum menyentuh skema.
3. **Jika mengubah `prisma/schema.prisma`:** hentikan server port 3000 → hanya buat perubahan aditif → buat migrasi SQL di `prisma/migrations/` → jalankan `npx.cmd prisma migrate deploy` → `npx.cmd prisma generate`.
4. **Cek keamanan kode & `.gitignore`:** pastikan tidak ada API key, password mentah, `.env`, atau `prisma/dev.db*` yang ikut ter-stage.
5. **Build & Typecheck:** `npm.cmd run build; if ($LASTEXITCODE -eq 0) { npx.cmd tsc --noEmit }` (wajib 0 error).
6. **Nyalakan ulang server:** `npx.cmd next start -p 3000`.
7. **Uji E2E terisolasi** menggunakan akun guru uji baru (`@test.local`), hapus di `finally`, pastikan jumlah baris live DB tetap sama persis.
8. **Audit kritis** celah keamanan, bug UX, edge case lintas peran, lalu perbaiki otomatis.
9. **Commit & push ke GitHub:** `git status -s` → `git add -A` → `git commit -m "..."` → `git push origin main`.

---

## 6. Log Perubahan (Changelog)

- **v1.0 (Initial Build & Security Hardening):** Aplikasi SIM-Nilai PKL SMK (Admin, Guru, Instruktur DUDI Magic Link + PIN AES-256-GCM, skor biner `0/1`, autosave draft, TRS multi-DUDI, `423 Locked`, `AuditLog`, cetak PDF A4, ekspor Excel/CSV).
- **v1.1 (DKV 4 TP, Edit CRUD, Admin Scope & Gradasi UI):** 4 preset DKV (`2 DUDI + 2 Guru`, 70:30) + 1 verbatim, modal edit murid/rotasi/DUDI, akses penuh Admin lintas guru, tema gradasi biru–hijau–putih.
- **v1.2 (Excel Impor/Ekspor, Bulk Delete & Pembersihan Demo):** Tambahan 6 jurusan di Pilih Cepat, impor/ekspor Excel & hapus massal 2-langkah, kartu login sidebar nama saja, border input `1.5px`, penghapusan seluruh teks/kredensial demo, blokir DUDI saat guru nonaktif.
- **v1.3 (21 Preset 7 Jurusan Baru & Fix Deduplikasi Lintas Jurusan):** Tambahan 21 preset 4 TP untuk `BANK`, `AK`, `BD`, `FAR`, `MP`, `TKJ`, `TSM` (total 28 preset, 100% indikator guru verbatim PDF), fix bug deduplikasi `GURU1` lintas jurusan, pencarian cepat modal & daftar TP, word-boundary auto-detect DUDI, status dinamis `AVERAGE`/`WEIGHTED`.
- **v1.4 (Cetak TP per DUDI, Logo & Kop Surat, Push GitHub):** Rute cetak `/reports/dudi-rubric/[dudiId]` (3 mode resmi Hal. 40, 49, 58–63, 90–99), pengaturan Logo Web & Kop Surat default Google Drive + fallback lokal offline + upload PNG/JPG/WebP anti-SVG, fix `?teacherId=` di Pengaturan KKM, inisialisasi repo GitHub (`aa84ba3`, `7c04319`).
- **v1.5 (2026-12-08 — Terverifikasi `42/42 E2E PASS`):**
  - Membuat pedoman hidup **`Catatan.md`**.
  - Menambah tabel aditif `SystemSetting` & `TeachingModule` (migrasi `20261208004500_add_system_setting_and_teaching_module`).
  - Menambah menu **API Key AI** khusus `ADMIN` (`/dashboard/admin/ai-settings`) terkunci password sekunder (`bcryptjs` + cookie `HttpOnly` `sim_pkl_ai_gate` TTL 2 jam + rate-limit), konsol uji koneksi real-time paralel, deteksi otomatis 34 model Gemini kompatibel (`default: gemini-3-flash-preview`), penyimpanan API key terenkripsi AES-256-GCM di DB lokal (**tidak** di-push ke GitHub), pembersihan cookie gate saat logout, validasi regex nama model + rate-limit `/test`, dan pembersihan model legacy `2.5` (404).
  - Menambah menu **Generator Modul** (`/dashboard/modules` + cetak A4 `/reports/module/[id]` berkop surat + ekspor Word `.doc` XSS-escaped) selaras format *Perencanaan Pembelajaran Mendalam PKL* (Panduan Revisi 27/8/2026 Hal. 51–63, 79–97, 210–215), mendukung mode lokal offline & **AI Gemini** (`responseSchema` + `maxOutputTokens: 12288` + filter `thought` parts + clamp aman + kunci snapshot `objectives` asli DB).
  - Merombak tampilan **Murid & Nilai** (`/dashboard/students`) menjadi ringkas (**Grid Kartu kompak 1–3 kolom** default + toggle **Tabel Ringkas** tersimpan di `localStorage` + modal **Lihat** detail & kelola rotasi penempatan TRS, shortcut `Esc`).
  - Perbaikan otomatis hasil audit: fix bug tombol `Enter` di textarea editor modul, validasi 0 TP / TP tidak valid (`400`), sinkronisasi filter guru Admin, editor strategi asesmen & K3LH Job Sheet + guard draf belum tersimpan, fix penutupan modal `Lihat` saat batal hapus murid, serta `build` + `tsc --noEmit` 0 error.
- **v1.6 (2026-12-08 — Terverifikasi `23/23 E2E PASS`):**
  - Auto-deteksi & auto-pilih **Model AI Generator** yang kompatibel dari Kode API Gemini saat **Test Koneksi AI** (termasuk fallback otomatis bila model lama 404/tidak didukung key baru, sinkronisasi model teruji ke DB, pembersihan filter model non-teks/legacy `2.5`/`lyria`/`deep-research`/`computer-use` → 21 model teks aktif, serta pemulihan mask input saat blur kosong).
  - Helper pencocokan tunggal `src/lib/dudi-matching.ts` agar **TP DUDI + TP Guru** selalu muncul utuh pada **Generator Modul**, **Rubric Builder** (mode default *Per Mitra DUDI* + filter DUDI + badge DUDI pada setiap TP Guru + auto-inferensi preset per DUDI), dan **Cetak TP per DUDI** meskipun kolom konsentrasi DUDI diisi nama bidang usaha (mis. `Sayonara Photo` = `"Fotografi dan Videografi"` kini otomatis cocok dengan 2 TP Guru DKV → total 4 TP aktif).
  - Tombol mata (`Eye`/`EyeOff`) untuk tampil/sembunyi password pada halaman **Login** dan gerbang password menu **API Key AI**.
  - Penyelarasan **Modul Ajar PKL 6 Bulan** sesuai *Panduan PKL SMK Revisi 27/8/2026* (Hal. 40, 51–63, 75–97, 118–125) lengkap dengan **Matriks Program 6 Bulan (24 Minggu)**, Orientasi `8 JP`, ceklis 8 Dimensi Profil Lulusan `☑`/`☐`, tabel TP terpisah DUDI + Guru, editor per-bulan & editor Langkah Kerja Job Sheet, komponen dokumen bersama `ModuleDocumentView.tsx`, serta **Tampilan Preview Dokumen A4 Live berdampingan** + mode Layar Penuh di menu **Generator Modul** dan pintasan tombol **Modul** di kartu **Mitra DUDI & PIN**.
  - Perbaikan otomatis hasil audit & uji live: kenaikan batas panjang Zod matriks 6 bulan (`keterkaitanTp` max 500), mode JSON ringan + retry jeda 1,2 dtk & failover otomatis antar model cepat Gemini saat `HTTP 503` (mencegah kegagalan grammar compiler pada skema besar), guard draf belum tersimpan saat membuka arsip modul, pembersihan baris kosong sementara di Live Preview saat mengetik Enter, dan penghilangan false-warning ketidakcocokan jurusan bidang di modal preset `Rubric Builder`.
- **v2.0 (2026-12-14 — Terverifikasi `next build`, `tsc --noEmit` & E2E PASS):**
  - **Migrasi DB aditif (`20261214010000_v2_profile_signatures_student_portal`):** `Teacher.{username,phone,avatarUrl,signatureUrl}`, `DudiPartner.instructorSignatureUrl`, `Student.{portalPin,portalPinVersion,failedPortalPinAttempts,portalPinLockedUntil}`, serta model `StudentLogbook`.
  - Memisahkan **Pengaturan Sistem (Khusus Admin)** (`/dashboard/admin/system-settings`) untuk Identitas Sekolah, Kepala Sekolah, Logo & Kop Surat, batas auto-prune Log Audit (maks. `50` log via `pruneAuditLogs()`), dan toggle Portal Murid dari **Pengaturan KKM** (`/dashboard/settings`, seragam untuk Admin & Guru; field identitas sekolah diblokir `403` bagi non-Admin).
  - Menambah menu **Profil Saya** (`/dashboard/profile`, `/api/profile`) untuk ganti foto, username alternatif login, NIP, HP, password (mata toggle), dan **TTD Digital Guru Pembimbing PKL** (`SignaturePadField` canvas + unggah raster anti-SVG), serta login fleksibel memakai **Email atau Username**.
  - Menambah **TTD Digital Instruktur DUDI** di **Mitra DUDI & PIN** dan menyematkan TTD digital Guru & Instruktur (+ Kepala Sekolah opsional) pada semua cetak PDF A4 & Word `.doc`.
  - Menambah hapus satuan/massal pada **3. Log Audit Sekolah** (`/api/admin/audit-logs`) dengan auto-prune otomatis.
  - Melebarkan tampilan **Portal Penilaian Instruktur DUDI** (`/dudi/[accessToken]` & `assess/[placementId]`) ke `max-w-7xl` dengan layout 2 kolom desktop & panel panduan ringkas.
  - Menambah **Generator Deskripsi Lokal & AI** (`/api/students/[id]/generate-descriptions`) di tab konsolidasi 4 TP & Catatan Akhir Guru Pembimbing serta panel **Jurnal Kegiatan Harian Murid**.
  - Menstandarkan seluruh unduhan **Word (`.doc`)** (`src/lib/word-export.ts` & `src/lib/module-generator.ts`) memakai **Arial Narrow 12pt**, Kop Surat tersemat offline (base64 data URI), TTD Digital, serta tombol `.doc` di semua dokumen cetak (`/api/reports/[studentId]/export-word`, `/api/reports/dudi-rubric/[dudiId]/export-word`, `/api/modules/[id]/export-word`).
  - Memperkaya indikator pada seluruh **25 preset 4-TP (8 jurusan)** menjadi **12 indikator per TP DUDI & 8 indikator per TP Guru**, disertai `/api/rubrics/sync-preset` aman (melewati TP yang sudah bernilai) dan **Accordion dropdown Per Mitra DUDI** di `Rubric Builder`.
  - Menambah **Portal Murid Terisolasi (`/murid`)** (NIS + PIN 6-digit, Jurnal Harian & Refleksi, Target TP, Nilai *read-only*, Modul tanpa kunci jawaban, manajemen PIN di modal `Lihat` murid, tautan `/murid` di beranda) serta **`Panduan.md`** dan menu/panel **Panduan Alur** (`/dashboard/guide` & `RoleGuidePanel.tsx`).
- **v2.1 (2026-12-14 — Terverifikasi `next build`, `tsc --noEmit` & E2E v2.1 PASS):**
  - **Fix Live Sync 12/8 & Stabilitas Server (`Jalankan-Web.cmd`):** Memperbaiki `/api/rubrics/sync-preset` agar sinkronisasi per-DUDI (`dudiId`) turut memperbarui TP Guru Pembimbing yang cocok (`dudiId: null`), serta memutakhirkan 8 TP live yang belum dinilai menjadi `12/8` indikator sementara 2 TP yang sudah dinilai tetap terlindungi utuh. Mengubah `Jalankan-Web.cmd` agar membangun ulang bila belum ada `.next\BUILD_ID` lalu menjalankan `next start` (mencegah tabrakan cache `ENOENT .next\server\pages\_document.js`).
  - **Tugas & Lembar Kerja Murid Panduan 2026 + Ekspor PDF/Word (`StudentTaskSubmission`):** Migrasi aditif `20261214133000_v21_student_task_submissions`; Tab 4 **Tugas & Lembar Kerja** di `/murid` (`JOB_SHEET` tertaut ke `learningObjectiveId` TP DUDI, `SELF_ASSESSMENT` B/S tanpa kunci `expectedAnswer`, `REFLECTION`, dan `PORTFOLIO_BUSINESS` alur bisnis & wirausaha TP 3–4); verifikasi & umpan balik Guru di `/dashboard/students/[id]` Tab 3; blokir hapus oleh murid setelah status `REVIEWED` (`409`); serta cetak **PDF A4** (`/murid/report`, `/reports/student-portfolio/[studentId]`) dan **Word `.doc`** (`/api/student-portal/export-word`, `/api/reports/student-portfolio/[studentId]/export-word`).
  - **Menu Admin Portal Murid & DUDI (`/dashboard/admin/portals`):** Direktori khusus `ADMIN` (diblokir `403` untuk guru reguler) untuk mengecek seluruh akun NIS + PIN Portal Murid dan Magic Link + PIN Portal DUDI dengan filter Guru, Kelas, Konsentrasi, DUDI, Status, & pencarian `q`, serta cetak **PDF Tabel Landscape / Kartu Akun Potong** (`/reports/admin-portals`) dan **Word `.doc`** (`/api/admin/portals/export-word`).
  - **Penyempurnaan 1:1 Word `.doc` (`src/lib/word-export.ts`):** Penambahan `@page WordSection1` + `<div class="WordSection1">`, `table-layout: fixed`, lebar atribut HTML eksplisit `width="655"`/`"950"` pada Kop Surat dan `height="54"` pada TTD Digital agar tidak meluber di Microsoft Word, serta penambahan catatan **Keterangan Resmi (Hal. 65/104/222)** di Rapor `.doc` dan tabel **Kriteria Penilaian & Rekomendasi Ketercapaian (Hal. 60/93)** di Rubrik DUDI `.doc`.
  - **Dokumentasi Teknis:** Menambahkan `Teknik Pembuatan.md` serta memperbarui `Panduan.md` & `RoleGuidePanel.tsx`.
  - **Domain URL Dinamis & Sidebar Accordion (`v2.1.1`):** Helper `src/lib/portal-url.ts` (`resolveRequestOriginFromHeaders`, `resolveEffectiveOrigin`, `buildFullPortalUrl`) + pengaturan opsional `portalBaseUrl` di **Pengaturan Sekolah** agar seluruh tautan Portal Murid (`/murid`) dan Magic Link DUDI (`/dudi/...`) otomatis mengikuti domain aktif (`x-forwarded-host`, `host`, `window.location.origin`) baik di UI, WhatsApp, Kartu PDF, maupun Word `.doc`; serta pengelompokan sidebar `TeacherShell.tsx` dengan **Dashboard** di posisi pertama diikuti grup dropdown *mutual-exclusion* (`Data & Penilaian PKL`, `Rubrik & Modul Ajar`, `Kelola Sekolah`, `Pengaturan & Bantuan`).
- **v2.2 (2026-12-14 — Profil & Upload Bukti Murid, Direktori Portal Guru, Bahasa Navbar, README, Lintas Perangkat & Docker):**
  - **Migrasi DB aditif (`20261214150000_v22_student_profile_and_uploads`):** `Student.{phone,email,avatarUrl,signatureUrl}` + `StudentTaskSubmission.{attachmentData,attachmentName,attachmentMime}`.
  - **Portal Murid Tab `6. Profil & TTD` & Upload Bukti Langsung:** Endpoint `/api/student-portal/profile` (foto profil, kontak, ganti PIN aman, & `SignaturePadField` TTD elektronik murid), kompresi foto klien otomatis & validasi anti-SVG (PNG/JPG/WEBP/GIF/PDF/DOC max 2 MB) di seluruh 4 jenis Tugas Panduan 2026, serta endpoint unduh lampiran terotentikasi `/api/student-portal/submissions/[id]/attachment` & `/api/students/[id]/submissions/[submissionId]/attachment`.
  - **Lampiran Halaman Baru & Rekap Jurnal Kondisional (PDF & Word `.doc`):** TTD elektronik Murid tercetak di blok pengesahan 3 pihak; bukti foto ditempatkan di halaman baru berjudul `Lampiran: Bukti Foto Kegiatan & Karya PKL`; bukti tautan/dokumen non-foto dicantumkan linknya di bagian tugas; dan `Lampiran: Rekap Jurnal Kegiatan Harian PKL` **tidak ditampilkan** bila `logbooks.length === 0`.
  - **Direktori Akun Portal Murid & DUDI untuk Guru Pembimbing (`/dashboard/portals`):** Guru dapat mengecek, menyalin, memfilter, mencetak PDF Tabel/Kartu (`/reports/portals`), dan mengunduh Word `.doc` (`/api/portals/export-word`) khusus murid & DUDI bimbingannya (`teacherId = teacher.id`), menggunakan komponen bersama `PortalDirectoryClient.tsx`, sementara `/api/admin/portals*` tetap eksklusif Admin (`403` bagi non-Admin).
  - **Bahasa Navbar Sederhana, `README.md`, `Jalankan-Web.cmd` Lintas Perangkat & Docker:** Label menu & grup sidebar disederhanakan ke bahasa Indonesia yang lugas; menambahkan `README.md`, `prisma/ensure-admin.mjs`, `.dockerignore`, `Dockerfile`, `docker-entrypoint.sh`, `docker-compose.yml`, serta memperbarui `Jalankan-Web.cmd` (auto-generate `.env` BOM-free, `npm install`, `prisma generate/migrate deploy`, admin awal bila kosong, `next build`, & deteksi IP LAN) dan `.env.example` (`COOKIE_SECURE="auto"`).
  - **Custom & Bulk PIN Portal Murid + Toggle Switch Bukti & Urutan Tugas Panduan 2026 (`v2.2.1`):**
    - Guru & Admin kini dapat menetapkan/menyamakan **PIN Portal Murid 6-digit** sejak awal pembuatan murid (Modal Tambah/Edit Murid, kolom Excel Impor/Ekspor + opsi `defaultPortalPin`, panel `Lihat -> Akses Portal`, inline edit di `PortalDirectoryClient`, dan aksi massal `POST /api/students/bulk-pin`), sementara murid tetap bisa mengubah PIN sendiri pada tab `6. Profil & TTD`.
    - Urutan pengerjaan tugas di Portal Murid (`/murid`), PDF A4 (`StudentPortfolioPrintClient`), dan Word `.doc` (`buildStudentPortfolioWordHtml`) diselaraskan dengan siklus **Pembelajaran Mendalam Panduan PKL SMK 2026**: `1. Asesmen Mandiri B/S (Memahami — kerjakan pertama)` -> `2. Job Sheet TP DUDI (Mengaplikasi)` -> `3. Jurnal Refleksi (Merefleksi)` -> `4. Alur Bisnis & Wirausaha (Tahap Akhir TP 3–4)`.
    - Seluruh 4 form Tugas & Lembar Kerja menggunakan **Toggle Switch** (`Upload File / Foto` ⇄ `Tautan URL`) yang membersihkan mode tidak aktif saat beralih, disertai kotak **Penjelasan Bukti yang Disertakan** spesifik untuk tiap jenis kegiatan/tugas.
  - **Grup Menu Database Induk Khusus Admin (`v2.3` — Migrasi `20261214231000_v23_admin_master_database`):**
    - Menambahkan model `MasterStudent`, `MasterTeacher`, `MasterDudi`, `MasterDudiAssignment` terpisah dari tabel operasional guru (`Student`, `Teacher`, `DudiPartner`) agar penghapusan/edit master tidak pernah merusak nilai, penempatan TRS, atau akun aktif yang sudah berjalan.
    - Menambahkan grup sidebar **Database** khusus `ADMIN` di `TeacherShell.tsx` (`Data Murid`, `Data Guru`, `Data Dudi`) beserta 17 endpoint `/api/admin/database/**` (terproteksi `requireAdminApi()`, filter lengkap, impor/ekspor `.xlsx`, tarik data existing, multi-plotting guru, pembuatan akun login langsung dari Data Guru, serta opsi sinkronisasi ke daftar aktif guru).
    - Menambahkan 4 endpoint picker/claim terisolasi (`/api/master/students*`, `/api/master/dudi*`) serta komponen `MasterStudentPickerModal.tsx` & `MasterDudiPickerModal.tsx` (**Ambil dari Database**) pada menu Guru Pembimbing (`Data Murid & Nilai` dan `Mitra DUDI & PIN`) plus selector cepat dari Database Guru pada `Kelola Sekolah -> Akun Guru & Rekap`.
  - **v2.4 (2026-12-14 — Pemisahan Admin ≠ Guru Pembimbing, Pencarian Guru Cepat, Reset Data Aman & Tata Letak Full-Width):**
    - **Pemisahan Tegas Role `ADMIN` (Administrator Sekolah) vs `TEACHER` (Guru Pembimbing):** Akun `ADMIN` tidak lagi muncul pada dropdown/pilihan/ekspor referensi/impor/claim Guru Pembimbing di seluruh modul (`/api/admin/database/**`, `/api/master/**`, `/api/students*`, `/api/dudi-partners*`, `/api/rubrics*`, `/api/modules`, `/api/dashboard`, `/api/admin/portals`, `/api/config`), dan `POST /api/admin/database/teachers/sync-live` mengecualikan akun `ADMIN`. Setiap percobaan menargetkan plotting/kepemilikan ke akun `ADMIN` ditolak (`400`) di server. Label sidebar menjadi `Administrator Sekolah`, tabel akun menampilkan `Administrator`, dan menu `Pengaturan KKM` memisahkan `Standar Default Sekolah` dari akun guru bimbingan.
    - **Pencarian Guru Pembimbing pada Database Master (`src/components/TeacherSearchPicker.tsx`):** `TeacherSingleSearchPicker` (bisa langsung diketik nama/email/NIP + lepas plotting cepat) menggantikan `<select>` biasa di Modal Tambah/Edit Murid Master & Bulk Plot Murid; `TeacherMultiSearchPicker` (cari -> `+ Tambah` -> chip terpilih yang dapat dihapus satuan/`×`) menggantikan dinding checkbox pada Modal Tambah/Edit DUDI Master & Bulk Plot Multi-Guru DUDI.
    - **Tombol Hapus Data / Reset Data Aman di `Pengaturan Sistem` (`/dashboard/admin/system-settings` & `/api/admin/system-settings/reset-data`, helper `src/lib/reset-school-data.ts`):** Menyediakan pratinjau jumlah record + modal konfirmasi 2 langkah (wajib verifikasi Password Admin + ketik `HAPUS DATA` + pilih cakupan apakah termasuk Database Master / akun guru non-Admin). Transaksi atomik menghapus data PKL untuk memulai tahun ajaran baru sambil **selalu mempertahankan** seluruh akun `ADMIN`, `AssessmentConfig` milik Admin, dan seluruh baris `SystemSetting` (identitas sekolah, logo, kop surat, default KKM, URL portal, AI Gemini key).
    - **Pemanfaatan Ruang Penuh Semua Menu:** `TeacherShell.tsx` menambahkan padding seragam pada `<main>` (`w-full p-4 sm:p-6 lg:p-7`), menghilangkan kontainer sempit `max-w-3xl`/`max-w-4xl`/`max-w-7xl` di halaman dashboard (`system-settings`, `settings`, `students/[id]` Tab 3, `database/*`, `PortalDirectoryClient`) dengan grid 2 kolom desktop seimbang (`xl:grid-cols-12`), serta melebarkan kontainer portal `/murid`, `/dudi/[accessToken]`, dan `/`.
  - **v2.5 (2026-12-15 — Mode Mobile Responsif, Bottom Navigation Bar per Role & Desain Minimalis Flat + Morph):**
    - **Sistem Desain Flat Minimalis & Animasi Morph (`src/app/globals.css`, `src/app/layout.tsx`):** Menambahkan `viewportFit: "cover"`, `overflow-x: clip` (anti horizontal scroll di HP), permukaan flat biru–hijau–putih yang ringan tanpa shadow berat / `background-attachment: fixed` di mobile, serta kelas animasi morph (`morph-view`, `morph-card`, `morph-btn`, `morph-pill`, `morph-pill-active`, `morph-accordion`, `morph-sheet`, `morph-orb`) lengkap dengan guard `@media (prefers-reduced-motion: reduce)` sambil tetap menjaga border input `1.5px solid #7ea6b5` dan blok `@media print` tetap utuh.
    - **Bottom Navigation Bar & Bottom Morph Sheet Mobile (`src/components/MobileBottomNav.tsx`):**
      - **Admin (`TeacherShell.tsx`):** `Beranda`, `Guru`, `Database` (dengan sub-strip mobile `Data Murid | Data Guru | Data Dudi`), `Portal`, dan `Menu` (membuka `MobileMorphSheet` berisi semua menu & Keluar).
      - **Guru Pembimbing (`TeacherShell.tsx`):** `Beranda`, `Murid`, `DUDI`, `Rubrik`, dan `Menu` (membuka `MobileMorphSheet` ke Modul Ajar, Portal Murid & DUDI, KKM, Profil, Panduan, & Keluar).
      - **Murid (`/murid`):** `Ringkas`, `Nilai`, `Tugas`, `Jurnal`, dan `Lainnya` (membuka `MobileMorphSheet` ke Modul & Job Sheet, Profil & TTD, Cetak PDF, Unduh `.doc`, & Keluar).
      - **Instruktur DUDI (`/dudi/[accessToken]` & `assess/[placementId]`):** Daftar murid dilengkapi `Murid | Belum | BK | Panduan | Kunci`; halaman penilaian `assess` dilengkapi **Flat Morph Action Dock** (baris pintasan cepat `TP 1 | TP 2 | Catatan` di atas + tombol Kembali, Skor Live, dan `Simpan T{n}`).
  - **v2.6 (2026-12-15 — QR Code Offline Otomatis Magic Link DUDI & Kartu Portal):**
    - Menambahkan paket pure-JS `qrcode` + `@types/qrcode` dan modul bersama `src/lib/qr.ts` (`generateQrDataUrl`) yang menghasilkan **PNG QR Code secara 100% offline/lokal** (tanpa memanggil layanan QR eksternal agar token rahasia Magic Link tidak bocor).
    - **Cetak Kartu Potong & PDF A4 (`AdminPortalsPrintClient.tsx`):** Setiap kartu **Portal Instruktur DUDI** kini otomatis menampilkan QR Code `21mm×21mm` berlabel *Scan Magic Link* tepat di sebelah tautan & PIN 6-digit, kartu **Portal Murid** menampilkan QR `17mm×17mm` (*Scan Portal*), dan mode **Tabel Rekap Landscape** menampilkan kolom `QR Akses` (`17mm×17mm`). QR otomatis regenerasi saat input `Domain:` diubah dan dapat di-toggle lewat kotak centang `QR Code`.
    - **Ekspor Word `.doc` (`src/lib/word-export.ts` & `/api/{admin/portals,portals}/export-word`):** `buildAdminPortalsWordHtml` kini menyematkan gambar PNG QR Code `base64` langsung (offline-safe untuk MS Word) baik pada **Tabel Rekap Landscape** (kolom `QR Akses`) maupun mode **Kartu Potong 2-Kolom** (`mode=cards&qr=1`), mengikuti domain aktif & toggle `QR Code`.
  - **Catatan Pemeliharaan & Invarian v2.1–v2.6:** Jangan pernah mengubah atau menghapus pemisahan `role === "TEACHER"` vs `ADMIN`, validasi 2-langkah password + frasa `HAPUS DATA` & proteksi akun `ADMIN` + `SystemSetting` pada `executeSchoolDataReset()`, generasi QR lokal/offline di `src/lib/qr.ts` (jangan ganti ke API QR pihak ketiga), aturan `safe-bottom` + `pb-24`/`pb-48` agar bottom nav mobile tidak menutup tombol/formulir, border input `1.5px` di luar `@layer base`, `expectedAnswer` stripping di `/api/student-portal/me`, guard `403` di `/api/admin/portals*` dan `/api/admin/database/**`, isolasi `teacherId` di `/api/portals*` dan `/api/master/*`, proteksi `REVIEWED` di `DELETE/PUT /api/student-portal/submissions*`, validasi anti-SVG di `isSafeAttachmentDataUri`, dan jangan mencampur `next dev` & `next start` dalam satu `.next` yang sama.
