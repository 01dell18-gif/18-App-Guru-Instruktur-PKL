import { notFound, redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { matchesConcentration, normalizeConcentrationKey } from "@/lib/consolidation";
import { normalizeScoringConfig } from "@/lib/scoring";
import { resolveTeacherBranding } from "@/lib/branding-server";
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

  // Cegah kebocoran TP Guru lintas jurusan jika dudi.concentration kosong:
  // gunakan konsentrasi DUDI; jika kosong, ambil konsentrasi unik dari TP DUDI / murid ditempatkan.
  const dudiConc = dudi.concentration.trim();
  const inferredConcentrations = new Set<string>();
  if (dudiConc) {
    inferredConcentrations.add(dudiConc);
  } else {
    for (const lo of dudi.learningObjectives) {
      if (lo.concentration?.trim()) inferredConcentrations.add(lo.concentration.trim());
    }
    for (const pl of dudi.placements) {
      if (pl.student.concentration?.trim()) {
        inferredConcentrations.add(pl.student.concentration.trim());
      }
    }
  }
  const targetConcentrations = Array.from(inferredConcentrations);

  const teacherObjectives = rawTeacherObjectives.filter((lo) => {
    if (lo.dudiId === dudi.id) return true;
    if (!lo.concentration || lo.concentration.trim() === "") return true;
    if (targetConcentrations.length === 0) {
      // Tidak ada petunjuk jurusan: tampilkan hanya jika semua TP guru memiliki 1 jurusan yang sama
      const distinct = new Set(
        rawTeacherObjectives
          .map((x) => normalizeConcentrationKey(x.concentration))
          .filter(Boolean)
      );
      return distinct.size <= 1;
    }
    return targetConcentrations.some((c) => matchesConcentration(lo.concentration, c));
  });

  const rawCfg = dudi.teacher.assessmentConfig;
  const scoringConfig = normalizeScoringConfig(rawCfg);
  const branding = await resolveTeacherBranding(rawCfg);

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
      concentration: dudi.concentration || targetConcentrations[0] || "",
    },
    teacher: {
      id: dudi.teacher.id,
      name: dudi.teacher.name,
      nip: dudi.teacher.nip,
      schoolName: dudi.teacher.schoolName,
      schoolAddress: dudi.teacher.schoolAddress,
    },
    config: {
      ...scoringConfig,
      academicYear: rawCfg?.academicYear ?? "2025/2026",
      cityName: rawCfg?.cityName ?? "Jakarta",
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
