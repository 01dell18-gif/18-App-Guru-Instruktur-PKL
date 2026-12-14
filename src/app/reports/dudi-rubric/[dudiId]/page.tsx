import { notFound, redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeScoringConfig } from "@/lib/scoring";
import { resolveTeacherBranding } from "@/lib/branding-server";
import { getGlobalSystemSettings } from "@/lib/system-settings";
import {
  matchTeacherObjectivesForDudi,
  resolveDudiDisplayConcentration,
} from "@/lib/dudi-matching";
import {
  DudiRubricPrintClient,
  type DudiRubricPrintData,
  type RubricPrintMode,
} from "@/components/DudiRubricPrintClient";

export const dynamic = "force-dynamic";

export default async function DudiRubricReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ dudiId: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    redirect("/login");
  }

  const { dudiId } = await params;
  const { mode } = await searchParams;
  const initialMode: RubricPrintMode =
    mode === "matrix" || mode === "bundle" || mode === "instrument"
      ? mode
      : "instrument";

  const dudi = await prisma.dudiPartner.findFirst({
    where:
      teacher.role === "ADMIN"
        ? { id: dudiId }
        : { id: dudiId, teacherId: teacher.id },
    include: {
      teacher: {
        include: {
          assessmentConfig: true,
        },
      },
      learningObjectives: {
        where: { assessorRole: "INSTRUCTOR" },
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: {
          indicators: {
            orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
          },
        },
      },
      placements: {
        orderBy: [{ status: "asc" }, { rotationOrder: "asc" }, { student: { name: "asc" } }],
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
    notFound();
  }

  // Ambil TP Guru Pembimbing milik guru pemilik DUDI yang relevan dengan DUDI ini
  const rawTeacherObjectives = await prisma.learningObjective.findMany({
    where: {
      teacherId: dudi.teacherId,
      assessorRole: "TEACHER",
      OR: [{ dudiId: dudi.id }, { dudiId: null }],
    },
    orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
    include: {
      indicators: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
      },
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
  ): DudiRubricPrintData["instructorObjectives"][number] => ({
    id: lo.id,
    title: lo.title,
    description: lo.description,
    assessorRole: lo.assessorRole === "TEACHER" ? "TEACHER" : "INSTRUCTOR",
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

  const payload: DudiRubricPrintData = {
    dudi: {
      id: dudi.id,
      name: dudi.name,
      address: dudi.address,
      instructorName: dudi.instructorName,
      instructorContact: dudi.instructorContact,
      concentration:
        resolvedDisplay.concentration || dudi.concentration || "",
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
  };

  return <DudiRubricPrintClient data={payload} initialMode={initialMode} />;
}
