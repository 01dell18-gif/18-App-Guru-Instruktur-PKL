import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { resolveProgramKeahlian } from "@/lib/master-database";
import {
  normalizePhoneInput,
  parseSpreadsheetFile,
  pickCell,
  SpreadsheetError,
} from "@/lib/spreadsheet";

const HEADER_HINTS = [
  "nis",
  "nama lengkap murid",
  "nama murid",
  "nama",
  "kelas",
  "konsentrasi keahlian",
  "jurusan",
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
      prisma.masterStudent.findMany({ select: { id: true, nis: true } }),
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

    const masterMap = new Map(
      existingMasters.map((m) => [m.nis.trim().toLowerCase(), m.id])
    );

    const parsed = await parseSpreadsheetFile(file, HEADER_HINTS);

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors: Array<{ row: number; message: string }> = [];
    const warnings: Array<{ row: number; message: string }> = [];

    for (const row of parsed.rows) {
      const nis = pickCell(row.values, ["nis", "nomor induk", "nisn"]).trim();
      const name = pickCell(row.values, [
        "nama lengkap murid",
        "nama lengkap",
        "nama murid",
        "nama",
      ]).trim();
      const className = pickCell(row.values, ["kelas", "rombel"]).trim();
      const concentration = pickCell(row.values, [
        "konsentrasi keahlian",
        "konsentrasi",
        "jurusan",
      ]).trim();
      const rawProgram = pickCell(row.values, ["program keahlian", "program"]).trim();
      const phone = normalizePhoneInput(
        pickCell(row.values, ["no hp wa", "no hp", "telepon", "wa", "hp"])
      );
      const email = pickCell(row.values, ["email murid", "email"]).trim();
      const notes = pickCell(row.values, ["catatan", "keterangan", "notes"]).trim();
      const teacherEmailCell = pickCell(row.values, [
        "email guru pembimbing",
        "email guru",
        "guru pembimbing",
      ])
        .trim()
        .toLowerCase();

      if (/^contoh\s*:/i.test(name)) {
        skippedCount++;
        warnings.push({
          row: row.rowNumber,
          message: `Baris contoh ("${name}") dilewati otomatis.`,
        });
        continue;
      }

      if (nis.length < 2 || nis.length > 40) {
        errors.push({ row: row.rowNumber, message: "NIS wajib 2–40 karakter." });
        continue;
      }
      if (name.length < 2 || name.length > 120) {
        errors.push({
          row: row.rowNumber,
          message: `Nama murid "${name || "-"}" minimal 2 karakter.`,
        });
        continue;
      }
      if (className.length < 1 || className.length > 50) {
        errors.push({ row: row.rowNumber, message: `Kelas untuk "${name}" wajib diisi.` });
        continue;
      }
      if (concentration.length < 2 || concentration.length > 160) {
        errors.push({
          row: row.rowNumber,
          message: `Konsentrasi keahlian untuk "${name}" wajib diisi.`,
        });
        continue;
      }

      let assignedTeacherId: string | null = defaultTeacherIdRaw || null;
      if (teacherEmailCell) {
        const hit = teacherByEmail.get(teacherEmailCell);
        if (!hit) {
          errors.push({
            row: row.rowNumber,
            message: `Email guru "${teacherEmailCell}" tidak terdaftar sebagai akun Guru.`,
          });
          continue;
        }
        assignedTeacherId = hit;
      }

      const programKeahlian = resolveProgramKeahlian(rawProgram, concentration);
      const nisKey = nis.toLowerCase();
      const existingId = masterMap.get(nisKey);

      if (!existingId) {
        const created = await prisma.masterStudent.create({
          data: {
            nis,
            name,
            className,
            programKeahlian,
            concentration,
            phone,
            email,
            assignedTeacherId,
            notes,
          },
          select: { id: true },
        });
        masterMap.set(nisKey, created.id);
        createdCount++;
      } else if (mode === "upsert") {
        await prisma.masterStudent.update({
          where: { id: existingId },
          data: {
            name,
            className,
            programKeahlian,
            concentration,
            phone,
            email,
            notes,
            ...(teacherEmailCell || defaultTeacherIdRaw ? { assignedTeacherId } : {}),
          },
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
        action: "IMPORT_MASTER_STUDENTS",
        entityType: "MasterStudent",
        summary: `Impor Database Murid (${parsed.format}): ${createdCount} baru, ${updatedCount} diperbarui, ${skippedCount} dilewati, ${errors.length} error.`,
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
      message: `Impor Database Murid selesai: ${createdCount} baru${
        updatedCount > 0 ? `, ${updatedCount} diperbarui` : ""
      }${skippedCount > 0 ? `, ${skippedCount} dilewati` : ""}${
        errors.length > 0 ? `, ${errors.length} error` : ""
      }.`,
    });
  } catch (err) {
    if (err instanceof SpreadsheetError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("[POST /api/admin/database/students/import]", err);
    return NextResponse.json(
      { error: "Gagal mengimpor Database Murid Master." },
      { status: 500 }
    );
  }
}
