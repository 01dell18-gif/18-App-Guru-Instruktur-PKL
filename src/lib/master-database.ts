import ExcelJS from "exceljs";
import { z } from "zod";
import { prisma } from "./prisma";
import { encryptPin, generateAccessToken, generatePinCode } from "./auth";
import { findProgramByConcentration } from "./concentrations";
import { recordAuditLog } from "./audit";

export function normalizeDudiNameKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export const masterStudentCreateSchema = z.object({
  nis: z.string().trim().min(2, "NIS wajib diisi (2–40 karakter).").max(40),
  name: z.string().trim().min(2, "Nama murid wajib diisi.").max(120),
  className: z.string().trim().min(1, "Kelas wajib diisi.").max(50),
  programKeahlian: z.string().trim().max(120).optional().default(""),
  concentration: z.string().trim().min(2, "Konsentrasi keahlian wajib diisi.").max(160),
  phone: z.string().trim().max(40).optional().default(""),
  email: z
    .string()
    .trim()
    .max(160)
    .refine((v) => v === "" || z.string().email().safeParse(v).success, {
      message: "Format email murid tidak valid.",
    })
    .optional()
    .default(""),
  assignedTeacherId: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().nullable().optional()
  ),
  notes: z.string().trim().max(500).optional().default(""),
  syncToActive: z.boolean().optional().default(false),
  defaultPortalPin: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z
      .string()
      .trim()
      .regex(/^\d{6}$/, "PIN Portal harus tepat 6 digit angka.")
      .optional()
  ),
});

export const masterStudentUpdateSchema = masterStudentCreateSchema
  .omit({ syncToActive: true, defaultPortalPin: true })
  .partial();

export const masterStudentBulkAssignSchema = z.object({
  action: z.enum(["ASSIGN", "PULL_FROM_LIVE"]).optional().default("ASSIGN"),
  ids: z.array(z.string().trim().min(1)).max(1000).optional().default([]),
  assignedTeacherId: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().nullable().optional()
  ),
  syncToActive: z.boolean().optional().default(false),
  defaultPortalPin: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z
      .string()
      .trim()
      .regex(/^\d{6}$/, "PIN Portal harus tepat 6 digit angka.")
      .optional()
  ),
});

export const masterTeacherCreateSchema = z.object({
  name: z.string().trim().min(2, "Nama lengkap guru wajib diisi.").max(120),
  nip: z.string().trim().max(50).optional().default(""),
  email: z.string().trim().email("Format email guru tidak valid.").max(160),
  phone: z.string().trim().max(40).optional().default(""),
  department: z.string().trim().max(160).optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
});

export const masterTeacherUpdateSchema = masterTeacherCreateSchema.partial();

export const masterTeacherProvisionSchema = z.object({
  password: z.string().min(6, "Password minimal 6 karakter.").max(128),
  role: z.enum(["TEACHER", "ADMIN"]).optional().default("TEACHER"),
});

export const masterDudiCreateSchema = z.object({
  name: z.string().trim().min(2, "Nama DUDI wajib diisi.").max(160),
  address: z.string().trim().max(300).optional().default(""),
  instructorName: z.string().trim().min(2, "Nama instruktur wajib diisi.").max(120),
  instructorContact: z.string().trim().max(60).optional().default(""),
  concentration: z.string().trim().max(160).optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
  assignedTeacherIds: z.array(z.string().trim().min(1)).max(100).optional().default([]),
  syncToActive: z.boolean().optional().default(false),
  defaultPinCode: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z
      .string()
      .trim()
      .regex(/^\d{6}$/, "PIN DUDI harus tepat 6 digit angka.")
      .optional()
  ),
});

export const masterDudiUpdateSchema = masterDudiCreateSchema
  .omit({ syncToActive: true, defaultPinCode: true })
  .partial();

export const masterDudiBulkAssignSchema = z.object({
  action: z.enum(["ASSIGN", "PULL_FROM_LIVE"]).optional().default("ASSIGN"),
  ids: z.array(z.string().trim().min(1)).max(1000).optional().default([]),
  assignedTeacherIds: z.array(z.string().trim().min(1)).max(100).optional().default([]),
  mode: z.enum(["REPLACE", "ADD"]).optional().default("REPLACE"),
  syncToActive: z.boolean().optional().default(false),
  defaultPinCode: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z
      .string()
      .trim()
      .regex(/^\d{6}$/, "PIN DUDI harus tepat 6 digit angka.")
      .optional()
  ),
});

export function resolveProgramKeahlian(
  rawProgram: string | undefined,
  concentration: string
): string {
  const cleaned = (rawProgram ?? "").trim();
  if (cleaned.length >= 2) return cleaned.slice(0, 120);
  return (findProgramByConcentration(concentration) || concentration).slice(0, 120);
}

export async function syncMasterStudentsToTeacher(
  masterStudentIds: string[],
  teacherId: string,
  actor: { role: "ADMIN" | "TEACHER"; label: string },
  defaultPortalPin?: string
): Promise<{ createdCount: number; skippedCount: number }> {
  if (masterStudentIds.length === 0) {
    return { createdCount: 0, skippedCount: 0 };
  }

  const [masters, existingStudents] = await Promise.all([
    prisma.masterStudent.findMany({
      where: { id: { in: masterStudentIds } },
    }),
    prisma.student.findMany({
      where: { teacherId },
      select: { nis: true },
    }),
  ]);

  const existingNisSet = new Set(
    existingStudents.map((s) => s.nis.trim().toLowerCase())
  );

  let createdCount = 0;
  let skippedCount = 0;

  for (const m of masters) {
    const nisKey = m.nis.trim().toLowerCase();
    if (existingNisSet.has(nisKey)) {
      skippedCount++;
      continue;
    }
    const plainPin = defaultPortalPin || generatePinCode();
    await prisma.student.create({
      data: {
        teacherId,
        nis: m.nis,
        name: m.name,
        className: m.className,
        programKeahlian: m.programKeahlian,
        concentration: m.concentration,
        phone: m.phone,
        email: m.email,
        portalPin: encryptPin(plainPin),
        portalPinVersion: 1,
        attendanceAndFinalNote: {
          create: { sickDays: 0, permitDays: 0, absentDays: 0 },
        },
      },
    });
    existingNisSet.add(nisKey);
    createdCount++;
  }

  if (createdCount > 0) {
    await recordAuditLog({
      teacherId,
      actorRole: actor.role,
      actorLabel: actor.label,
      action: "SYNC_MASTER_STUDENTS",
      entityType: "Student",
      summary: `${createdCount} murid dari Database Master ditambahkan ke daftar bimbingan (${skippedCount} dilewati karena NIS sudah ada).`,
    });
  }

  return { createdCount, skippedCount };
}

export async function syncMasterDudisToTeacher(
  masterDudiIds: string[],
  teacherId: string,
  actor: { role: "ADMIN" | "TEACHER"; label: string },
  defaultPinCode?: string
): Promise<{ createdCount: number; skippedCount: number }> {
  if (masterDudiIds.length === 0) {
    return { createdCount: 0, skippedCount: 0 };
  }

  const [masters, existingDudis] = await Promise.all([
    prisma.masterDudi.findMany({
      where: { id: { in: masterDudiIds } },
    }),
    prisma.dudiPartner.findMany({
      where: { teacherId },
      select: { name: true },
    }),
  ]);

  const existingNameKeys = new Set(
    existingDudis.map((d) => normalizeDudiNameKey(d.name))
  );

  let createdCount = 0;
  let skippedCount = 0;

  for (const m of masters) {
    const key = normalizeDudiNameKey(m.name);
    if (existingNameKeys.has(key)) {
      skippedCount++;
      continue;
    }
    const plainPin = defaultPinCode || generatePinCode();
    await prisma.dudiPartner.create({
      data: {
        teacherId,
        name: m.name,
        address: m.address,
        instructorName: m.instructorName,
        instructorContact: m.instructorContact,
        concentration: m.concentration,
        accessToken: generateAccessToken(m.name),
        pinCode: encryptPin(plainPin),
        pinVersion: 1,
      },
    });
    existingNameKeys.add(key);
    createdCount++;
  }

  if (createdCount > 0) {
    await recordAuditLog({
      teacherId,
      actorRole: actor.role,
      actorLabel: actor.label,
      action: "SYNC_MASTER_DUDIS",
      entityType: "DudiPartner",
      summary: `${createdCount} mitra DUDI dari Database Master ditambahkan (${skippedCount} dilewati karena nama DUDI sudah ada).`,
    });
  }

  return { createdCount, skippedCount };
}

export function styleMasterSheetHeader(row: ExcelJS.Row) {
  row.height = 28;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF075985" },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: "center",
      wrapText: true,
    };
    cell.border = {
      top: { style: "thin", color: { argb: "FF0C4A6E" } },
      bottom: { style: "thin", color: { argb: "FF0C4A6E" } },
      left: { style: "thin", color: { argb: "FF0C4A6E" } },
      right: { style: "thin", color: { argb: "FF0C4A6E" } },
    };
  });
}

export function styleMasterSheetDataRow(row: ExcelJS.Row, italicMuted = false) {
  row.eachCell((cell) => {
    cell.font = italicMuted
      ? { italic: true, color: { argb: "FF475569" }, size: 10 }
      : { size: 10 };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
      left: { style: "thin", color: { argb: "FFE2E8F0" } },
      right: { style: "thin", color: { argb: "FFE2E8F0" } },
    };
  });
}
