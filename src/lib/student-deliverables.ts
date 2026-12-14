import { z } from "zod";
import { prisma } from "./prisma";
import { matchesConcentration } from "./consolidation";
import { resolveTeacherBranding } from "./branding-server";
import { getGlobalSystemSettings } from "./system-settings";
import { isValidBrandingUrlInput } from "./branding";

export const TASK_TYPES = [
  "JOB_SHEET",
  "SELF_ASSESSMENT",
  "REFLECTION",
  "PORTFOLIO_BUSINESS",
] as const;

export type StudentTaskType = (typeof TASK_TYPES)[number];

export const MAX_ATTACHMENT_DATA_LENGTH = 3_000_000; // ~2.1 MB binary file
const SAFE_ATTACHMENT_DATA_RE =
  /^data:(image\/(?:png|jpeg|jpg|webp|gif)|application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document);base64,[A-Za-z0-9+/=]+$/i;

export function isSafeAttachmentDataUri(raw: string | null | undefined): boolean {
  if (!raw) return true;
  const trimmed = raw.trim();
  if (trimmed === "") return true;
  if (trimmed.length > MAX_ATTACHMENT_DATA_LENGTH) return false;
  return SAFE_ATTACHMENT_DATA_RE.test(trimmed);
}

export function extractAttachmentMime(raw: string | null | undefined): string {
  if (!raw) return "";
  const m = raw.trim().match(/^data:([^;]+);base64,/i);
  return m?.[1]?.toLowerCase() ?? "";
}

export function isSafeEvidenceUrl(raw: string | null | undefined): boolean {
  if (!raw) return true;
  const trimmed = raw.trim();
  if (trimmed === "") return true;
  if (trimmed.length > 500) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export const jobSheetPayloadSchema = z.object({
  briefSummary: z
    .string()
    .trim()
    .min(5, "Ringkasan brief / instruksi kerja minimal 5 karakter.")
    .max(2000),
  k3lhChecklist: z.array(z.string().trim().min(2).max(300)).max(20).default([]),
  toolsUsed: z.string().trim().max(500).default(""),
  workStepsResult: z
    .string()
    .trim()
    .min(10, "Catatan tahapan kerja & hasil minimal 10 karakter.")
    .max(3000),
  challengesAndSolution: z.string().trim().max(1500).default(""),
});

export const selfAssessmentPayloadSchema = z.object({
  moduleTitle: z.string().trim().max(200).default("Asesmen Mandiri PKL"),
  items: z
    .array(
      z.object({
        category: z.string().trim().max(120).optional().default(""),
        statement: z.string().trim().min(3).max(500),
        answer: z.enum(["BENAR", "SALAH"]),
      })
    )
    .min(1, "Minimal 1 pernyataan asesmen mandiri wajib dijawab.")
    .max(30),
});

export const reflectionPayloadSchema = z.object({
  moduleTitle: z.string().trim().max(200).default("Jurnal Refleksi Murid"),
  answers: z
    .array(
      z.object({
        question: z.string().trim().min(3).max(500),
        answer: z
          .string()
          .trim()
          .min(5, "Jawaban refleksi minimal 5 karakter.")
          .max(2000),
      })
    )
    .min(1, "Minimal 1 pertanyaan refleksi wajib dijawab.")
    .max(15),
});

export const portfolioBusinessPayloadSchema = z.object({
  businessFlowObservation: z
    .string()
    .trim()
    .min(10, "Uraian alur bisnis DUDI minimal 10 karakter.")
    .max(3000),
  teamAndSopNotes: z.string().trim().max(2000).default(""),
  portfolioSummary: z
    .string()
    .trim()
    .min(5, "Ringkasan portofolio/produk karya minimal 5 karakter.")
    .max(2000),
  entrepreneurshipIdea: z
    .string()
    .trim()
    .min(5, "Gagasan peluang wirausaha minimal 5 karakter.")
    .max(2000),
});

export const submissionCreateSchema = z.object({
  id: z.string().trim().optional(),
  taskType: z.enum(TASK_TYPES),
  learningObjectiveId: z.string().trim().optional().nullable(),
  taskNumber: z.coerce.number().int().min(1).max(20).optional().default(1),
  title: z
    .string()
    .trim()
    .min(3, "Judul tugas minimal 3 karakter.")
    .max(200),
  workDate: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Tanggal tugas tidak valid."),
  evidenceUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => isSafeEvidenceUrl(v), {
      message: "Tautan bukti harus URL http(s) yang valid.",
    })
    .optional()
    .default(""),
  attachmentData: z
    .string()
    .trim()
    .max(MAX_ATTACHMENT_DATA_LENGTH, "Ukuran file bukti maksimal 2 MB.")
    .refine((v) => isSafeAttachmentDataUri(v), {
      message:
        "Format file bukti hanya mendukung Foto (PNG/JPG/WEBP/GIF), PDF, atau Word (.doc/.docx).",
    })
    .optional()
    .default(""),
  attachmentName: z
    .string()
    .trim()
    .max(160)
    .optional()
    .default(""),
  payload: z.unknown(),
});

export const studentProfileUpdateSchema = z.object({
  phone: z.string().trim().max(30).optional().default(""),
  email: z
    .string()
    .trim()
    .max(160)
    .refine((v) => v === "" || z.string().email().safeParse(v).success, {
      message: "Format email murid tidak valid.",
    })
    .optional()
    .default(""),
  avatarUrl: z
    .string()
    .trim()
    .max(1_800_000, "Ukuran foto profil melebihi batas (maks. 1,2 MB).")
    .refine((v) => !v || isValidBrandingUrlInput(v), {
      message:
        "Foto profil harus berupa PNG/JPG/WebP/GIF atau link HTTPS/Google Drive valid (SVG dilarang).",
    })
    .nullable()
    .optional(),
  signatureUrl: z
    .string()
    .trim()
    .max(1_500_000, "Ukuran tanda tangan melebihi batas.")
    .refine((v) => !v || isValidBrandingUrlInput(v), {
      message:
        "Tanda tangan digital harus berupa PNG/JPG/WebP/GIF atau hasil kanvas tanda tangan.",
    })
    .nullable()
    .optional(),
  currentPin: z.string().trim().optional(),
  newPin: z
    .string()
    .trim()
    .refine((v) => !v || /^\d{6}$/.test(v), {
      message: "PIN baru wajib tepat 6 digit angka.",
    })
    .optional(),
});

export function validateDeliverablePayload(
  taskType: StudentTaskType,
  rawPayload: unknown
): { ok: true; data: Record<string, unknown> } | { ok: false; error: string } {
  if (taskType === "JOB_SHEET") {
    const p = jobSheetPayloadSchema.safeParse(rawPayload);
    return p.success
      ? { ok: true, data: p.data }
      : { ok: false, error: p.error.issues[0]?.message ?? "Data Job Sheet tidak valid." };
  }
  if (taskType === "SELF_ASSESSMENT") {
    const p = selfAssessmentPayloadSchema.safeParse(rawPayload);
    return p.success
      ? { ok: true, data: p.data }
      : {
          ok: false,
          error: p.error.issues[0]?.message ?? "Data Asesmen Mandiri tidak valid.",
        };
  }
  if (taskType === "REFLECTION") {
    const p = reflectionPayloadSchema.safeParse(rawPayload);
    return p.success
      ? { ok: true, data: p.data }
      : {
          ok: false,
          error: p.error.issues[0]?.message ?? "Data Jurnal Refleksi tidak valid.",
        };
  }
  const p = portfolioBusinessPayloadSchema.safeParse(rawPayload);
  return p.success
    ? { ok: true, data: p.data }
    : {
        ok: false,
        error:
          p.error.issues[0]?.message ??
          "Data Observasi Alur Bisnis & Wirausaha tidak valid.",
      };
}

export function getDefaultSelfAssessmentItems(
  concentration: string
): Array<{ category: string; statement: string }> {
  const c = concentration.toLowerCase();
  const base = [
    {
      category: "Orientasi & Tata Tertib",
      statement:
        "Saya wajib memahami POS (Prosedur Operasional Standar), K3LH, serta aturan kerahasiaan data (NDA) tempat PKL sebelum mengerjakan tugas nyata.",
    },
    {
      category: "Kesiapan Kerja",
      statement:
        "Saya dapat mengabaikan instruksi keselamatan kerja (APD / pengecekan alat) apabila tenggat waktu pekerjaan sudah mendesak.",
    },
    {
      category: "Etika & Dokumentasi",
      statement:
        "Setiap tugas praktik PKL harus dicatat pada jurnal/lembar kerja dan dikonsultasikan kepada instruktur DUDI.",
    },
  ];

  if (c.includes("dkv") || c.includes("desain komunikasi visual")) {
    return [
      ...base,
      {
        category: "Prinsip & Teknis DKV",
        statement:
          "Desain untuk kebutuhan cetak offset/digital wajib memakai mode warna CMYK, resolusi minimal 300 DPI, serta pengaturan bleed & safety margin.",
      },
      {
        category: "Hak Cipta & NDA",
        statement:
          "Desainer boleh mengunggah hasil desain proyek klien yang belum dirilis resmi ke media sosial pribadi sebagai portofolio.",
      },
    ];
  }
  if (c.includes("komputer") || c.includes("tkj")) {
    return [
      ...base,
      {
        category: "K3LH Optik & Jaringan",
        statement:
          "Backup konfigurasi perangkat router/switch wajib dilakukan sebelum mengubah konfigurasi jaringan produksi.",
      },
      {
        category: "Penanganan Limbah Optik",
        statement:
          "Potongan pecahan serat optik (fiber optic) aman dibuang ke tempat sampah kertas biasa tanpa wadah khusus.",
      },
    ];
  }
  if (c.includes("farmasi")) {
    return [
      ...base,
      {
        category: "Keselamatan Pasien",
        statement:
          "Penulisan etiket, pengecekan ED (kedaluwarsa), serta prinsip LASA/High Alert wajib melalui double check Apoteker atau TTK.",
      },
      {
        category: "Penyimpanan FEFO",
        statement:
          "Obat yang tanggal kedaluwarsanya lebih lambat harus diletakkan paling depan agar keluar terlebih dahulu.",
      },
    ];
  }
  if (c.includes("sepeda motor") || c.includes("tsm")) {
    return [
      ...base,
      {
        category: "K3LH & Standar BPR",
        statement:
          "Pengencangan baut komponen kritis (as roda, kepala silinder) wajib mengacu pada torsi standar pada Buku Pedoman Reparasi (BPR).",
      },
      {
        category: "Pengelolaan Limbah B3",
        statement:
          "Oli bekas dan aki bekas bengkel boleh dibuang langsung ke saluran air biasa bersama air cucian.",
      },
    ];
  }
  if (c.includes("akuntansi") || c.includes("perbankan")) {
    return [
      ...base,
      {
        category: "Integritas & Dokumen Sumber",
        statement:
          "Setiap transaksi pencatatan jurnal atau pelayanan nasabah wajib diverifikasi kelengkapan dokumen sumber/KYC-nya secara teliti.",
      },
      {
        category: "Kerahasiaan Data",
        statement:
          "Data saldo rekening nasabah atau laporan pajak perusahaan klien boleh difoto untuk dibagikan ke grup percakapan umum.",
      },
    ];
  }

  return [
    ...base,
    {
      category: "Kualitas Output & Mutu",
      statement:
        "Pemeriksaan kualitas akhir (quality control) dilakukan sebelum hasil pekerjaan diserahkan kepada instruktur atau pelanggan.",
    },
    {
      category: "Komunikasi Profesional",
      statement:
        "Apabila menemui kendala teknis di lapangan, murid cukup berdiam diri tanpa melaporkan kepada instruktur.",
    },
  ];
}

export function getDefaultReflectionQuestions(concentration: string): string[] {
  return [
    `Menghadapi Masalah: Selama mengerjakan tugas di bidang ${
      concentration || "PKL"
    }, kendala teknis atau komunikasi apa yang paling menantang, dan bagaimana Anda menyelesaikannya bersama instruktur DUDI?`,
    "Keberhasilan: Tahapan kerja atau kompetensi apa yang menurut Anda sudah terlaksana dengan sangat baik sesuai SOP & budaya kerja DUDI?",
    "Pengembangan Diri: Keterampilan lanjutan apa yang ingin Anda tingkatkan pada penugasan berikutnya atau setelah lulus SMK?",
  ];
}

export function parseSubmissionPayload(
  raw: string
): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}

export async function getStudentPortfolioBundle(
  studentId: string,
  teacherIdScope?: string | null
) {
  const student = await prisma.student.findFirst({
    where: teacherIdScope
      ? { id: studentId, teacherId: teacherIdScope }
      : { id: studentId },
    include: {
      teacher: { include: { assessmentConfig: true } },
      placements: {
        orderBy: [{ rotationOrder: "asc" }, { startDate: "asc" }],
        include: {
          dudi: {
            select: {
              id: true,
              name: true,
              address: true,
              instructorName: true,
              instructorContact: true,
              instructorSignatureUrl: true,
            },
          },
        },
      },
      logbooks: {
        orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
      },
      taskSubmissions: {
        orderBy: [{ workDate: "desc" }, { createdAt: "desc" }],
        include: {
          learningObjective: {
            select: { id: true, title: true, assessorRole: true, dudiId: true },
          },
        },
      },
    },
  });

  if (!student) return null;

  const [branding, sysSettings] = await Promise.all([
    resolveTeacherBranding(student.teacher.assessmentConfig),
    getGlobalSystemSettings(),
  ]);

  const placementDudiIds = student.placements.map((p) => p.dudiId);
  const allRelevantObjectives = await prisma.learningObjective.findMany({
    where: {
      teacherId: student.teacherId,
      OR: [
        ...(placementDudiIds.length > 0
          ? [{ dudiId: { in: placementDudiIds } }]
          : []),
        { dudiId: null, assessorRole: "TEACHER" },
      ],
    },
    orderBy: [{ assessorRole: "asc" }, { orderIndex: "asc" }],
    select: {
      id: true,
      title: true,
      assessorRole: true,
      dudiId: true,
      concentration: true,
      dudi: { select: { name: true } },
    },
  });

  const objectives = allRelevantObjectives.filter((o) => {
    if (o.dudiId && placementDudiIds.includes(o.dudiId)) return true;
    return matchesConcentration(o.concentration, student.concentration);
  });

  return {
    student: {
      id: student.id,
      nis: student.nis,
      name: student.name,
      className: student.className,
      programKeahlian: student.programKeahlian,
      concentration: student.concentration,
      phone: student.phone,
      email: student.email,
      avatarUrl: student.avatarUrl ?? null,
      signatureUrl: student.signatureUrl ?? null,
    },
    teacher: {
      id: student.teacher.id,
      name: student.teacher.name,
      nip: student.teacher.nip,
      signatureUrl: student.teacher.signatureUrl ?? null,
      schoolName: sysSettings.schoolName || student.teacher.schoolName,
      schoolAddress: sysSettings.schoolAddress || student.teacher.schoolAddress,
    },
    config: {
      cityName:
        sysSettings.cityName ||
        student.teacher.assessmentConfig?.cityName ||
        "Klungkung",
      academicYear:
        sysSettings.academicYear ||
        student.teacher.assessmentConfig?.academicYear ||
        "2026/2027",
      headmasterName: sysSettings.headmasterName,
      headmasterNip: sysSettings.headmasterNip,
    },
    letterheadUrl: branding.letterheadUrl,
    placements: student.placements.map((p) => ({
      id: p.id,
      dudiId: p.dudiId,
      dudiName: p.dudi.name,
      dudiAddress: p.dudi.address,
      instructorName: p.dudi.instructorName,
      instructorSignatureUrl: p.dudi.instructorSignatureUrl ?? null,
      jobTitle: p.jobTitle,
      startDate: p.startDate.toISOString(),
      endDate: p.endDate.toISOString(),
      rotationOrder: p.rotationOrder,
      status: p.status,
    })),
    objectives: objectives.map((o) => ({
      id: o.id,
      title: o.title,
      assessorRole: o.assessorRole as "INSTRUCTOR" | "TEACHER",
      dudiName: o.dudi?.name ?? null,
    })),
    logbooks: student.logbooks.map((l) => ({
      id: l.id,
      activityDate: l.entryDate.toISOString(),
      title: l.activityTitle,
      description: l.activityDetail,
      reflection: l.reflection,
    })),
    submissions: student.taskSubmissions.map((s) => ({
      id: s.id,
      taskType: s.taskType as StudentTaskType,
      learningObjectiveId: s.learningObjectiveId,
      learningObjectiveTitle: s.learningObjective?.title ?? null,
      learningObjectiveRole:
        (s.learningObjective?.assessorRole as "INSTRUCTOR" | "TEACHER" | null) ??
        null,
      taskNumber: s.taskNumber,
      title: s.title,
      workDate: s.workDate.toISOString(),
      payload: parseSubmissionPayload(s.payloadJson),
      evidenceUrl: s.evidenceUrl,
      attachmentData: s.attachmentData,
      attachmentName: s.attachmentName,
      attachmentMime: s.attachmentMime,
      status: s.status as "SUBMITTED" | "REVIEWED",
      reviewerNote: s.reviewerNote,
      updatedAt: s.updatedAt.toISOString(),
    })),
  };
}
