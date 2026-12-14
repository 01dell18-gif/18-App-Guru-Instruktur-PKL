import { z } from "zod";
import { PRESET_IDS } from "./presets";
import { isValidBrandingUrlInput, MAX_BRANDING_URL_LENGTH } from "./branding";
import { isValidPortalBaseUrlInput } from "./portal-url";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Masukkan Email Sekolah atau Username (min. 3 karakter)")
    .max(160),
  password: z.string().min(4, "Password minimal 4 karakter"),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Nama lengkap wajib diisi").max(120),
  nip: z.string().trim().max(50).optional().default(""),
  email: z.string().trim().email("Format email tidak valid").max(160),
  username: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        /^[a-z0-9._-]{3,32}$/,
        "Username harus 3–32 karakter (huruf kecil a–z, angka 0–9, titik, _ atau -)."
      )
      .nullable()
      .optional()
  ),
  phone: z.string().trim().max(40).optional().default(""),
  avatarUrl: z
    .string()
    .trim()
    .max(MAX_BRANDING_URL_LENGTH, "Ukuran foto profil maksimal 1,5 MB")
    .refine((v) => isValidBrandingUrlInput(v), {
      message:
        "Foto profil harus berupa PNG/JPG/WebP/GIF atau link HTTPS/Google Drive valid (SVG ditolak).",
    })
    .nullable()
    .optional(),
  signatureUrl: z
    .string()
    .trim()
    .max(MAX_BRANDING_URL_LENGTH, "Ukuran gambar tanda tangan maksimal 1,5 MB")
    .refine((v) => isValidBrandingUrlInput(v), {
      message:
        "Tanda tangan digital harus berupa PNG/JPG/WebP/GIF atau link HTTPS valid (SVG ditolak).",
    })
    .nullable()
    .optional(),
});

export const systemSettingsUpdateSchema = z.object({
  schoolName: z.string().trim().min(2, "Nama sekolah wajib diisi").max(160),
  schoolAddress: z.string().trim().max(260).optional().default(""),
  cityName: z.string().trim().min(2, "Kota titimangsa wajib diisi").max(80),
  academicYear: z.string().trim().min(4, "Tahun ajaran wajib diisi").max(30),
  headmasterName: z.string().trim().max(120).optional().default(""),
  headmasterNip: z.string().trim().max(50).optional().default(""),
  logoUrl: z
    .string()
    .trim()
    .max(MAX_BRANDING_URL_LENGTH, "Ukuran data logo melebihi batas (maks. 1,5 MB)")
    .refine((v) => isValidBrandingUrlInput(v), {
      message:
        "URL logo harus berupa link Google Drive / HTTPS valid atau unggahan PNG/JPG/WebP (SVG tidak diizinkan).",
    })
    .nullable()
    .optional(),
  letterheadUrl: z
    .string()
    .trim()
    .max(
      MAX_BRANDING_URL_LENGTH,
      "Ukuran data kop surat melebihi batas (maks. 1,5 MB)"
    )
    .refine((v) => isValidBrandingUrlInput(v), {
      message:
        "URL kop surat harus berupa link Google Drive / HTTPS valid atau unggahan PNG/JPG/WebP (SVG tidak diizinkan).",
    })
    .nullable()
    .optional(),
  auditLogMaxCount: z.coerce
    .number()
    .int()
    .min(10, "Batas log audit minimal 10")
    .max(500, "Batas log audit maksimal 500")
    .optional()
    .default(50),
  studentPortalEnabled: z.boolean().optional().default(true),
  studentPortalShowInterimScore: z.boolean().optional().default(false),
  portalBaseUrl: z
    .string()
    .trim()
    .max(240, "URL domain portal maksimal 240 karakter")
    .refine((v) => isValidPortalBaseUrlInput(v), {
      message:
        "URL domain portal harus kosong (otomatis) atau diawali http:// / https:// yang valid.",
    })
    .optional()
    .default(""),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(4, "Password saat ini wajib diisi"),
  newPassword: z.string().min(6, "Password baru minimal 6 karakter").max(128),
});

export const adminTeacherCreateSchema = z.object({
  name: z.string().trim().min(2, "Nama lengkap wajib diisi").max(120),
  nip: z.string().trim().max(50).optional().default(""),
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter").max(128),
  role: z.enum(["TEACHER", "ADMIN"]).optional().default("TEACHER"),
  schoolName: z.string().trim().min(2).max(160).optional(),
  schoolAddress: z.string().trim().max(240).optional(),
});

export const adminTeacherUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  nip: z.string().trim().max(50).optional(),
  email: z.string().trim().email("Format email tidak valid").optional(),
  role: z.enum(["TEACHER", "ADMIN"]).optional(),
  isActive: z.boolean().optional(),
  schoolName: z.string().trim().min(2).max(160).optional(),
  schoolAddress: z.string().trim().max(240).optional(),
  newPassword: z
    .string()
    .min(6, "Password baru minimal 6 karakter")
    .max(128)
    .optional(),
});

export const configUpdateSchema = z
  .object({
    minPassingScore: z.coerce
      .number()
      .min(1, "KKM minimal 1")
      .max(100, "KKM maksimal 100"),
    followUpThreshold: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
      z
        .number()
        .min(1, "Batas tindak lanjut minimal 1")
        .max(100, "Batas tindak lanjut maksimal 100")
        .nullable()
        .optional()
    ),
    predicateMode: z.enum(["KOMPETEN_BK", "PREDIKAT_4_LEVEL"]),
    aggregationMode: z.enum(["AVERAGE", "WEIGHTED"]),
    roundingMode: z.enum(["ONE_DECIMAL", "INTEGER"]).optional(),
    academicYear: z.string().trim().min(4).max(30).optional(),
    cityName: z.string().trim().min(2).max(80).optional(),
    teacherName: z.string().trim().min(2).max(120).optional(),
    teacherNip: z.string().trim().max(50).optional(),
    schoolName: z.string().trim().min(2).max(160).optional(),
    schoolAddress: z.string().trim().max(240).optional(),
    logoUrl: z
      .string()
      .trim()
      .max(MAX_BRANDING_URL_LENGTH, "Ukuran data logo melebihi batas (maks. 1,5 MB)")
      .refine((v) => isValidBrandingUrlInput(v), {
        message:
          "URL logo harus berupa link Google Drive / HTTPS valid atau unggahan PNG/JPG/WebP (SVG tidak diizinkan).",
      })
      .nullable()
      .optional(),
    letterheadUrl: z
      .string()
      .trim()
      .max(
        MAX_BRANDING_URL_LENGTH,
        "Ukuran data kop surat melebihi batas (maks. 1,5 MB)"
      )
      .refine((v) => isValidBrandingUrlInput(v), {
        message:
          "URL kop surat harus berupa link Google Drive / HTTPS valid atau unggahan PNG/JPG/WebP (SVG tidak diizinkan).",
      })
      .nullable()
      .optional(),
    applyBrandingToAll: z.boolean().optional(),
    applyKkmToAll: z.boolean().optional(),
  })
  .refine(
    (d) =>
      d.followUpThreshold === null ||
      d.followUpThreshold === undefined ||
      d.followUpThreshold >= d.minPassingScore,
    {
      message:
        "Batas tindak lanjut opsional tidak boleh lebih rendah dari KKM.",
      path: ["followUpThreshold"],
    }
  );

export const studentCreateSchema = z.object({
  nis: z.string().trim().min(2, "NIS wajib diisi").max(40),
  name: z.string().trim().min(2, "Nama murid wajib diisi").max(120),
  className: z.string().trim().min(1, "Kelas wajib diisi").max(50),
  programKeahlian: z
    .string()
    .trim()
    .min(2, "Program keahlian wajib diisi")
    .max(120),
  concentration: z
    .string()
    .trim()
    .min(2, "Konsentrasi keahlian wajib diisi")
    .max(160),
  portalPin: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z
      .string()
      .trim()
      .regex(/^\d{6}$/, "PIN Portal Murid harus tepat 6 digit angka.")
      .optional()
  ),
  teacherId: z.string().min(1).optional(),
});

export const studentUpdateSchema = studentCreateSchema
  .omit({ teacherId: true })
  .partial();

export const dudiCreateSchema = z.object({
  name: z.string().trim().min(2, "Nama DUDI wajib diisi").max(160),
  address: z.string().trim().max(300).optional().default(""),
  instructorName: z
    .string()
    .trim()
    .min(2, "Nama instruktur wajib diisi")
    .max(120),
  instructorContact: z.string().trim().max(60).optional().default(""),
  instructorSignatureUrl: z
    .string()
    .trim()
    .max(MAX_BRANDING_URL_LENGTH, "Ukuran gambar TTD instruktur maksimal 1,5 MB")
    .refine((v) => isValidBrandingUrlInput(v), {
      message:
        "TTD Instruktur harus berupa PNG/JPG/WebP/GIF atau link HTTPS valid (SVG tidak diizinkan).",
    })
    .nullable()
    .optional(),
  concentration: z.string().trim().max(160).optional().default(""),
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "PIN harus tepat 6 digit angka")
    .optional(),
  teacherId: z.string().min(1).optional(),
});

export const dudiUpdateSchema = dudiCreateSchema
  .omit({ teacherId: true })
  .partial();

export const placementCreateSchema = z
  .object({
    studentId: z.string().min(1, "Murid wajib dipilih"),
    dudiId: z.string().min(1, "DUDI mitra wajib dipilih"),
    jobTitle: z.string().trim().max(160).optional().default(""),
    startDate: z.string().min(1, "Tanggal mulai wajib diisi"),
    endDate: z.string().min(1, "Tanggal selesai wajib diisi"),
    status: z
      .enum(["ACTIVE", "COMPLETED", "ROTATED"])
      .optional()
      .default("ACTIVE"),
    rotationOrder: z.coerce.number().int().min(1).max(20).optional().default(1),
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      return (
        !Number.isNaN(start.getTime()) &&
        !Number.isNaN(end.getTime()) &&
        end >= start
      );
    },
    {
      message: "Tanggal selesai harus sama atau setelah tanggal mulai",
      path: ["endDate"],
    }
  );

export const placementUpdateSchema = z.object({
  dudiId: z.string().min(1).optional(),
  jobTitle: z.string().trim().max(160).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  status: z.enum(["ACTIVE", "COMPLETED", "ROTATED"]).optional(),
  rotationOrder: z.coerce.number().int().min(1).max(20).optional(),
});

export const indicatorInputSchema = z.object({
  id: z.string().optional(),
  category: z.string().trim().max(120).optional().nullable(),
  description: z
    .string()
    .trim()
    .min(3, "Deskripsi indikator minimal 3 karakter")
    .max(500),
  orderIndex: z.coerce.number().int().min(0).optional(),
});

export const rubricCreateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Judul Tujuan Pembelajaran minimal 3 karakter")
    .max(300),
  description: z.string().trim().max(500).optional().nullable(),
  assessorRole: z.enum(["INSTRUCTOR", "TEACHER"]),
  dudiId: z.string().optional().nullable(),
  teacherId: z.string().min(1).optional(),
  concentration: z.string().trim().max(160).optional().nullable(),
  templateGroup: z.string().trim().max(60).optional().nullable(),
  defaultFollowUp: z.string().trim().max(500).optional().nullable(),
  weight: z.coerce
    .number()
    .min(0.1, "Bobot minimal 0,1")
    .max(100, "Bobot maksimal 100")
    .default(1),
  orderIndex: z.coerce.number().int().min(0).optional(),
  indicators: z
    .array(indicatorInputSchema)
    .min(1, "Minimal harus ada 1 indikator penilaian"),
});

export const rubricUpdateSchema = z.object({
  title: z.string().trim().min(3).max(300).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  dudiId: z.string().optional().nullable(),
  teacherId: z.string().min(1).optional(),
  concentration: z.string().trim().max(160).optional().nullable(),
  defaultFollowUp: z.string().trim().max(500).optional().nullable(),
  weight: z.coerce.number().min(0.1).max(100).optional(),
  orderIndex: z.coerce.number().int().min(0).optional(),
  indicators: z.array(indicatorInputSchema).min(1).optional(),
});

export const loadPresetSchema = z.object({
  presetId: z.enum(PRESET_IDS),
  dudiId: z.string().optional().nullable(),
  teacherId: z.string().min(1).optional().nullable(),
  includeInstructorTps: z.boolean().default(true),
  includeTeacherTps: z.boolean().default(true),
  selectedCodes: z.array(z.string()).optional(),
});

export const pinVerifySchema = z.object({
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Masukkan 6 digit angka PIN"),
});

export const assessmentSubmitSchema = z.object({
  placementId: z.string().optional().nullable(),
  studentId: z.string().optional(),
  learningObjectiveId: z.string().min(1, "Tujuan Pembelajaran wajib dipilih"),
  taskNumber: z.coerce.number().int().min(1).max(50),
  assessedAt: z.string().optional(),
  notes: z.string().trim().max(1000).optional().nullable(),
  followUpRecommendation: z.string().trim().max(1000).optional().nullable(),
  details: z
    .array(
      z.object({
        indicatorId: z.string().min(1),
        value: z.union([z.literal(0), z.literal(1)]),
        note: z.string().trim().max(300).optional().nullable(),
      })
    )
    .min(1, "Detail indikator wajib diisi"),
});

export const attendanceUpdateSchema = z.object({
  sickDays: z.coerce.number().int().min(0).max(365),
  permitDays: z.coerce.number().int().min(0).max(365),
  absentDays: z.coerce.number().int().min(0).max(365),
  teacherFinalNote: z.string().trim().max(2000).optional().nullable(),
  instructorFinalNote: z.string().trim().max(2000).optional().nullable(),
  customDescriptions: z.record(z.string(), z.string().max(2000)).optional(),
  finalize: z.boolean().optional(),
});

export const instructorFinalNoteSchema = z.object({
  placementId: z.string().min(1),
  instructorFinalNote: z.string().trim().max(2000),
});
