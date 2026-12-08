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
  - Library inti: `exceljs`, `bcryptjs`, `zod`, `lucide-react`
- **Shell Lokal Windows:** Windows PowerShell 5.1 → gunakan `npm.cmd` / `npx.cmd` dan pemisah `;` (bukan `&&`/`||`).
- **Repositori GitHub:** `https://github.com/01dell18-gif/18-App-Guru-Instruktur-PKL.git` (branch `main`). **Aturan pengguna:** selalu `git push origin main` setiap selesai update & verifikasi.
- **Port Server Lokal:** `http://localhost:3000` (`npx.cmd next start -p 3000`).

---

## 2. Daftar HAL YANG **TIDAK BOLEH DIHAPUS / DIRUSAK**

1. **Database Produksi Lokal (`prisma/dev.db`) — DATA ASLI SEKOLAH:**
   - **DILARANG** menjalankan `prisma migrate reset`, `prisma db push --force-reset`, menghapus `prisma/dev.db`, atau menjalankan `prisma/seed.ts` yang menimpa data asli.
   - Seluruh perubahan skema DB **wajib aditif** (tambah tabel baru / kolom nullable / kolom dengan default), didahului **backup** `prisma/dev.db` terlebih dahulu, dan selalu dicatat migrasi SQL-nya di `prisma/migrations/`.
   - Pengujian otomatis (E2E) **wajib** menggunakan akun guru sementara (`@test.local`) yang dihapus bersih pada blok `finally`, lalu memverifikasi jumlah baris asli (`teachers, students, dudis, rubrics, placements, assessments`) tidak berubah.

2. **Kebijakan RBAC & Tanpa Portal Murid:**
   - **DILARANG** membuat portal login atau akun murid (sesuai spesifikasi `prompt.md` & Panduan PKL 2026; logbook/jobsheet murid ditelaah di luar sistem).
   - 3 peran resmi saja: `ADMIN` (akses penuh lintas guru + kelola guru + menu *API Key AI*), `TEACHER` (terisolasi ketat hanya data miliknya), dan `INSTRUCTOR` DUDI (akses tanpa akun lewat **Magic Link + PIN 6-digit** terenkripsi).
   - Isolasi lintas guru (`TEACHER` A tidak boleh membaca/mengedit/mencetak data `TEACHER` B → `403`/`404`).
   - Portal DUDI wajib menolak (`403`/`401`) bila akun `Teacher` pemiliknya berstatus `isActive: false`.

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
| **Skema DB & Migrasi** | `prisma/schema.prisma`, `prisma/migrations/*` | Model `Teacher`, `Student`, `DudiPartner`, `Placement`, `AssessmentConfig`, `LearningObjective`, `Indicator`, `Assessment`, `AssessmentDetail`, `AttendanceAndFinalNote`, `AuditLog`, `SystemSetting`, `TeachingModule` |
| **Auth, RBAC & Enkripsi** | `src/lib/auth.ts`, `src/lib/rate-limit.ts`, `src/lib/audit.ts` | Sesi HMAC cookie, bcrypt, enkripsi AES-256-GCM (PIN DUDI & API Key AI), kunci password menu AI |
| **Scoring & Konsolidasi** | `src/lib/scoring.ts`, `src/lib/consolidation.ts` | Kalkulasi rasio eksak `0/1`, pembulatan akhir, predikat, deskripsi otomatis, TRS multi-DUDI, `normalizeConcentrationKey()` |
| **Template Rubrik (28 Preset)** | `src/lib/presets.ts`, `src/lib/dkv-presets.ts`, `src/lib/presets-bisman.ts`, `src/lib/presets-tekfar.ts`, `src/lib/concentrations.ts` | 25 preset bidang DUDI (`2 TP DUDI + 2 TP Guru`, bobot `3.5×2 : 1.5×2`) untuk 8 jurusan + 3 preset referensi |
| **Branding & Kop Surat** | `src/lib/branding.ts`, `src/lib/branding-server.ts`, `src/components/BrandImages.tsx`, `public/branding/*` | Normalisasi link Google Drive, validasi anti-XSS, fallback lokal offline, `BrandLogo` & `PrintLetterhead` |
| **AI Gemini & Modul Ajar** | `src/lib/ai-config.ts`, `src/lib/module-generator.ts`, `src/lib/module-types.ts` | Baca/simpan API Key terenkripsi, deteksi model kompatibel, test koneksi, generator modul lokal & Gemini AI, ekspor Word `.doc` |
| **Impor / Ekspor Excel** | `src/lib/spreadsheet.ts`, `src/app/api/{students,dudi-partners}/{export,import,bulk-delete}/route.ts` | Template `.xlsx`, impor `.xlsx`/HTML `.xls`/CSV, tolak BIFF8 `.xls` lama dengan panduan, guard formula-injection |
| **Halaman Dashboard** | `src/app/dashboard/{page,students,dudi,rubrics,modules,settings,admin}` | Dashboard, Murid & Nilai (Grid/Tabel + modal Lihat), Mitra DUDI, Rubric Builder, Generator Modul, Pengaturan KKM, Admin, API Key AI |
| **Halaman Cetak PDF A4** | `src/app/reports/{[studentId],dudi-rubric/[dudiId],module/[id]}/page.tsx` | Rapor Nilai Akhir / Observasi / Rekap Tugas, Cetak TP per DUDI (3 mode), Cetak Modul Ajar A4 (semua berkop surat) |
| **Portal Instruktur DUDI** | `src/app/dudi/[accessToken]/*` | Gate PIN 6-digit + penilaian biner ramah HP (tanpa akun) |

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
