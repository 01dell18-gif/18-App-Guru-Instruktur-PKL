# IMPLEMENTATION PLAN — SIM-Nilai PKL SMK

**Referensi Resmi**: `Panduan Mata Pelajaran Praktik Kerja Lapangan SMK_Revisi_27_8_2026 (1).pdf` (Hal. 47, 58–65, 90–99, 103–104, 192, 222)  
**Batasan Ruang Lingkup**: Khusus **Guru Pembimbing PKL** dan **Instruktur Dunia Kerja (DUDI)**. Tanpa portal/login murid.

---

## 1. Ringkasan Tech Stack

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript (strict)
- **Styling & UI**: Tailwind CSS v4 + `lucide-react` + `Plus Jakarta Sans` (tabular numerals untuk skor, NIS, PIN)
- **Database & ORM**: SQLite (`prisma/dev.db`) + Prisma ORM v6 (relasional penuh, siap migrasi ke PostgreSQL)
- **Validasi**: `zod` untuk semua payload API
- **Autentikasi & Keamanan**:
  - **Guru**: Email + Password (`bcryptjs` hash), sesi HTTP-only cookie bertanda tangan HMAC-SHA256 (`sim_pkl_teacher_session`).
  - **Instruktur DUDI**: Magic Link (`/dudi/[accessToken]`) + verifikasi PIN 6-digit (`crypto.timingSafeEqual`), proteksi rate-limit/lockout (5 percobaan salah → kunci 5 menit), sesi HTTP-only cookie terpisah (`sim_pkl_dudi_session`).
- **Export Dokumen**:
  - **PDF A4 (Print-Ready)**: Halaman `/reports/[studentId]` dengan CSS `@media print` sesuai tata letak **Daftar Nilai Akhir PKL** (Hal. 65 & 103–104) serta mode **Lembar Observasi PKL** (Hal. 98–99) lengkap dengan blok tanda tangan.
  - **Excel (.xlsx) & CSV (UTF-8 BOM)**: Generator `exceljs` dan CSV siap salin ke e-Rapor SMK di `/api/export/excel` dan `/api/export/csv`.

---

## 2. Struktur Folder

```text
.
├── IMPLEMENTATION_PLAN.md
├── package.json
├── next.config.ts
├── tsconfig.json
├── prisma/
│   ├── schema.prisma          # 10 entitas relasional + dukungan TRS
│   ├── seed.ts                # Guru demo, DUDI demo (PIN 123456), 3 murid (1 TRS), 2 preset PDF
│   └── presets.ts             # Data preset rubrik verbatim Farmasi (Hal. 58-63) & TSM (Hal. 90-97)
└── src/
    ├── lib/
    │   ├── prisma.ts          # Singleton PrismaClient
    │   ├── presets.ts         # Data preset rubrik verbatim Farmasi (Hal. 58-63) & TSM (Hal. 90-97)
    │   ├── auth.ts            # Session signing/verification, bcrypt, PIN lockout, RBAC guards
    │   ├── scoring.ts         # Rumus skor 0/1, rerata TP, predikat, tindak lanjut, auto-deskripsi Hal. 98
    │   ├── consolidation.ts   # Konsolidasi nilai TRS lintas penempatan DUDI + TP Guru
    │   ├── validation.ts      # Skema Zod
    │   └── format.ts          # Format tanggal Indonesia, nomor, link WhatsApp
    ├── components/
    │   ├── TeacherShell.tsx   # Navigasi sidebar/topbar dashboard Guru
    │   ├── StatusBadge.tsx    # Badge Kompeten / Belum Kompeten / Perlu Tindak Lanjut
    │   └── PrintToolbar.tsx   # Toolbar cetak A4 & pilih tampilan (Daftar Nilai / Lembar Observasi)
    └── app/
        ├── layout.tsx
        ├── globals.css        # Design tokens + aturan @media print A4
        ├── page.tsx           # Landing ringkas / redirect sesuai sesi
        ├── login/page.tsx     # Login Guru Pembimbing
        ├── dashboard/
        │   ├── layout.tsx     # Guard sesi Guru
        │   ├── page.tsx       # Dashboard ringkas progres, murid BK, salin Link+PIN WA
        │   ├── students/
        │   │   ├── page.tsx   # CRUD Murid & Penempatan DUDI (termasuk multi-rotasi TRS)
        │   │   └── [id]/page.tsx # Penilaian TP Guru, rekap S/I/A, catatan akhir, edit deskripsi
        │   ├── dudi/page.tsx  # CRUD DUDI Mitra, regenerasi token/PIN, salin pesan WA
        │   ├── rubrics/page.tsx # Rubric Builder Dinamis + Muat Template Panduan 2026
        │   └── settings/page.tsx # Pengaturan KKM, Mode Predikat, Mode Agregasi (AVERAGE/WEIGHTED)
        ├── reports/
        │   └── [studentId]/page.tsx # Pratinjau & Cetak PDF A4 Daftar Nilai Akhir + Lembar Observasi
        ├── dudi/
        │   └── [accessToken]/
        │       ├── page.tsx   # Gerbang PIN 6-digit & daftar murid binaan (Mobile-First)
        │       └── assess/[placementId]/page.tsx # Form toggle Ya(1)/Tidak(0) & multi-tugas 1..n
        └── api/
            ├── auth/{login,logout,me}/route.ts
            ├── config/route.ts
            ├── dashboard/route.ts
            ├── students/{route.ts,[id]/route.ts,[id]/attendance/route.ts,[id]/consolidation/route.ts}
            ├── placements/{route.ts,[id]/route.ts}
            ├── dudi-partners/{route.ts,[id]/route.ts,[id]/regenerate/route.ts}
            ├── rubrics/{route.ts,[id]/route.ts,load-preset/route.ts}
            ├── teacher-assessments/{route.ts,[id]/route.ts}
            ├── dudi/[accessToken]/{info,verify-pin,logout,students,assessments,assessments/[id],final-note}/route.ts
            └── export/{excel,csv}/route.ts
```

---

## 3. Skema Database (Prisma / SQLite)

10 entitas inti sesuai `prompt.md`:
1. `Teacher` — Akun Guru Pembimbing (`email`, `passwordHash`, `name`, `nip`, `schoolName`).
2. `Student` — Data murid (`nis`, `name`, `className`, `concentration`, `programKeahlian`, `teacherId`).
3. `DudiPartner` — Mitra DUDI (`teacherId`, `name`, `address`, `instructorName`, `instructorContact`, `concentration`, `accessToken` [unique], `pinCode`, `failedPinAttempts`, `pinLockedUntil`).
4. `Placement` — Relasi *many-to-one* ke `Student` & `DudiPartner` (`jobTitle`, `startDate`, `endDate`, `status`, `rotationOrder`) untuk mendukung **Training Rotation System (TRS)**.
5. `AssessmentConfig` — Konfigurasi per Guru (`minPassingScore` default `70`, `predicateMode`: `KOMPETEN_BK | PREDIKAT_4_LEVEL`, `aggregationMode`: `AVERAGE | WEIGHTED`, `roundingMode`: `ONE_DECIMAL | INTEGER`, `academicYear`, `cityName`).
6. `LearningObjective` — Tujuan Pembelajaran (`teacherId`, `dudiId?`, `templateGroup?`, `concentration?`, `title`, `description?`, `assessorRole`: `INSTRUCTOR | TEACHER`, `weight` default `1`, `orderIndex`).
7. `Indicator` — Indikator/sub-indikator observasi (`learningObjectiveId`, `category?`, `description`, `orderIndex`).
8. `Assessment` — Rekaman penilaian per tugas (`studentId`, `placementId?`, `learningObjectiveId`, `taskNumber` `1..n`, `assessedAt`, `score`, `predicate`, `notes`, `followUpRecommendation`, `assessedByRole`).
9. `AssessmentDetail` — Skor biner per indikator (`assessmentId`, `indicatorId`, `value`: `0 | 1`, `note?`).
10. `AttendanceAndFinalNote` — Rekap ketidakhadiran (`sickDays`, `permitDays`, `absentDays`), `teacherFinalNote`, `instructorFinalNote`, dan `customDescriptionsJson` per murid.

---

## 4. Rute Halaman & Hak Akses

| Rute | Aktor | Fungsi Utama |
|---|---|---|
| `/` | Publik | Halaman pengantar ringkas + tombol masuk Guru / panduan link DUDI |
| `/login` | Publik | Login Guru Pembimbing (Email + Password) |
| `/dashboard` | Guru | Ringkasan KPI, progres % TP DUDI & Guru, peringatan murid `< KKM`, salin Link+PIN WA, tombol unduh Excel/CSV |
| `/dashboard/students` | Guru | Kelola murid & penempatan DUDI (tambah rotasi TRS) |
| `/dashboard/students/[id]` | Guru | Nilai TP Guru (Tugas `1..n`), input S/I/A, catatan akhir, preview konsolidasi & edit deskripsi final |
| `/dashboard/dudi` | Guru | Kelola DUDI mitra, regenerasi Magic Link / PIN, salin template pesan WhatsApp |
| `/dashboard/rubrics` | Guru | Rubric Builder (CRUD TP, indikator, kategori, bobot) + Muat Template Panduan 2026 (Farmasi / TSM) |
| `/dashboard/settings` | Guru | Atur KKM (70/75/kustom), mode predikat, mode agregasi (`AVERAGE` / `WEIGHTED`), pembulatan, metadata sekolah |
| `/reports/[studentId]` | Guru | Pratinjau & Cetak PDF A4 **Daftar Nilai Akhir PKL** (Hal. 65 & 103–104) & **Lembar Observasi PKL** (Hal. 98–99) |
| `/dudi/[accessToken]` | Instruktur DUDI | Verifikasi PIN 6-digit → daftar murid binaan di DUDI tersebut (Mobile-First) |
| `/dudi/[accessToken]/assess/[placementId]` | Instruktur DUDI | Input penilaian TP khusus `INSTRUCTOR`, tombol toggle besar `Ya (1)` / `Tidak (0)`, multi-tugas `1..n`, catatan instruktur |

---

## 5. Rencana Seed Data Demo

- **Guru Demo**: `guru@smk.sch.id` / `guru123` (`Budi Santoso, S.Pd., M.Pd.`, NIP `198205142009031004`).
- **DUDI Demo** (semua menggunakan PIN `123456` untuk uji cepat):
  1. **Apotek Saras Farma** (`/dudi/apotek-saras-farma-2026`) — Farmasi (TP verbatim Hal. 58–59: 20 indikator *Pelayanan Resep* + TP *Administrasi Farmasi*).
  2. **Bengkel Mitra Utama Motor** (`/dudi/bengkel-mitra-motor-2026`) — Teknik Sepeda Motor (TP verbatim Hal. 90–92: 19 indikator *Pemeriksaan & Penggantian Sederhana Komponen Sepeda Motor* + TP *Pengelolaan Bengkel*).
  3. **Klinik Medika Nusantara** (`/dudi/klinik-medika-nusantara-2026`) — Mitra rotasi TRS Farmasi (TP *Swamedikasi* & *Bentuk Sediaan Obat & Farmakologi Dasar* agar skenario rotasi 2 DUDI berada dalam konsentrasi keahlian yang realistis).
- **3 Murid Demo**:
  1. **Ananda Putri Lestari** (XII Farmasi 1) — 1 penempatan (*Apotek Saras Farma*), nilai **Kompeten** (Tugas 1 & 2 terisi).
  2. **Nadia Kusuma Dewi** (XII Farmasi 1) — **2 penempatan TRS** (*Apotek Saras Farma* + *Klinik Medika Nusantara*), menguji konsolidasi lintas DUDI & pembobotan.
  3. **Rizky Pratama Putra** (XII TSM 1) — 1 penempatan (*Bengkel Mitra Utama Motor*), nilai **Belum Kompeten (`< 70`)** pada Tugas 1 & 2 untuk memicu peringatan tindak lanjut otomatis.
