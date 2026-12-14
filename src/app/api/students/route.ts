import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { encryptPin, generatePinCode, requireTeacherApi } from "@/lib/auth";
import { getAllStudentConsolidations } from "@/lib/consolidation";
import { studentCreateSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { getGlobalSystemSettings } from "@/lib/system-settings";

export async function GET(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const isAdmin = teacher.role === "ADMIN";
  const url = new URL(req.url);
  const requestedTeacherId = url.searchParams.get("teacherId")?.trim();
  const scopeTeacherId = isAdmin
    ? requestedTeacherId && requestedTeacherId !== "ALL"
      ? requestedTeacherId
      : null
    : teacher.id;

  const [students, teacherOptions, sysSettings] = await Promise.all([
    getAllStudentConsolidations(scopeTeacherId),
    isAdmin
      ? prisma.teacher.findMany({
          where: { role: "TEACHER" },
          orderBy: [{ name: "asc" }],
          select: { id: true, name: true, role: true, isActive: true },
        })
      : Promise.resolve([]),
    getGlobalSystemSettings(),
  ]);

  return NextResponse.json({
    students,
    isAdminScope: isAdmin,
    viewerId: teacher.id,
    teacherOptions,
    portalBaseUrl: sysSettings.portalBaseUrl,
  });
}

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = studentCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data murid tidak valid" },
        { status: 400 }
      );
    }

    const { teacherId: requestedOwnerId, portalPin: rawPortalPin, ...studentData } =
      parsed.data;
    let ownerTeacherId = teacher.id;
    if (teacher.role === "ADMIN") {
      if (!requestedOwnerId) {
        return NextResponse.json(
          {
            error:
              "Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih Guru Pembimbing pemilik terlebih dahulu.",
          },
          { status: 400 }
        );
      }
      const targetTeacher = await prisma.teacher.findUnique({
        where: { id: requestedOwnerId },
        select: { id: true, role: true },
      });
      if (!targetTeacher) {
        return NextResponse.json(
          { error: "Guru pembimbing tujuan tidak ditemukan." },
          { status: 404 }
        );
      }
      if (targetTeacher.role !== "TEACHER") {
        return NextResponse.json(
          {
            error:
              "Akun Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih akun Guru Pembimbing.",
          },
          { status: 400 }
        );
      }
      ownerTeacherId = targetTeacher.id;
    }

    const plainPortalPin = rawPortalPin ?? generatePinCode();
    const student = await prisma.student.create({
      data: {
        ...studentData,
        portalPin: encryptPin(plainPortalPin),
        portalPinVersion: 1,
        teacherId: ownerTeacherId,
        attendanceAndFinalNote: {
          create: { sickDays: 0, permitDays: 0, absentDays: 0 },
        },
      },
    });

    await recordAuditLog({
      teacherId: ownerTeacherId,
      studentId: student.id,
      actorRole: teacher.role === "ADMIN" ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "CREATE_STUDENT",
      entityType: "Student",
      entityId: student.id,
      summary: `Murid "${student.name}" (NIS ${student.nis}, ${student.className}) ditambahkan${
        rawPortalPin ? " dengan PIN Portal khusus" : ""
      }.`,
    });

    return NextResponse.json({ student, portalPin: plainPortalPin }, { status: 201 });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "NIS murid sudah terdaftar pada Guru Pembimbing tersebut." },
        { status: 409 }
      );
    }
    console.error("POST /api/students error:", err);
    return NextResponse.json(
      { error: "Gagal menambahkan data murid." },
      { status: 500 }
    );
  }
}
