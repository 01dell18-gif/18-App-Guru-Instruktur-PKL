import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { normalizeScoringConfig } from "@/lib/scoring";
import { resolveTeacherBranding } from "@/lib/branding-server";
import { getGlobalSystemSettings } from "@/lib/system-settings";
import {
  matchTeacherObjectivesForDudi,
  resolveDudiDisplayConcentration,
} from "@/lib/dudi-matching";
import { buildDudiRubricWordHtml } from "@/lib/word-export";

export async function GET(
  _req: Request,
  context: { params: Promise<{ dudiId: string }> }
) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { dudiId } = await context.params;
  const dudi = await prisma.dudiPartner.findFirst({
    where:
      teacher.role === "ADMIN"
        ? { id: dudiId }
        : { id: dudiId, teacherId: teacher.id },
    include: {
      teacher: { include: { assessmentConfig: true } },
      learningObjectives: {
        where: { assessorRole: "INSTRUCTOR" },
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: {
          indicators: { orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }] },
        },
      },
      placements: {
        orderBy: [
          { status: "asc" },
          { rotationOrder: "asc" },
          { student: { name: "asc" } },
        ],
        include: {
          student: {
            select: {
              id: true,
              nis: true,
              name: true,
              className: true,
              programKeahlian: true,
              concentration: true,
            },
          },
        },
      },
    },
  });

  if (!dudi) {
    return NextResponse.json(
      { error: "Mitra DUDI tidak ditemukan." },
      { status: 404 }
    );
  }

  const rawTeacherObjectives = await prisma.learningObjective.findMany({
    where: {
      teacherId: dudi.teacherId,
      assessorRole: "TEACHER",
      OR: [{ dudiId: dudi.id }, { dudiId: null }],
    },
    orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
    include: {
      indicators: { orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }] },
    },
  });

  const placedStudentConcs = dudi.placements.map((pl) => pl.student.concentration);
  const teacherObjectives = matchTeacherObjectivesForDudi(
    dudi,
    dudi.learningObjectives,
    placedStudentConcs,
    rawTeacherObjectives
  );
  const resolvedDisplay = resolveDudiDisplayConcentration(
    dudi,
    dudi.learningObjectives,
    placedStudentConcs
  );

  const rawCfg = dudi.teacher.assessmentConfig;
  const scoringConfig = normalizeScoringConfig(rawCfg);
  const [branding, sysSettings] = await Promise.all([
    resolveTeacherBranding(rawCfg),
    getGlobalSystemSettings(),
  ]);

  const mapObjective = (
    lo: (typeof dudi.learningObjectives)[number]
  ) => ({
    id: lo.id,
    title: lo.title,
    description: lo.description,
    assessorRole: (lo.assessorRole === "TEACHER" ? "TEACHER" : "INSTRUCTOR") as
      | "TEACHER"
      | "INSTRUCTOR",
    concentration: lo.concentration,
    templateGroup: lo.templateGroup,
    weight: lo.weight,
    defaultFollowUp: lo.defaultFollowUp,
    indicators: lo.indicators.map((ind) => ({
      id: ind.id,
      category: ind.category,
      description: ind.description,
    })),
  });

  const html = buildDudiRubricWordHtml({
    dudi: {
      id: dudi.id,
      name: dudi.name,
      address: dudi.address,
      instructorName: dudi.instructorName,
      instructorContact: dudi.instructorContact,
      concentration: resolvedDisplay.concentration || dudi.concentration || "",
      instructorSignatureUrl: dudi.instructorSignatureUrl,
    },
    teacher: {
      id: dudi.teacher.id,
      name: dudi.teacher.name,
      nip: dudi.teacher.nip,
      schoolName: sysSettings.schoolName || dudi.teacher.schoolName,
      schoolAddress: sysSettings.schoolAddress || dudi.teacher.schoolAddress,
      signatureUrl: dudi.teacher.signatureUrl,
    },
    config: {
      ...scoringConfig,
      academicYear:
        sysSettings.academicYear || rawCfg?.academicYear || "2026/2027",
      cityName: sysSettings.cityName || rawCfg?.cityName || "Klungkung",
      headmasterName: sysSettings.headmasterName,
      headmasterNip: sysSettings.headmasterNip,
    },
    letterheadUrl: branding.letterheadUrl,
    instructorObjectives: dudi.learningObjectives.map(mapObjective),
    teacherObjectives: teacherObjectives.map(mapObjective),
    placements: dudi.placements.map((p) => ({
      id: p.id,
      jobTitle: p.jobTitle,
      startDate: p.startDate.toISOString(),
      endDate: p.endDate.toISOString(),
      status: p.status,
      rotationOrder: p.rotationOrder,
      student: p.student,
    })),
    printedDateIso: new Date().toISOString(),
  });

  const safeDudi =
    dudi.name
      .replace(/[^A-Za-z0-9\-_ ]+/g, "")
      .trim()
      .replace(/\s+/g, "_")
      .slice(0, 48) || "DUDI_PKL";

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "application/msword; charset=utf-8",
      "Content-Disposition": `attachment; filename="Rubrik_TP_${safeDudi}.doc"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
