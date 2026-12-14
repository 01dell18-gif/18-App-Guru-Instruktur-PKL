import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptPin, requireTeacherApi } from "@/lib/auth";
import { getAllStudentConsolidations } from "@/lib/consolidation";
import { normalizeScoringConfig } from "@/lib/scoring";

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

  const [consolidations, dudiPartnersRaw, rawConfig, rubricCount, teacherOptions] =
    await Promise.all([
      getAllStudentConsolidations(scopeTeacherId),
      prisma.dudiPartner.findMany({
        where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
        orderBy: { name: "asc" },
        include: {
          teacher: { select: { id: true, name: true, schoolName: true } },
          _count: {
            select: {
              placements: true,
              learningObjectives: { where: { assessorRole: "INSTRUCTOR" } },
            },
          },
        },
      }),
      prisma.assessmentConfig.findUnique({
        where: { teacherId: scopeTeacherId ?? teacher.id },
      }),
      prisma.learningObjective.count({
        where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
      }),
      isAdmin
        ? prisma.teacher.findMany({
            where: { role: "TEACHER" },
            orderBy: [{ name: "asc" }],
            select: { id: true, name: true, role: true, isActive: true },
          })
        : Promise.resolve([]),
    ]);

  const dudiPartners = dudiPartnersRaw.map((d) => ({
    ...d,
    pinCode: decryptPin(d.pinCode),
  }));

  const config = normalizeScoringConfig(rawConfig);
  const belowPassingStudents = consolidations.filter((c) => c.hasBelowPassingTp);
  const trsCount = consolidations.filter((c) => c.isTrsRotation).length;
  const finalizedCount = consolidations.filter((c) => c.isFinalized).length;
  const avgCompletion =
    consolidations.length === 0
      ? 0
      : Math.round(
          consolidations.reduce((acc, c) => acc + c.progress.overallPercent, 0) /
            consolidations.length
        );

  return NextResponse.json({
    teacher,
    isAdminScope: isAdmin,
    teacherOptions,
    config: {
      ...config,
      academicYear: rawConfig?.academicYear ?? "2025/2026",
      cityName: rawConfig?.cityName ?? "Jakarta",
    },
    kpi: {
      totalStudents: consolidations.length,
      trsStudents: trsCount,
      totalDudi: dudiPartners.length,
      totalRubrics: rubricCount,
      belowPassingCount: belowPassingStudents.length,
      finalizedCount,
      avgCompletion,
    },
    students: consolidations,
    belowPassingStudents,
    dudiPartners,
  });
}
