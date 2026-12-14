import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { encryptPin, generatePinCode, requireTeacherApi } from "@/lib/auth";
import { findProgramByConcentration } from "@/lib/concentrations";
import {
  parseFlexibleDate,
  parseSpreadsheetFile,
  pickCell,
  SpreadsheetError,
} from "@/lib/spreadsheet";
import { recordAuditLog } from "@/lib/audit";

const HEADER_HINTS = [
  "nis",
  "nama lengkap murid",
  "nama murid",
  "nama",
  "kelas",
  "program keahlian",
  "konsentrasi keahlian",
  "jurusan",
  "nama dudi",
];

function normalizeStatus(raw: string): "ACTIVE" | "ROTATED" | "COMPLETED" {
  const s = raw.trim().toLowerCase();
  if (s === "completed" || s === "tuntas" || s === "selesai") return "COMPLETED";
  if (s === "rotated" || s === "rotasi" || s === "selesai rotasi") return "ROTATED";
  return "ACTIVE";
}

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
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
    const defaultPortalPinRaw = String(formData.get("defaultPortalPin") ?? "").trim();
    if (defaultPortalPinRaw && !/^\d{6}$/.test(defaultPortalPinRaw)) {
      return NextResponse.json(
        { error: "PIN Awal Seragam harus tepat 6 digit angka." },
        { status: 400 }
      );
    }

    const isAdmin = teacher.role === "ADMIN";
    const fallbackTeacherIdRaw = String(formData.get("teacherId") ?? "").trim();
    let defaultOwnerId = isAdmin ? "" : teacher.id;

    const allTeachers = isAdmin
      ? await prisma.teacher.findMany({
          where: { role: "TEACHER" },
          select: { id: true, email: true, name: true },
        })
      : [];
    const teacherByEmail = new Map(
      allTeachers.map((t) => [t.email.trim().toLowerCase(), t.id])
    );

    if (isAdmin && fallbackTeacherIdRaw) {
      if (!allTeachers.some((t) => t.id === fallbackTeacherIdRaw)) {
        return NextResponse.json(
          {
            error:
              "Guru pembimbing tujuan tidak ditemukan atau merupakan akun Admin (Admin bukan Guru Pembimbing).",
          },
          { status: 400 }
        );
      }
      defaultOwnerId = fallbackTeacherIdRaw;
    }

    const parsed = await parseSpreadsheetFile(file, HEADER_HINTS);

    // Preload DUDIs & Students for fast in-memory matching
    const relevantDudis = await prisma.dudiPartner.findMany({
      where: isAdmin ? undefined : { teacherId: teacher.id },
      select: { id: true, teacherId: true, name: true },
    });
    const dudiMap = new Map<string, string>();
    for (const d of relevantDudis) {
      dudiMap.set(`${d.teacherId}:${d.name.trim().toLowerCase()}`, d.id);
    }

    const existingStudents = await prisma.student.findMany({
      where: isAdmin ? undefined : { teacherId: teacher.id },
      select: {
        id: true,
        teacherId: true,
        nis: true,
        attendanceAndFinalNote: { select: { finalizedAt: true } },
        placements: {
          select: { dudiId: true, rotationOrder: true },
        },
      },
    });
    const studentMap = new Map(
      existingStudents.map((s) => [
        `${s.teacherId}:${s.nis.trim().toLowerCase()}`,
        {
          id: s.id,
          finalized: Boolean(s.attendanceAndFinalNote?.finalizedAt),
          placementKeys: new Set(
            s.placements.map((p) => `${p.dudiId}:${p.rotationOrder}`)
          ),
        },
      ])
    );

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let placementCreatedCount = 0;
    const errors: Array<{ row: number; message: string }> = [];
    const warnings: Array<{ row: number; message: string }> = [];

    for (const row of parsed.rows) {
      const nis = pickCell(row.values, ["nis", "nomor induk", "nisn"]).trim();
      const name = pickCell(row.values, [
        "nama lengkap murid",
        "nama lengkap",
        "nama murid",
        "nama siswa",
        "nama",
      ]).trim();
      const className = pickCell(row.values, ["kelas", "rombel"]).trim();
      const concentration = pickCell(row.values, [
        "konsentrasi keahlian",
        "konsentrasi",
        "jurusan",
        "kompetensi keahlian",
      ]).trim();
      const rawProgram = pickCell(row.values, [
        "program keahlian",
        "program",
      ]).trim();
      const programKeahlian =
        rawProgram ||
        findProgramByConcentration(concentration) ||
        concentration;

      if (/^contoh\s*:/i.test(name)) {
        skippedCount++;
        warnings.push({
          row: row.rowNumber,
          message: `Baris contoh template ("${name}") dilewati otomatis.`,
        });
        continue;
      }

      const rawRowPin = pickCell(row.values, [
        "pin portal (6-digit opsional)",
        "pin portal murid",
        "pin portal",
        "pin akses",
        "pin",
      ]).trim();
      if (rawRowPin && !/^\d{6}$/.test(rawRowPin)) {
        errors.push({
          row: row.rowNumber,
          message: `PIN Portal untuk "${name}" harus tepat 6 digit angka (atau kosongkan).`,
        });
        continue;
      }

      if (nis.length < 2 || nis.length > 40) {
        errors.push({
          row: row.rowNumber,
          message: "NIS wajib diisi (2–40 karakter).",
        });
        continue;
      }
      if (name.length < 2 || name.length > 120) {
        errors.push({
          row: row.rowNumber,
          message: `Nama murid "${name || "-"}" wajib minimal 2 karakter.`,
        });
        continue;
      }
      if (className.length < 1 || className.length > 50) {
        errors.push({
          row: row.rowNumber,
          message: `Kelas untuk "${name}" wajib diisi.`,
        });
        continue;
      }
      if (concentration.length < 2 || concentration.length > 160) {
        errors.push({
          row: row.rowNumber,
          message: `Konsentrasi Keahlian untuk "${name}" wajib diisi.`,
        });
        continue;
      }

      let ownerId = defaultOwnerId;
      if (isAdmin) {
        const emailCell = pickCell(row.values, [
          "email guru pembimbing",
          "email guru",
          "guru email",
        ])
          .trim()
          .toLowerCase();
        if (emailCell) {
          const hitId = teacherByEmail.get(emailCell);
          if (!hitId) {
            errors.push({
              row: row.rowNumber,
              message: `Email guru "${emailCell}" tidak terdaftar sebagai akun Guru Pembimbing.`,
            });
            continue;
          }
          ownerId = hitId;
        } else if (!ownerId) {
          errors.push({
            row: row.rowNumber,
            message: `Pilih Guru Pembimbing tujuan atau isi kolom Email Guru Pembimbing untuk "${name}" (Admin bukan Guru Pembimbing).`,
          });
          continue;
        }
      }

      const key = `${ownerId}:${nis.toLowerCase()}`;
      let studentEntry = studentMap.get(key);
      let createdInThisRow = false;
      const dudiName = pickCell(row.values, [
        "nama dudi",
        "dudi",
        "dunia kerja",
        "tempat pkl",
      ]).trim();

      if (!studentEntry) {
        const plainInitialPin = rawRowPin || defaultPortalPinRaw || generatePinCode();
        const created = await prisma.student.create({
          data: {
            teacherId: ownerId,
            nis,
            name,
            className,
            programKeahlian: programKeahlian.slice(0, 120),
            concentration,
            portalPin: encryptPin(plainInitialPin),
            portalPinVersion: 1,
            attendanceAndFinalNote: {
              create: { sickDays: 0, permitDays: 0, absentDays: 0 },
            },
          },
          select: { id: true },
        });
        studentEntry = {
          id: created.id,
          finalized: false,
          placementKeys: new Set(),
        };
        studentMap.set(key, studentEntry);
        createdInThisRow = true;
        createdCount++;
      } else if (mode === "upsert") {
        if (studentEntry.finalized) {
          skippedCount++;
          warnings.push({
            row: row.rowNumber,
            message: `NIS ${nis} (${name}) dilewati karena rapor sudah difinalisasi & terkunci.`,
          });
          continue;
        }
        const explicitPin = rawRowPin || defaultPortalPinRaw;
        await prisma.student.update({
          where: { id: studentEntry.id },
          data: {
            name,
            className,
            programKeahlian: programKeahlian.slice(0, 120),
            concentration,
            ...(explicitPin
              ? {
                  portalPin: encryptPin(explicitPin),
                  portalPinVersion: { increment: 1 },
                  failedPortalPinAttempts: 0,
                  portalPinLockedUntil: null,
                }
              : {}),
          },
        });
        updatedCount++;
      } else {
        // In skip mode, still allow adding a NEW TRS rotation placement row if Nama DUDI is specified
        if (!dudiName) {
          skippedCount++;
          continue;
        }
      }

      // Optional Placement Import (supports TRS multiple rows with same NIS)
      if (dudiName) {
        if (studentEntry.finalized) {
          warnings.push({
            row: row.rowNumber,
            message: `Penempatan "${dudiName}" untuk ${name} dilewati karena rapor sudah difinalisasi.`,
          });
          continue;
        }
        const dudiId = dudiMap.get(`${ownerId}:${dudiName.toLowerCase()}`);
        if (!dudiId) {
          if (mode === "skip" && !createdInThisRow) skippedCount++;
          warnings.push({
            row: row.rowNumber,
            message: `Murid ${name} diproses, tetapi DUDI "${dudiName}" belum terdaftar pada pembimbing tersebut (penempatan dilewati).`,
          });
          continue;
        }

        const rawStart = pickCell(row.values, [
          "tanggal mulai",
          "tgl mulai",
          "mulai",
          "start date",
        ]);
        const rawEnd = pickCell(row.values, [
          "tanggal selesai",
          "tgl selesai",
          "selesai",
          "end date",
        ]);
        const rawRot = pickCell(row.values, ["urutan rotasi", "rotasi"]);
        const parsedRot = Number(rawRot);
        const rotationOrder =
          Number.isInteger(parsedRot) && parsedRot >= 1 && parsedRot <= 20
            ? parsedRot
            : 1;
        const jobTitle = pickCell(row.values, [
          "posisi bidang kerja",
          "posisi",
          "bidang kerja",
          "job title",
        ])
          .trim()
          .slice(0, 160);
        const status = normalizeStatus(pickCell(row.values, ["status"]));

        const placementKey = `${dudiId}:${rotationOrder}`;
        if (studentEntry.placementKeys.has(placementKey)) {
          if (mode === "skip") skippedCount++;
          continue;
        }

        const startDate = parseFlexibleDate(rawStart);
        const endDate = parseFlexibleDate(rawEnd);
        if (!startDate || !endDate || endDate < startDate) {
          warnings.push({
            row: row.rowNumber,
            message: `Penempatan ${name} di "${dudiName}" dilewati karena Tanggal Mulai/Selesai kosong atau tidak valid (gunakan YYYY-MM-DD).`,
          });
          continue;
        }

        await prisma.placement.create({
          data: {
            studentId: studentEntry.id,
            dudiId,
            jobTitle,
            startDate,
            endDate,
            rotationOrder,
            status,
          },
        });
        studentEntry.placementKeys.add(placementKey);
        placementCreatedCount++;
      }
    }

    if (createdCount > 0 || updatedCount > 0 || placementCreatedCount > 0) {
      await recordAuditLog({
        teacherId: defaultOwnerId,
        actorRole: isAdmin ? "ADMIN" : "TEACHER",
        actorLabel: teacher.name,
        action: "IMPORT_STUDENTS",
        entityType: "Student",
        summary: `Impor Excel murid (${parsed.format}): ${createdCount} baru, ${updatedCount} diperbarui, ${placementCreatedCount} penempatan baru, ${skippedCount} dilewati, ${errors.length} gagal.`,
      });
    }

    return NextResponse.json({
      format: parsed.format,
      totalRows: parsed.rows.length,
      createdCount,
      updatedCount,
      skippedCount,
      placementCreatedCount,
      errorCount: errors.length,
      errors: errors.slice(0, 50),
      warnings: warnings.slice(0, 50),
      message: `Impor selesai: ${createdCount} murid ditambahkan${
        updatedCount > 0 ? `, ${updatedCount} diperbarui` : ""
      }${placementCreatedCount > 0 ? `, ${placementCreatedCount} penempatan DUDI dibuat` : ""}${
        skippedCount > 0 ? `, ${skippedCount} dilewati` : ""
      }${errors.length > 0 ? `, ${errors.length} baris error` : ""}.`,
    });
  } catch (err) {
    if (err instanceof SpreadsheetError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/students/import error:", err);
    return NextResponse.json(
      { error: "Gagal memproses file impor data murid." },
      { status: 500 }
    );
  }
}
