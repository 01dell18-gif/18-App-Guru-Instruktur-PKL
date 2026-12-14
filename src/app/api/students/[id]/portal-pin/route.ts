import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  decryptPin,
  encryptPin,
  generatePinCode,
  requireTeacherApi,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const rotateSchema = z.object({
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "PIN Portal Murid harus tepat 6 digit angka.")
    .optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const student = await prisma.student.findFirst({
    where: teacher.role === "ADMIN" ? { id } : { id, teacherId: teacher.id },
    select: {
      id: true,
      nis: true,
      name: true,
      portalPin: true,
      portalPinLockedUntil: true,
    },
  });
  if (!student) {
    return NextResponse.json(
      { error: "Data murid tidak ditemukan." },
      { status: 404 }
    );
  }

  let plainPin = "";
  if (student.portalPin) {
    plainPin = decryptPin(student.portalPin);
  }
  if (!/^\d{6}$/.test(plainPin)) {
    plainPin = generatePinCode();
    await prisma.student.update({
      where: { id: student.id },
      data: { portalPin: encryptPin(plainPin) },
    });
  }

  return NextResponse.json({
    nis: student.nis,
    name: student.name,
    portalPin: plainPin,
    lockedUntil: student.portalPinLockedUntil?.toISOString() ?? null,
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const student = await prisma.student.findFirst({
    where: teacher.role === "ADMIN" ? { id } : { id, teacherId: teacher.id },
    select: { id: true, nis: true, name: true, teacherId: true },
  });
  if (!student) {
    return NextResponse.json(
      { error: "Data murid tidak ditemukan." },
      { status: 404 }
    );
  }

  let raw: unknown = {};
  try {
    raw = await req.json();
  } catch {
    raw = {};
  }

  const parsed = rotateSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "PIN tidak valid." },
      { status: 400 }
    );
  }

  const nextPin = parsed.data.pinCode ?? generatePinCode();
  await prisma.student.update({
    where: { id: student.id },
    data: {
      portalPin: encryptPin(nextPin),
      portalPinVersion: { increment: 1 },
      failedPortalPinAttempts: 0,
      portalPinLockedUntil: null,
    },
  });

  await recordAuditLog({
    teacherId: student.teacherId,
    studentId: student.id,
    actorRole: teacher.role,
    actorLabel: teacher.name,
    action: "ROTATE_STUDENT_PORTAL_PIN",
    entityType: "Student",
    entityId: student.id,
    summary: `PIN Portal Murid untuk ${student.name} (NIS ${student.nis}) diperbarui dan sesi lama dicabut.`,
  });

  return NextResponse.json({
    ok: true,
    nis: student.nis,
    portalPin: nextPin,
    message: "PIN Portal Murid baru berhasil dibuat & sesi lama dicabut.",
  });
}
