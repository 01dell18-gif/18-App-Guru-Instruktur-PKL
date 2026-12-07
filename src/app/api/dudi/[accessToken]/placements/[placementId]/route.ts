import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDudiApi } from "@/lib/auth";
import {
  calculateAverageRaw,
  calculateTaskScoreRaw,
  evaluatePredicate,
  generateAutoDescription,
  normalizeScoringConfig,
  roundScore,
} from "@/lib/scoring";

interface RouteContext {
  params: Promise<{ accessToken: string; placementId: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  const { accessToken, placementId } = await context.params;
  const { dudi, errorResponse } = await requireDudiApi(accessToken);
  if (errorResponse) return errorResponse;

  // Strict RBAC: placement MUST belong to this DUDI; NEVER read another DUDI's note
  const placement = await prisma.placement.findFirst({
    where: {
      id: placementId,
      dudiId: dudi.id,
    },
    include: {
      student: {
        select: {
          id: true,
          nis: true,
          name: true,
          className: true,
          concentration: true,
          programKeahlian: true,
          attendanceAndFinalNote: {
            select: { finalizedAt: true },
          },
        },
      },
      assessments: {
        where: { assessedByRole: "INSTRUCTOR" },
        orderBy: { taskNumber: "asc" },
        include: {
          details: true,
        },
      },
    },
  });

  if (!placement) {
    return NextResponse.json(
      { error: "Data penempatan murid tidak ditemukan di DUDI ini." },
      { status: 404 }
    );
  }

  const config = normalizeScoringConfig(dudi.teacher.assessmentConfig);

  const objectives = await prisma.learningObjective.findMany({
    where: {
      dudiId: dudi.id,
      assessorRole: "INSTRUCTOR",
    },
    orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
    include: {
      indicators: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  const enrichedObjectives = objectives.map((lo) => {
    const tasks = placement.assessments
      .filter((a) => a.learningObjectiveId === lo.id)
      .sort((a, b) => a.taskNumber - b.taskNumber)
      .map((a) => {
        const rawScore =
          a.details.length > 0
            ? calculateTaskScoreRaw(a.details.map((d) => d.value))
            : a.score;
        const displayScore = roundScore(rawScore, config.roundingMode);
        return {
          id: a.id,
          taskNumber: a.taskNumber,
          assessedAt: a.assessedAt.toISOString(),
          score: displayScore,
          rawScore,
          rubricMismatch:
            a.details.length > 0 && a.details.length !== lo.indicators.length,
          evaluation: evaluatePredicate(displayScore, config),
          notes: a.notes ?? "",
          followUpRecommendation: a.followUpRecommendation ?? "",
          details: a.details.map((d) => ({
            indicatorId: d.indicatorId,
            value: d.value === 1 ? (1 as const) : (0 as const),
            note: d.note ?? "",
          })),
        };
      });

    const rawAvg = calculateAverageRaw(tasks.map((t) => t.rawScore));
    const averageScore =
      rawAvg !== null ? roundScore(rawAvg, config.roundingMode) : null;
    const evaluation =
      averageScore !== null ? evaluatePredicate(averageScore, config) : null;

    const latestTask = tasks.length > 0 ? tasks[tasks.length - 1] : null;
    const detailLookup = new Map(
      latestTask?.details.map((d) => [d.indicatorId, d.value]) ?? []
    );
    const autoDescription = latestTask
      ? generateAutoDescription(
          lo.indicators
            .filter((ind) => detailLookup.has(ind.id))
            .map((ind) => ({
              value: detailLookup.get(ind.id)!,
              description: ind.description,
              category: ind.category,
            }))
        )
      : "Belum dilakukan penilaian.";

    return {
      id: lo.id,
      title: lo.title,
      description: lo.description,
      weight: lo.weight,
      defaultFollowUp: lo.defaultFollowUp,
      indicators: lo.indicators,
      tasks,
      averageScore,
      evaluation,
      autoDescription,
    };
  });

  return NextResponse.json({
    dudi: {
      id: dudi.id,
      name: dudi.name,
      instructorName: dudi.instructorName,
      schoolName: dudi.teacher.schoolName,
    },
    config,
    placement: {
      id: placement.id,
      jobTitle: placement.jobTitle,
      startDate: placement.startDate.toISOString(),
      endDate: placement.endDate.toISOString(),
      status: placement.status,
      rotationOrder: placement.rotationOrder,
      isFinalized: Boolean(placement.student.attendanceAndFinalNote?.finalizedAt),
      finalizedAt:
        placement.student.attendanceAndFinalNote?.finalizedAt?.toISOString() ??
        null,
      student: {
        id: placement.student.id,
        nis: placement.student.nis,
        name: placement.student.name,
        className: placement.student.className,
        concentration: placement.student.concentration,
        programKeahlian: placement.student.programKeahlian,
      },
      // Isolated per-placement note — NEVER exposes another DUDI's note in TRS
      instructorFinalNote: placement.instructorNote ?? "",
    },
    objectives: enrichedObjectives,
  });
}
