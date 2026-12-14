import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  normalizePhoneInput,
  parseSpreadsheetFile,
  pickCell,
  SpreadsheetError,
} from "@/lib/spreadsheet";

const HEADER_HINTS = [
  "nama lengkap gelar",
  "nama lengkap",
  "nama guru",
  "nama",
  "nip",
  "email sekolah",
  "email",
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

    const [existingMasters, liveAccounts] = await Promise.all([
      prisma.masterTeacher.findMany({ select: { id: true, email: true } }),
      prisma.teacher.findMany({ select: { id: true, email: true } }),
    ]);

    const masterByEmail = new Map(
      existingMasters.map((m) => [m.email.trim().toLowerCase(), m.id])
    );
    const liveByEmail = new Map(
      liveAccounts.map((a) => [a.email.trim().toLowerCase(), a.id])
    );

    const parsed = await parseSpreadsheetFile(file, HEADER_HINTS);

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors: Array<{ row: number; message: string }> = [];
    const warnings: Array<{ row: number; message: string }> = [];

    for (const row of parsed.rows) {
      const name = pickCell(row.values, [
        "nama lengkap gelar",
        "nama lengkap",
        "nama guru",
        "nama",
      ]).trim();
      const nip = pickCell(row.values, ["nip", "nuptk"]).trim();
      const email = pickCell(row.values, ["email sekolah", "email"]).trim().toLowerCase();
      const phone = normalizePhoneInput(
        pickCell(row.values, ["no hp wa", "no hp", "telepon", "wa", "hp"])
      );
      const department = pickCell(row.values, [
        "jurusan mapel jabatan",
        "jurusan",
        "mapel",
        "bidang",
        "jabatan",
      ]).trim();
      const notes = pickCell(row.values, ["catatan", "keterangan"]).trim();

      if (/^contoh\s*:/i.test(name)) {
        skippedCount++;
        warnings.push({
          row: row.rowNumber,
          message: `Baris contoh ("${name}") dilewati otomatis.`,
        });
        continue;
      }

      if (name.length < 2 || name.length > 120) {
        errors.push({ row: row.rowNumber, message: `Nama guru "${name || "-"}" minimal 2 karakter.` });
        continue;
      }
      if (!z.string().email().safeParse(email).success) {
        errors.push({ row: row.rowNumber, message: `Format email "${email || "-"}" tidak valid.` });
        continue;
      }

      const existingId = masterByEmail.get(email);
      const linkedTeacherId = liveByEmail.get(email) ?? null;

      if (!existingId) {
        const created = await prisma.masterTeacher.create({
          data: {
            name,
            nip,
            email,
            phone,
            department,
            notes,
            linkedTeacherId,
          },
          select: { id: true },
        });
        masterByEmail.set(email, created.id);
        createdCount++;
      } else if (mode === "upsert") {
        await prisma.masterTeacher.update({
          where: { id: existingId },
          data: {
            name,
            nip,
            phone,
            department,
            notes,
            ...(linkedTeacherId ? { linkedTeacherId } : {}),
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
        action: "IMPORT_MASTER_TEACHERS",
        entityType: "MasterTeacher",
        summary: `Impor Database Guru (${parsed.format}): ${createdCount} baru, ${updatedCount} diperbarui, ${skippedCount} dilewati, ${errors.length} error.`,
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
      message: `Impor Database Guru selesai: ${createdCount} baru${
        updatedCount > 0 ? `, ${updatedCount} diperbarui` : ""
      }${skippedCount > 0 ? `, ${skippedCount} dilewati` : ""}${
        errors.length > 0 ? `, ${errors.length} error` : ""
      }.`,
    });
  } catch (err) {
    if (err instanceof SpreadsheetError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("[POST /api/admin/database/teachers/import]", err);
    return NextResponse.json(
      { error: "Gagal mengimpor Database Guru Master." },
      { status: 500 }
    );
  }
}
