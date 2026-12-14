import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdminApi } from "@/lib/auth";
import { adminTeacherCreateSchema } from "@/lib/validation";
import { getAllStudentConsolidations } from "@/lib/consolidation";
import { recordAuditLog } from "@/lib/audit";
import { getGlobalSystemSettings } from "@/lib/system-settings";

export async function GET() {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const [accounts, auditLogs] = await Promise.all([
    prisma.teacher.findMany({
      orderBy: [{ role: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        nip: true,
        email: true,
        role: true,
        isActive: true,
        schoolName: true,
        schoolAddress: true,
        createdAt: true,
        _count: {
          select: {
            students: true,
            dudiPartners: true,
            learningObjectives: true,
          },
        },
      },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        teacherId: true,
        studentId: true,
        actorRole: true,
        actorLabel: true,
        action: true,
        entityType: true,
        summary: true,
        createdAt: true,
      },
    }),
  ]);

  const perTeacherStudents = await Promise.all(
    accounts.map(async (acc) => {
      const list = await getAllStudentConsolidations(acc.id);
      return list.map((item) => ({
        ...item,
        ownerTeacher: {
          id: acc.id,
          name: acc.name,
          email: acc.email,
        },
      }));
    })
  );

  const schoolStudents = perTeacherStudents.flat();
  const totalDudi = accounts.reduce(
    (acc, a) => acc + a._count.dudiPartners,
    0
  );

  return NextResponse.json({
    admin,
    kpi: {
      totalAccounts: accounts.length,
      totalTeachers: accounts.filter((a) => a.role !== "ADMIN").length,
      totalAdmins: accounts.filter((a) => a.role === "ADMIN").length,
      activeAccounts: accounts.filter((a) => a.isActive).length,
      totalStudents: schoolStudents.length,
      totalDudi,
      totalBelowPassing: schoolStudents.filter((s) => s.hasBelowPassingTp)
        .length,
      totalFinalized: schoolStudents.filter((s) => s.isFinalized).length,
      totalTrs: schoolStudents.filter((s) => s.isTrsRotation).length,
    },
    accounts,
    schoolStudents,
    auditLogs,
  });
}

export async function POST(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = adminTeacherCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data akun tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const email = d.email.toLowerCase();
    const passwordHash = await hashPassword(d.password);
    const sys = await getGlobalSystemSettings();

    const created = await prisma.teacher.create({
      data: {
        name: d.name,
        nip: d.nip ?? "",
        email,
        passwordHash,
        role: d.role,
        isActive: true,
        sessionVersion: 1,
        schoolName: d.schoolName?.trim() || sys.schoolName || admin.schoolName,
        schoolAddress:
          d.schoolAddress?.trim() || sys.schoolAddress || admin.schoolAddress,
        assessmentConfig: {
          create: {
            minPassingScore: sys.defaultKkm.minPassingScore,
            followUpThreshold: sys.defaultKkm.followUpThreshold,
            predicateMode: sys.defaultKkm.predicateMode,
            aggregationMode: sys.defaultKkm.aggregationMode,
            roundingMode: sys.defaultKkm.roundingMode,
            academicYear: sys.academicYear,
            cityName: sys.cityName,
            logoUrl: sys.logoUrl,
            letterheadUrl: sys.letterheadUrl,
          },
        },
      },
      select: {
        id: true,
        name: true,
        nip: true,
        email: true,
        role: true,
        isActive: true,
        schoolName: true,
        schoolAddress: true,
        createdAt: true,
      },
    });

    await prisma.masterTeacher.updateMany({
      where: { email, linkedTeacherId: null },
      data: { linkedTeacherId: created.id },
    });

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "TEACHER",
      actorLabel: `${admin.name} (Admin)`,
      action: "CREATE_TEACHER_ACCOUNT",
      entityType: "Teacher",
      entityId: created.id,
      summary: `Akun ${created.role} baru dibuat: ${created.name} (${created.email}).`,
    });

    return NextResponse.json({ account: created }, { status: 201 });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Email sudah terdaftar." },
        { status: 409 }
      );
    }
    console.error("POST /api/admin/teachers error:", err);
    return NextResponse.json(
      { error: "Gagal membuat akun guru baru." },
      { status: 500 }
    );
  }
}
