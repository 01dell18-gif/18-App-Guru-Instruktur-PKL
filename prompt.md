# PERAN & TUJUAN PROYEK
Bertindaklah sebagai Principal Full-Stack Web Developer dan EdTech Architect. Bangun sebuah aplikasi web produksi bernama **SIM-Nilai PKL SMK** — aplikasi penilaian Praktik Kerja Lapangan (PKL) **khusus untuk Guru Pembimbing PKL dan Instruktur Dunia Kerja (DUDI)** yang 100% selaras dengan `Panduan Mata Pelajaran Praktik Kerja Lapangan SMK_Revisi_27_8_2026 (1).pdf` yang tersedia di workspace ini.

# BATASAN RUANG LINGKUP (STRICT SCOPE)
1. **TANPA PORTAL MURID**: Murid TIDAK memiliki akun/login. Bukti belajar murid (logbook fisik, jobsheet, laporan, presentasi) ditelaah di luar sistem; aplikasi ini berfokus penuh pada pembuatan rubrik, input penilaian kolaboratif Guru & Instruktur DUDI, konsolidasi nilai, dan pencetakan Daftar Nilai Akhir PKL.
2. **EFISIENSI BACA PDF (PENTING)**: File PDF di workspace berjumlah 230 halaman. JANGAN membaca seluruh file sekaligus. Gunakan referensi halaman berikut saja bila perlu memverifikasi format atau mengambil data preset:
   - Pembagian kewenangan penilai & rumus skor 0/1: Hal. 47, 58–65 (PDF hal. 53, 64–71).
   - Format Lembar Observasi & Daftar Nilai Akhir + Rekap Ketidakhadiran (S/I/A): Hal. 98–99, 103–104 (PDF hal. 104–105, 109–110).
   - Opsi pembobotan nilai: Hal. 222 (PDF hal. 228).
   - Variasi batas KKM & predikat: Hal. 95 (PDF hal. 101) & Hal. 192 (PDF hal. 198).
   - Ambil **2 preset template rubrik lengkap** untuk *seed data*: (1) Konsentrasi Farmasi (Hal. 58–62) dan (2) Konsentrasi Teknik Sepeda Motor (Hal. 90–97).

# TECH STACK WAJIB (ZERO-CONFIG LOCAL & PRODUCTION READY)
- **Framework**: Next.js (App Router) + TypeScript
- **Styling & UI**: Tailwind CSS + Lucide Icons (desain bersih, profesional, kontras tinggi, *Mobile-First* khusus tampilan Instruktur DUDI).
- **Database & ORM**: SQLite + Prisma ORM (agar langsung berjalan lokal tanpa setup server DB, namun tetap relasional penuh dan siap migrasi ke PostgreSQL).
- **Autentikasi**:
  - **Guru Pembimbing**: Login standar (Email + Password, hashed dengan `bcryptjs`, session cookie HTTP-only).
  - **Instruktur DUDI (Minim Friksi)**: Akses via **Magic Link URL unik per penempatan/DUDI** (`/dudi/[accessToken]`) yang dilindungi verifikasi **6-Digit PIN** (dibuat oleh Guru). Instruktur langsung masuk ke daftar murid binaan di DUDI tersebut tanpa registrasi akun.
- **Export Dokumen**:
  - **PDF Daftar Nilai Akhir PKL**: Gunakan halaman khusus print-ready dengan CSS `@media print` (ukuran A4, rapi, tanpa terpotong antar-halaman, tombol "Cetak / Simpan PDF") sesuai tata letak resmi Hal. 65 & 103–104 lengkap dengan blok tanda tangan Guru Pembimbing & Instruktur DUDI.
  - **Excel / CSV**: Gunakan library ringan (seperti `xlsx` atau generator CSV UTF-8 BOM) untuk mengunduh rekap nilai seluruh murid siap salin ke e-Rapor SMK.

# ARSITEKTUR DATABASE (PRISMA SCHEMA)
Rancang skema relasional yang mendukung **Training Rotation System (TRS / 1 murid bisa menjalani PKL di lebih dari 1 DUDI)** dengan entitas inti berikut:
1. `Teacher` (id, name, nip, email, passwordHash)
2. `Student` (id, nis, name, className, concentration, programKeahlian, teacherId)
3. `DudiPartner` (id, name, address, instructorName, instructorContact, accessToken [unique], pinCode)
4. `Placement` (id, studentId, dudiId, jobTitle, startDate, endDate, status) — *Relasi many-to-one ke Student & DudiPartner untuk mendukung rotasi TRS*.
5. `AssessmentConfig` (id, teacherId, minPassingScore [default: 70], predicateMode [`KOMPETEN_BK` | `PREDIKAT_4_LEVEL`], aggregationMode [`AVERAGE` | `WEIGHTED`])
6. `LearningObjective` (id, dudiId / templateGroup, title, assessorRole [`INSTRUCTOR` | `TEACHER`], weight [default: 1], orderIndex)
7. `Indicator` (id, learningObjectiveId, description, orderIndex)
8. `Assessment` (id, placementId, learningObjectiveId, taskNumber [1..n], assessedAt, score [0..100], predicate, notes, followUpRecommendation, assessedByRole)
9. `AssessmentDetail` (id, assessmentId, indicatorId, value [0 | 1])
10. `AttendanceAndFinalNote` (id, studentId, sickDays, permitDays, absentDays, teacherFinalNote, instructorFinalNote, customDescriptionsJson)

# SPESIFIKASI FUNGSIONAL & ATURAN BISNIS (BUSINESS RULES)
1. **Isolasi Kewenangan Penilai (RBAC)**:
   - Instruktur DUDI HANYA dapat melihat murid di DUDI miliknya dan HANYA bisa menilai TP dengan `assessorRole = INSTRUCTOR`.
   - Guru Pembimbing mengelola data master, menyusun/memilih TP, menilai TP dengan `assessorRole = TEACHER` (Disiplin/Logbook & Presentasi Alur Bisnis), menginput rekap S/I/A, dan memfinalisasi rapor.
2. **Rubric Builder Dinamis**:
   - Guru dapat membuat TP & indikator baru untuk jurusan apa pun, mengedit bobot TP, atau mengklik tombol **"Muat Template dari Panduan 2026"** (Farmasi / Teknik Sepeda Motor).
3. **Penilaian Multi-Penugasan & Kalkulasi Real-Time**:
   - Instruktur DUDI dapat menambahkan `Tugas 1`, `Tugas 2`, ..., `Tugas n` untuk TP yang sama pada seorang murid.
   - Tampilan form DUDI harus ramah layar HP: setiap indikator berupa kartu/baris dengan tombol toggle besar `Ya (1)` / `Tidak (0)`.
   - Rumus otomatis per tugas: `Skor = (Jumlah Indikator bernilai 1 / Total Indikator) * 100` (dibulatkan 1 desimal atau bilangan bulat konsisten).
   - Nilai akhir satu TP = rerata dari seluruh `Tugas 1..n` pada TP tersebut.
4. **Predikat & Pemicu Tindak Lanjut Otomatis**:
   - Mode `KOMPETEN_BK`: `91-100`, `81-90`, `70-80` (atau `>= minPassingScore`) = **Kompeten**; `< minPassingScore` = **Belum Kompeten**.
   - Mode `PREDIKAT_4_LEVEL`: `91-100` Sangat Baik, `81-90` Baik, `70-80` Cukup, `< 70` Perlu Bimbingan.
   - Setiap kali nilai `< minPassingScore`, sistem wajib menampilkan badge peringatan merah **"Perlu Tindak Lanjut / Pendampingan"** di dashboard Guru & Instruktur beserta teks saran tindak lanjut otomatis yang bisa diedit.
5. **Konsolidasi TRS & Generator Deskripsi Otomatis**:
   - Pada halaman **Daftar Nilai Akhir PKL per Murid**, gabungkan seluruh TP dari semua `Placement` milik murid tersebut (jika rotasi TRS) beserta TP dari Guru Pembimbing.
   - Hitung Nilai Akhir sesuai `aggregationMode` (`AVERAGE` atau `WEIGHTED`).
   - **Aturan Edge Case Auto-Deskripsi**: Untuk setiap TP, sistem otomatis menyusun draf deskripsi berdasarkan **penugasan terakhir (taskNumber terbesar)** dengan pola resmi Panduan Hal. 98: *"Murid sudah menguasai kompetensi sesuai harapan dalam [ringkasan indikator skor 1], namun masih perlu ditingkatkan dalam hal [ringkasan indikator skor 0]."* Jika semua indikator bernilai 1, tampilkan kalimat penguasaan penuh. Guru tetap dapat mengedit teks deskripsi final sebelum dicetak.
6. **Dashboard Ringkas Guru Pembimbing**:
   - Menampilkan progres penilaian per murid (% TP DUDI selesai, % TP Guru selesai), daftar murid berstatus **Belum Kompeten**, dan tombol cepat salin Link + PIN untuk dikirim via WhatsApp ke Instruktur DUDI.

# PROTOKOL EKSEKUSI BERTAHAP (WAJIB DIIKUTI)
Laksanakan pengerjaan secara sistematis dalam 5 tahap berikut:
- **Tahap 1 (Perencanaan)**: Tulis `IMPLEMENTATION_PLAN.md` singkat yang merangkum struktur folder, skema Prisma, dan rute halaman.
- **Tahap 2 (Database & Seed Data)**: Buat `prisma/schema.prisma`, jalankan migrasi SQLite, dan buat `prisma/seed.ts` berisi 1 akun Guru demo (`guru@smk.sch.id` / `guru123`), 2 DUDI demo lengkap dengan PIN (`123456`), 3 murid (salah satunya memiliki 2 penempatan rotasi TRS untuk menguji konsolidasi), serta 2 preset rubrik dari PDF (Farmasi & Teknik Sepeda Motor) lengkap dengan contoh nilai Tugas 1 & Tugas 2.
- **Tahap 3 (Backend & API)**: Implementasikan seluruh Route Handlers / Server Actions dengan validasi input, proteksi sesi Guru, dan validasi Token + PIN DUDI.
- **Tahap 4 (Frontend & Export)**: Bangun antarmuka Dashboard Guru, Rubric Builder, Form Penilaian Mobile-First DUDI, Form Penilaian & Absensi Guru, halaman Pratinjau & Cetak PDF A4 Daftar Nilai Akhir PKL, serta tombol Unduh Excel/CSV.
- **Tahap 5 (Verifikasi Mandiri / Self-Testing)**:
  1. Jalankan `npm run build` dan pastikan 0 error TypeScript/ESLint.
  2. Jalankan aplikasi di server lokal dan uji seluruh alur kritis: login Guru, salin link + login PIN Instruktur DUDI, input nilai Tugas 1 & 2, cek pemicu status `< 70` (Belum Kompeten), cek konsolidasi 2 DUDI (TRS) pada Daftar Nilai Akhir, cek Auto-Deskripsi, dan uji fungsi Cetak PDF & Download Excel.
  3. Di akhir laporan, tampilkan kredensial login demo (Guru & Link+PIN DUDI) serta ringkasan hasil verifikasi.