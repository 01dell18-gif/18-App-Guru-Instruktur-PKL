import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  decryptPin,
  encryptPin,
  generateAccessToken,
  generatePinCode,
  requireTeacherApi,
} from "@/lib/auth";
import {
  normalizePhoneInput,
  parseSpreadsheetFile,
  pickCell,
  SpreadsheetError,
} from "@/lib/spreadsheet";
import { clearRateLimitPrefix } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";

const HEADER_HINTS = [
  "nama dudi",
  "nama dunia kerja",
  "dudi",
  "alamat",
  "nama instruktur",
  "instruktur",
  "no whatsapp",
  "whatsapp",
  "bidang",
  "konsentrasi",
  "pin",
];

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

    const existingList = await prisma.dudiPartner.findMany({
      where: isAdmin ? undefined : { teacherId: teacher.id },
      select: { id: true, teacherId: true, name: true, pinCode: true },
    });
    const dudiMap = new Map(
      existingList.map((d) => [
        `${d.teacherId}:${d.name.trim().toLowerCase()}`,
        { id: d.id, plainPin: decryptPin(d.pinCode) },
      ])
    );

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors: Array<{ row: number; message: string }> = [];
    const warnings: Array<{ row: number; message: string }> = [];

    for (const row of parsed.rows) {
      const name = pickCell(row.values, [
        "nama dudi",
        "nama dunia kerja",
        "dunia kerja",
        "mitra dudi",
        "dudi",
        "nama",
      ]).trim();
      const instructorName = pickCell(row.values, [
        "nama instruktur",
        "instruktur dudi",
        "instruktur",
        "pembimbing industri",
        "pembimbing dudi",
      ]).trim();
      const address = pickCell(row.values, ["alamat dudi", "alamat"])
        .trim()
        .slice(0, 300);
      const instructorContact = normalizePhoneInput(
        pickCell(row.values, [
          "no whatsapp instruktur",
          "no whatsapp",
          "whatsapp",
          "no wa",
          "wa",
          "telepon",
          "no hp",
          "kontak",
        ])
      ).slice(0, 60);
      const concentration = pickCell(row.values, [
        "bidang konsentrasi",
        "konsentrasi keahlian",
        "konsentrasi",
        "bidang",
        "jurusan",
      ])
        .trim()
        .slice(0, 160);
      const rawPin = pickCell(row.values, [
        "pin 6 digit",
        "pin akses",
        "pin",
      ])
        .trim()
        .replace(/\s+/g, "");

      if (/^contoh\s*:/i.test(name)) {
        skippedCount++;
        warnings.push({
          row: row.rowNumber,
          message: `Baris contoh template ("${name}") dilewati otomatis.`,
        });
        continue;
      }

      if (name.length < 2 || name.length > 160) {
        errors.push({
          row: row.rowNumber,
          message: "Nama DUDI wajib diisi (minimal 2 karakter).",
        });
        continue;
      }
      if (instructorName.length < 2 || instructorName.length > 120) {
        errors.push({
          row: row.rowNumber,
          message: `Nama Instruktur untuk "${name}" wajib diisi (minimal 2 karakter).`,
        });
        continue;
      }
      if (rawPin && !/^\d{6}$/.test(rawPin)) {
        errors.push({
          row: row.rowNumber,
          message: `PIN untuk "${name}" harus tepat 6 digit angka atau kosongkan untuk acak otomatis (ditemukan: "${rawPin}").`,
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

      const key = `${ownerId}:${name.toLowerCase()}`;
      const existing = dudiMap.get(key);

      if (!existing) {
        const plainPin = rawPin || generatePinCode();
        const created = await prisma.dudiPartner.create({
          data: {
            teacherId: ownerId,
            name,
            address,
            instructorName,
            instructorContact,
            concentration,
            accessToken: generateAccessToken(name),
            pinCode: encryptPin(plainPin),
            pinVersion: 1,
          },
          select: { id: true },
        });
        dudiMap.set(key, { id: created.id, plainPin });
        createdCount++;
      } else if (mode === "upsert") {
        const pinChanged = Boolean(rawPin && rawPin !== existing.plainPin);
        await prisma.dudiPartner.update({
          where: { id: existing.id },
          data: {
            name,
            address,
            instructorName,
            instructorContact,
            concentration,
            ...(pinChanged
              ? {
                  pinCode: encryptPin(rawPin),
                  pinVersion: { increment: 1 },
                  failedPinAttempts: 0,
                  pinLockedUntil: null,
                }
              : {}),
          },
        });
        if (pinChanged) {
          clearRateLimitPrefix(`dudi-pin:${existing.id}:`);
          existing.plainPin = rawPin;
        }
        updatedCount++;
      } else {
        skippedCount++;
      }
    }

    if (createdCount > 0 || updatedCount > 0) {
      await recordAuditLog({
        teacherId: defaultOwnerId,
        actorRole: isAdmin ? "ADMIN" : "TEACHER",
        actorLabel: teacher.name,
        action: "IMPORT_DUDIS",
        entityType: "DudiPartner",
        summary: `Impor Excel DUDI (${parsed.format}): ${createdCount} baru, ${updatedCount} diperbarui, ${skippedCount} dilewati, ${errors.length} gagal.`,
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
      message: `Impor selesai: ${createdCount} mitra DUDI ditambahkan${
        updatedCount > 0 ? `, ${updatedCount} diperbarui` : ""
      }${skippedCount > 0 ? `, ${skippedCount} dilewati` : ""}${
        errors.length > 0 ? `, ${errors.length} baris error` : ""
      }.`,
    });
  } catch (err) {
    if (err instanceof SpreadsheetError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/dudi-partners/import error:", err);
    return NextResponse.json(
      { error: "Gagal memproses file impor data mitra DUDI." },
      { status: 500 }
    );
  }
}
