import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDudiApi } from "@/lib/auth";
import {
  calculateAverageRaw,
  calculateTaskScoreRaw,
  evaluatePredicate,
  getEffectiveFollowUpThreshold,
  normalizeScoringConfig,
  roundScore,
} from "@/lib/scoring";

interface RouteContext {
  params: Promise<{ accessToken: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  const { accessToken } = await context.params;
  const { dudi, errorResponse } = await requireDudiApi(accessToken);
  if (errorResponse) return errorResponse;

  const config = normalizeScoringConfig(dudi.teacher.assessmentConfig);
  const followUpLimit = getEffectiveFollowUpThreshold(config);

  const [objectives, placements] = await Promise.all([
    prisma.learningObjective.findMany({
      where: {
        dudiId: dudi.id,
        assessorRole: "INSTRUCTOR",
      },
      orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        title: true,
        weight: true,
        _count: { select: { indicators: true } },
      },
    }),
    prisma.placement.findMany({
      where: { dudiId: dudi.id },
      orderBy: [{ status: "asc" }, { student: { name: "asc" } }],
      include: {
        student: {
          select: {
            id: true,
            nis: true,
            name: true,
            className: true,
            concentration: true,
            attendanceAndFinalNote: { select: { finalizedAt: true } },
            _count: { select: { placements: true } },
          },
        },
        assessments: {
          where: { assessedByRole: "INSTRUCTOR" },
          orderBy: { taskNumber: "asc" },
          include: {
            details: { select: { value: true } },
          },
        },
      },
    }),
  ]);

  const studentCards = placements.map((p) => {
    let assessedTpCount = 0;
    const rawTpAverages: number[] = [];
    const belowPassingTitles: string[] = [];

    for (const lo of objectives) {
      const tasks = p.assessments.filter((a) => a.learningObjectiveId === lo.id);
      if (tasks.length > 0) {
        assessedTpCount++;
        const rawScores = tasks.map((t) =>
          t.details.length > 0
            ? calculateTaskScoreRaw(t.details.map((d) => d.value))
            : t.score
        );
        const rawAvg = calculateAverageRaw(rawScores);
        if (rawAvg !== null) {
          rawTpAverages.push(rawAvg);
          const roundedTpAvg = roundScore(rawAvg, config.roundingMode);
          if (roundedTpAvg < followUpLimit) {
            belowPassingTitles.push(lo.title);
          }
        }
      }
    }

    const rawOverall = calculateAverageRaw(rawTpAverages);
    const overallDudiAvg =
      rawOverall !== null ? roundScore(rawOverall, config.roundingMode) : null;
    const evaluation =
      overallDudiAvg !== null ? evaluatePredicate(overallDudiAvg, config) : null;

    return {
      placementId: p.id,
      jobTitle: p.jobTitle,
      startDate: p.startDate.toISOString(),
      endDate: p.endDate.toISOString(),
      status: p.status,
      rotationOrder: p.rotationOrder,
      isTrsRotation: p.student._count.placements > 1,
      isFinalized: Boolean(p.student.attendanceAndFinalNote?.finalizedAt),
      student: {
        id: p.student.id,
        nis: p.student.nis,
        name: p.student.name,
        className: p.student.className,
        concentration: p.student.concentration,
      },
      assessedTpCount,
      totalTpCount: objectives.length,
      progressPercent:
        objectives.length === 0
          ? 0
          : Math.round((assessedTpCount / objectives.length) * 100),
      totalTasks: p.assessments.length,
      overallDudiAvg,
      evaluation,
      hasBelowPassingTp:
        belowPassingTitles.length > 0 || evaluation?.needsFollowUp === true,
      belowPassingTitles,
    };
  });

  return NextResponse.json({
    dudi: {
      id: dudi.id,
      name: dudi.name,
      address: dudi.address,
      instructorName: dudi.instructorName,
      concentration: dudi.concentration,
      schoolName: dudi.teacher.schoolName,
      teacherName: dudi.teacher.name,
    },
    config,
    objectivesCount: objectives.length,
    students: studentCards,
  });
}
