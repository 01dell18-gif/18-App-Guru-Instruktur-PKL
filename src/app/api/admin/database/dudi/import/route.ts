import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { normalizeDudiNameKey } from "@/lib/master-database";
import {
  normalizePhoneInput,
  parseSpreadsheetFile,
  pickCell,
  SpreadsheetError,
} from "@/lib/spreadsheet";

const HEADER_HINTS = [
  "nama dudi",
  "dudi",
  "nama dunia kerja",
  "nama instruktur dudi",
  "nama instruktur",
];

export async function POST(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File Excel (.xlsx) atau CSV wajib diunggah." },
        { status: 400 }
      );
    }

    const modeRaw = String(formData.get("mode") ?? "skip").toLowerCase();
    const mode: "skip" | "upsert" = modeRaw === "upsert" ? "upsert" : "skip";
    const defaultTeacherIdRaw = String(formData.get("teacherId") ?? "").trim();

    const [teachers, existingMasters] = await Promise.all([
      prisma.teacher.findMany({
        where: { role: "TEACHER" },
        select: { id: true, email: true },
      }),
      prisma.masterDudi.findMany({ select: { id: true, nameKey: true } }),
    ]);

    const teacherByEmail = new Map(
      teachers.map((t) => [t.email.trim().toLowerCase(), t.id])
    );
    if (defaultTeacherIdRaw && !teachers.some((t) => t.id === defaultTeacherIdRaw)) {
      return NextResponse.json(
        { error: "Guru pembimbing default tidak valid atau bukan akun Guru Pembimbing." },
        { status: 400 }
      );
    }

    const masterByKey = new Map(
      existingMasters.map((m) => [m.nameKey, m.id])
    );

    const parsed = await parseSpreadsheetFile(file, HEADER_HINTS);

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors: Array<{ row: number; message: string }> = [];
    const warnings: Array<{ row: number; message: string }> = [];

    for (const row of parsed.rows) {
      const name = pickCell(row.values, ["nama dudi", "dudi", "nama dunia kerja"]).trim();
      const address = pickCell(row.values, ["alamat lengkap", "alamat"]).trim();
      const instructorName = pickCell(row.values, [
        "nama instruktur dudi",
        "nama instruktur",
        "instruktur",
      ]).trim();
      const instructorContact = normalizePhoneInput(
        pickCell(row.values, ["no wa instruktur", "kontak instruktur", "wa instruktur", "telepon", "hp"])
      );
      const concentration = pickCell(row.values, [
        "bidang konsentrasi keahlian",
        "bidang konsentrasi",
        "konsentrasi keahlian",
        "konsentrasi",
        "bidang",
      ]).trim();
      const notes = pickCell(row.values, ["catatan", "keterangan"]).trim();
      const emailCell = pickCell(row.values, [
        "email guru pembimbing pisahkan koma",
        "email guru pembimbing",
        "email guru",
      ]).trim();

      if (/^contoh\s*:/i.test(name)) {
        skippedCount++;
        warnings.push({
          row: row.rowNumber,
          message: `Baris contoh ("${name}") dilewati otomatis.`,
        });
        continue;
      }

      if (name.length < 2 || name.length > 160) {
        errors.push({ row: row.rowNumber, message: "Nama DUDI wajib minimal 2 karakter." });
        continue;
      }
      if (instructorName.length < 2 || instructorName.length > 120) {
        errors.push({
          row: row.rowNumber,
          message: `Nama Instruktur untuk "${name}" wajib minimal 2 karakter.`,
        });
        continue;
      }

      const teacherIdsSet = new Set<string>();
      let emailInvalid = false;
      if (emailCell) {
        const parts = emailCell
          .split(/[,;]+/)
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        for (const em of parts) {
          const hit = teacherByEmail.get(em);
          if (!hit) {
            errors.push({
              row: row.rowNumber,
              message: `Email guru "${em}" pada "${name}" tidak ditemukan di akun Guru.`,
            });
            emailInvalid = true;
            break;
          }
          teacherIdsSet.add(hit);
        }
      } else if (defaultTeacherIdRaw) {
        teacherIdsSet.add(defaultTeacherIdRaw);
      }
      if (emailInvalid) continue;

      const assignedTeacherIds = Array.from(teacherIdsSet);
      const nameKey = normalizeDudiNameKey(name);
      const existingId = masterByKey.get(nameKey);

      if (!existingId) {
        const created = await prisma.masterDudi.create({
          data: {
            name,
            nameKey,
            address,
            instructorName,
            instructorContact,
            concentration,
            notes,
            ...(assignedTeacherIds.length > 0
              ? {
                  assignments: {
                    create: assignedTeacherIds.map((teacherId) => ({ teacherId })),
                  },
                }
              : {}),
          },
          select: { id: true },
        });
        masterByKey.set(nameKey, created.id);
        createdCount++;
      } else if (mode === "upsert") {
        await prisma.$transaction(async (tx) => {
          await tx.masterDudi.update({
            where: { id: existingId },
            data: {
              name,
              address,
              instructorName,
              instructorContact,
              concentration,
              notes,
            },
          });
          if (emailCell || defaultTeacherIdRaw) {
            await tx.masterDudiAssignment.deleteMany({
              where: { masterDudiId: existingId },
            });
            if (assignedTeacherIds.length > 0) {
              await tx.masterDudiAssignment.createMany({
                data: assignedTeacherIds.map((teacherId) => ({
                  masterDudiId: existingId,
                  teacherId,
                })),
              });
            }
          }
        });
        updatedCount++;
      } else {
        skippedCount++;
      }
    }

    if (createdCount > 0 || updatedCount > 0) {
      await recordAuditLog({
        teacherId: admin.id,
        actorRole: "ADMIN",
        actorLabel: admin.name,
        action: "IMPORT_MASTER_DUDI",
        entityType: "MasterDudi",
        summary: `Impor Database DUDI (${parsed.format}): ${createdCount} baru, ${updatedCount} diperbarui, ${skippedCount} dilewati, ${errors.length} error.`,
      });
    }

    return NextResponse.json({
      format: parsed.format,
      totalRows: parsed.rows.length,
      createdCount,
      updatedCount,
      skippedCount,
      errorCount: errors.length,
      errors: errors.slice(0, 50),
      warnings: warnings.slice(0, 50),
      message: `Impor Database DUDI selesai: ${createdCount} baru${
        updatedCount > 0 ? `, ${updatedCount} diperbarui` : ""
      }${skippedCount > 0 ? `, ${skippedCount} dilewati` : ""}${
        errors.length > 0 ? `, ${errors.length} error` : ""
      }.`,
    });
  } catch (err) {
    if (err instanceof SpreadsheetError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("[POST /api/admin/database/dudi/import]", err);
    return NextResponse.json(
      { error: "Gagal mengimpor Database DUDI Master." },
      { status: 500 }
    );
  }
}
