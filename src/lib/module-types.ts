import { z } from "zod";

/**
 * 8 Dimensi Profil Lulusan resmi Kerangka Pembelajaran Mendalam (Panduan PKL SMK Revisi 27/8/2026).
 */
export const PROFIL_LULUSAN_OPTIONS = [
  "Keimanan dan Ketakwaan terhadap Tuhan YME",
  "Kewargaan",
  "Penalaran Kritis",
  "Kreativitas",
  "Kolaborasi",
  "Kemandirian",
  "Kesehatan",
  "Komunikasi",
] as const;

export const selfAssessmentItemSchema = z.object({
  category: z.string().trim().max(120).optional().default(""),
  statement: z.string().trim().min(3).max(400),
  expectedAnswer: z.enum(["Benar", "Salah"]).optional().default("Benar"),
});

export const jobSheetStepSchema = z.object({
  title: z.string().trim().min(2).max(160),
  instruction: z.string().trim().min(3).max(500),
});

export const monthlyPhaseSchema = z.object({
  bulanKe: z.string().trim().min(2).max(80),
  fokusTahap: z.string().trim().min(3).max(200),
  keterkaitanTp: z.string().trim().max(500).optional().default(""),
  kegiatanUtama: z.string().trim().min(5).max(700),
  targetBukti: z.string().trim().max(400).optional().default(""),
});

export const moduleObjectiveSnapshotSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(3).max(400),
  assessorRole: z.enum(["INSTRUCTOR", "TEACHER"]),
  weight: z.number().min(0.1).max(100).default(1),
  defaultFollowUp: z.string().trim().max(600).optional().default(""),
  indicators: z.array(
    z.object({
      category: z.string().trim().max(120).optional().nullable(),
      description: z.string().trim().min(2).max(500),
    })
  ),
});

/**
 * Struktur resmi Modul Perencanaan Pembelajaran Mendalam PKL
 * mengacu pada Panduan Mapel PKL SMK Revisi 27/8/2026:
 * - Hal. 51–53 (Farmasi): A. Identifikasi, B. Desain Pembelajaran, Deskripsi Pelaksanaan
 * - Hal. 53–56 (Farmasi) & Hal. 79–82 (TSM): C. Langkah-langkah (Memahami, Mengaplikasi, Merefleksi)
 * - Hal. 54, 83–85, 210: Asesmen Mandiri (Kesiapan Belajar — Benar/Salah)
 * - Hal. 56: Jurnal Refleksi Murid
 * - Hal. 57, 86, 212–215: Lembar Kerja Murid (Job Sheet) + K3LH
 * - Hal. 58–63, 90–97: D. Asesmen Pembelajaran (Formatif & Sumatif Biner 0/1) + Tindak Lanjut
 */
export const teachingModuleContentSchema = z.object({
  // A. Identifikasi
  dimensiProfilLulusan: z.array(z.string().trim().min(2).max(120)).min(1).max(8),
  kesiapanMurid: z.string().trim().min(5).max(1200),
  karakteristikMateri: z.string().trim().min(5).max(1200),
  posisiKerja: z.string().trim().max(240).optional().default(""),

  // B. Desain Pembelajaran
  lintasDisiplin: z.array(z.string().trim().min(2).max(200)).max(10).default([]),
  praktikPedagogis: z.string().trim().min(5).max(1500),
  lingkunganPembelajaran: z.string().trim().min(5).max(1200),
  kemitraanPembelajaran: z.array(z.string().trim().min(3).max(300)).min(1).max(10),
  pemanfaatanDigital: z.array(z.string().trim().min(3).max(300)).min(1).max(10),
  deskripsiPelaksanaan: z.string().trim().min(10).max(2500),

  // C. Langkah-langkah Pembelajaran (Memahami, Mengaplikasi, Merefleksi)
  orientasiLokasi: z.string().trim().max(200).default("Tempat PKL"),
  durasiOrientasi: z
    .string()
    .trim()
    .max(120)
    .optional()
    .default("8 JP (Minggu 1 — Bulan 1)"),
  rencanaEnamBulan: z.array(monthlyPhaseSchema).max(12).optional().default([]),
  aktivitasMemahami: z.object({
    judul: z.string().trim().min(2).max(200),
    prinsip: z.string().trim().max(160).default("Berkesadaran, Bermakna"),
    langkah: z.array(z.string().trim().min(3).max(500)).min(1).max(15),
  }),
  aktivitasMengaplikasi: z.object({
    judul: z.string().trim().min(2).max(200),
    prinsip: z
      .string()
      .trim()
      .max(160)
      .default("Berkesadaran, Bermakna, Menggembirakan"),
    langkah: z.array(z.string().trim().min(3).max(500)).min(1).max(15),
  }),
  aktivitasMerefleksi: z.object({
    judul: z.string().trim().min(2).max(200),
    prinsip: z
      .string()
      .trim()
      .max(160)
      .default("Berkesadaran, Bermakna, Menggembirakan"),
    langkah: z.array(z.string().trim().min(3).max(500)).min(1).max(12),
  }),

  // Lampiran resmi 1: Asesmen Mandiri / Awal (Hal. 54 & 210)
  asesmenMandiri: z.array(selfAssessmentItemSchema).min(1).max(15),

  // Lampiran resmi 2: Jurnal Refleksi Murid (Hal. 56)
  jurnalRefleksi: z.array(z.string().trim().min(5).max(400)).min(1).max(10),

  // Lampiran resmi 3: Lembar Kerja Murid / Job Sheet (Hal. 57, 86, 212)
  jobSheet: z.object({
    namaPekerjaan: z.string().trim().min(3).max(240),
    estimasiDurasi: z.string().trim().max(120).default("1–3 hari kerja / 180 menit"),
    ketentuanK3lh: z.array(z.string().trim().min(3).max(300)).min(1).max(10),
    langkahKerja: z.array(jobSheetStepSchema).min(1).max(12),
  }),

  // D. Ringkasan Strategi Asesmen & Tindak Lanjut (Hal. 58–63, 82, 93)
  strategiAsesmen: z.object({
    awal: z.string().trim().min(5).max(600),
    proses: z.string().trim().min(5).max(600),
    akhir: z.string().trim().min(5).max(600),
  }),
  tindakLanjut: z.object({
    kompetenTinggi: z.string().trim().min(5).max(600),
    kompetenPengulangan: z.string().trim().min(5).max(600),
    belumKompeten: z.string().trim().min(5).max(600),
  }),

  // Snapshot TP & indikator biner 0/1 dari database saat modul dibuat
  objectives: z.array(moduleObjectiveSnapshotSchema).default([]),

  // Opsional pengesahan Kepala Sekolah
  headmasterName: z.string().trim().max(120).optional().default(""),
  headmasterNip: z.string().trim().max(60).optional().default(""),
});

export type TeachingModuleContent = z.infer<typeof teachingModuleContentSchema>;

export const moduleGenerateRequestSchema = z.object({
  dudiId: z.string().min(1, "Pilih mitra DUDI terlebih dahulu"),
  objectiveIds: z.array(z.string().min(1)).optional(),
  mode: z.enum(["TEMPLATE", "AI_GEMINI"]).default("TEMPLATE"),
  customTitle: z.string().trim().max(220).optional(),
  classSemester: z.string().trim().max(60).optional().default("XII / 1–2"),
  duration: z.string().trim().max(120).optional(),
  focusTopic: z.string().trim().max(600).optional(),
  includeTeacherTps: z.boolean().optional().default(true),
  saveImmediately: z.boolean().optional().default(false),
});

export const moduleSaveSchema = z.object({
  dudiId: z.string().min(1, "Mitra DUDI wajib dipilih"),
  title: z.string().trim().min(3, "Judul modul minimal 3 karakter").max(220),
  programKeahlian: z.string().trim().min(2).max(160),
  concentration: z.string().trim().min(2).max(160),
  phase: z.string().trim().min(1).max(20).optional().default("F"),
  classSemester: z.string().trim().min(1).max(60).optional().default("XII / 1–2"),
  duration: z.string().trim().min(2).max(120).optional().default("Disesuaikan dengan kondisi pekerjaan"),
  sourceMode: z.enum(["TEMPLATE", "AI_GEMINI"]).optional().default("TEMPLATE"),
  aiModelUsed: z.string().trim().max(120).optional().nullable(),
  objectiveIds: z.array(z.string()).optional().default([]),
  content: teachingModuleContentSchema,
});

export const moduleUpdateSchema = moduleSaveSchema.omit({ dudiId: true }).partial();
