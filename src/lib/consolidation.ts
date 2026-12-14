import { prisma } from "./prisma";
import {
  calculateAverageRaw,
  calculateFinalAggregate,
  calculateTaskScoreRaw,
  evaluatePredicate,
  generateAutoDescription,
  generateDefaultFollowUp,
  normalizeScoringConfig,
  roundScore,
  type AssessorRole,
  type PredicateEvaluation,
  type ScoringConfig,
} from "./scoring";
import { getGlobalSystemSettings } from "./system-settings";

export interface ConsolidatedTask {
  id: string;
  taskNumber: number;
  assessedAt: string;
  score: number;
  rawScore: number;
  predicate: string;
  isCompetent: boolean;
  needsFollowUp: boolean;
  notes: string | null;
  followUpRecommendation: string | null;
  passedCount: number;
  totalIndicators: number;
  rubricMismatch: boolean; // True when indicator count changed after task was saved
}

export interface ConsolidatedObjectiveRow {
  rowKey: string;
  learningObjectiveId: string;
  placementId: string | null;
  dudiId: string | null;
  dudiName: string | null;
  rotationOrder: number | null;
  instructorName: string | null;
  title: string;
  description: string | null;
  assessorRole: AssessorRole;
  weight: number;
  indicatorCount: number;
  tasks: ConsolidatedTask[];
  latestTaskNumber: number | null;
  averageScore: number | null;
  rawAverageScore: number | null;
  evaluation: PredicateEvaluation | null;
  defaultFollowUp: string | null;
  autoDescription: string;
  customDescription: string | null;
  finalDescription: string;
}

export interface StudentConsolidation {
  student: {
    id: string;
    nis: string;
    name: string;
    className: string;
    concentration: string;
    programKeahlian: string;
  };
  teacher: {
    id: string;
    name: string;
    nip: string;
    schoolName: string;
    schoolAddress: string;
    signatureUrl: string | null;
  };
  config: ScoringConfig & {
    academicYear: string;
    cityName: string;
    headmasterName: string;
    headmasterNip: string;
  };
  isTrsRotation: boolean;
  isFinalized: boolean;
  isComplete: boolean;
  placements: Array<{
    id: string;
    dudiId: string;
    dudiName: string;
    dudiAddress: string;
    instructorName: string;
    instructorContact: string;
    jobTitle: string;
    startDate: string;
    endDate: string;
    status: string;
    rotationOrder: number;
    instructorNote: string;
    instructorSignatureUrl: string | null;
  }>;
  instructorRows: ConsolidatedObjectiveRow[];
  teacherRows: ConsolidatedObjectiveRow[];
  allRows: ConsolidatedObjectiveRow[];
  progress: {
    instructorAssessed: number;
    instructorTotal: number;
    instructorPercent: number;
    teacherAssessed: number;
    teacherTotal: number;
    teacherPercent: number;
    overallAssessed: number;
    overallTotal: number;
    overallPercent: number;
  };
  finalScore: number | null;
  finalEvaluation: PredicateEvaluation | null;
  hasBelowPassingTp: boolean;
  belowPassingRows: ConsolidatedObjectiveRow[];
  attendance: {
    sickDays: number;
    permitDays: number;
    absentDays: number;
    teacherFinalNote: string;
    instructorFinalNote: string; // Effective consolidated note (teacher override or composed per-placement)
    instructorFinalNoteOverride: string;
    composedInstructorNote: string;
    customDescriptions: Record<string, string>;
    finalizedAt: string | null;
  };
}

function parseCustomDescriptions(
  raw: string | null | undefined
): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const result: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "string") result[k] = v;
      }
      return result;
    }
    return {};
  } catch {
    return {};
  }
}

/** Normalizes concentration name for exact matching (with safe Farmasi/Kefarmasian synonym). */
export function normalizeConcentrationKey(
  concentration: string | null | undefined
): string {
  if (!concentration) return "";
  return concentration
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(
      /^layanan penunjang farmasi klinis dan komunitas$/,
      "layanan penunjang kefarmasian klinis dan komunitas"
    );
}

/** Exact case-insensitive normalized match (with safe official Farmasi/Kefarmasian spelling synonym) */
export function matchesConcentration(
  tpConcentration: string | null | undefined,
  studentConcentration: string
): boolean {
  if (!tpConcentration || tpConcentration.trim() === "") return true;
  return (
    normalizeConcentrationKey(tpConcentration) ===
    normalizeConcentrationKey(studentConcentration)
  );
}

export async function getStudentConsolidation(
  studentId: string,
  teacherId?: string | null
): Promise<StudentConsolidation | null> {
  const student = await prisma.student.findFirst({
    where: teacherId ? { id: studentId, teacherId } : { id: studentId },
    include: {
      teacher: {
        include: {
          assessmentConfig: true,
        },
      },
      placements: {
        orderBy: [{ rotationOrder: "asc" }, { startDate: "asc" }],
        include: {
          dudi: {
            include: {
              learningObjectives: {
                where: { assessorRole: "INSTRUCTOR" },
                orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
                include: {
                  indicators: {
                    orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
                  },
                },
              },
            },
          },
          assessments: {
            orderBy: { taskNumber: "asc" },
            include: {
              details: {
                include: {
                  indicator: true,
                },
              },
            },
          },
        },
      },
      assessments: {
        where: { assessedByRole: "TEACHER" },
        orderBy: { taskNumber: "asc" },
        include: {
          details: {
            include: {
              indicator: true,
            },
          },
        },
      },
      attendanceAndFinalNote: true,
    },
  });

  if (!student) return null;

  const [rawCfg, sysSettings] = [
    student.teacher.assessmentConfig,
    await getGlobalSystemSettings(),
  ];
  const scoringConfig = normalizeScoringConfig(rawCfg);
  const fullConfig = {
    ...scoringConfig,
    academicYear: sysSettings.academicYear || rawCfg?.academicYear || "2025/2026",
    cityName: sysSettings.cityName || rawCfg?.cityName || "Klungkung",
    headmasterName: sysSettings.headmasterName,
    headmasterNip: sysSettings.headmasterNip,
  };

  const customDescriptions = parseCustomDescriptions(
    student.attendanceAndFinalNote?.customDescriptionsJson
  );

  const placementDudiIds = student.placements.map((p) => p.dudiId);
  const allTeacherObjectives = await prisma.learningObjective.findMany({
    where: {
      teacherId: student.teacherId,
      assessorRole: "TEACHER",
      OR: [
        { dudiId: null },
        ...(placementDudiIds.length > 0
          ? [{ dudiId: { in: placementDudiIds } }]
          : []),
      ],
    },
    orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
    include: {
      indicators: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  const matchedTeacherObjectives = allTeacherObjectives.filter((lo) => {
    if (lo.dudiId && placementDudiIds.includes(lo.dudiId)) return true;
    return matchesConcentration(lo.concentration, student.concentration);
  });

  const isTrsRotation = student.placements.length > 1;
  const instructorRows: ConsolidatedObjectiveRow[] = [];

  for (const placement of student.placements) {
    for (const lo of placement.dudi.learningObjectives) {
      const rowKey = `${placement.id}:${lo.id}`;
      const loAssessments = placement.assessments
        .filter(
          (a) =>
            a.learningObjectiveId === lo.id && a.assessedByRole === "INSTRUCTOR"
        )
        .sort((a, b) => a.taskNumber - b.taskNumber);

      const tasks: ConsolidatedTask[] = loAssessments.map((a) => {
        const passedCount = a.details.filter((d) => d.value === 1).length;
        const totalIndicators = a.details.length;
        // Compute unrounded ratio when details exist to eliminate double-rounding drift
        const rawScore =
          totalIndicators > 0
            ? calculateTaskScoreRaw(a.details.map((d) => d.value))
            : a.score;
        const displayScore = roundScore(rawScore, scoringConfig.roundingMode);
        const evalResult = evaluatePredicate(displayScore, scoringConfig);
        return {
          id: a.id,
          taskNumber: a.taskNumber,
          assessedAt: a.assessedAt.toISOString(),
          score: displayScore,
          rawScore,
          predicate: evalResult.predicate,
          isCompetent: evalResult.isCompetent,
          needsFollowUp: evalResult.needsFollowUp,
          notes: a.notes,
          followUpRecommendation: a.followUpRecommendation,
          passedCount,
          totalIndicators: totalIndicators || lo.indicators.length,
          rubricMismatch:
            totalIndicators > 0 && totalIndicators !== lo.indicators.length,
        };
      });

      const rawAverageScore = calculateAverageRaw(tasks.map((t) => t.rawScore));
      const averageScore =
        rawAverageScore !== null
          ? roundScore(rawAverageScore, scoringConfig.roundingMode)
          : null;
      const evaluation =
        averageScore !== null
          ? evaluatePredicate(averageScore, scoringConfig)
          : null;

      const latestAssessment =
        loAssessments.length > 0
          ? loAssessments[loAssessments.length - 1]
          : null;
      const latestOrderedDetails = latestAssessment
        ? [...latestAssessment.details]
            .sort((a, b) => a.indicator.orderIndex - b.indicator.orderIndex)
            .map((d) => ({
              value: d.value,
              description: d.indicator.description,
              category: d.indicator.category,
            }))
        : [];

      const autoDescription = generateAutoDescription(latestOrderedDetails);
      const customDescription =
        customDescriptions[rowKey] ?? customDescriptions[lo.id] ?? null;
      const finalDescription =
        customDescription && customDescription.trim().length > 0
          ? customDescription.trim()
          : autoDescription;

      const defaultFollowUp =
        averageScore !== null
          ? latestAssessment?.followUpRecommendation?.trim() ||
            generateDefaultFollowUp(
              averageScore,
              scoringConfig,
              lo.defaultFollowUp,
              "INSTRUCTOR"
            )
          : lo.defaultFollowUp;

      instructorRows.push({
        rowKey,
        learningObjectiveId: lo.id,
        placementId: placement.id,
        dudiId: placement.dudiId,
        dudiName: placement.dudi.name,
        rotationOrder: placement.rotationOrder,
        instructorName: placement.dudi.instructorName,
        title: lo.title,
        description: lo.description,
        assessorRole: "INSTRUCTOR",
        weight: lo.weight,
        indicatorCount: lo.indicators.length,
        tasks,
        latestTaskNumber: latestAssessment?.taskNumber ?? null,
        averageScore,
        rawAverageScore,
        evaluation,
        defaultFollowUp,
        autoDescription,
        customDescription,
        finalDescription,
      });
    }
  }

  const teacherRows: ConsolidatedObjectiveRow[] = [];

  for (const lo of matchedTeacherObjectives) {
    const rowKey = `teacher:${lo.id}`;
    const loAssessments = student.assessments
      .filter(
        (a) => a.learningObjectiveId === lo.id && a.assessedByRole === "TEACHER"
      )
      .sort((a, b) => a.taskNumber - b.taskNumber);

    const tasks: ConsolidatedTask[] = loAssessments.map((a) => {
      const passedCount = a.details.filter((d) => d.value === 1).length;
      const totalIndicators = a.details.length;
      const rawScore =
        totalIndicators > 0
          ? calculateTaskScoreRaw(a.details.map((d) => d.value))
          : a.score;
      const displayScore = roundScore(rawScore, scoringConfig.roundingMode);
      const evalResult = evaluatePredicate(displayScore, scoringConfig);
      return {
        id: a.id,
        taskNumber: a.taskNumber,
        assessedAt: a.assessedAt.toISOString(),
        score: displayScore,
        rawScore,
        predicate: evalResult.predicate,
        isCompetent: evalResult.isCompetent,
        needsFollowUp: evalResult.needsFollowUp,
        notes: a.notes,
        followUpRecommendation: a.followUpRecommendation,
        passedCount,
        totalIndicators: totalIndicators || lo.indicators.length,
        rubricMismatch:
          totalIndicators > 0 && totalIndicators !== lo.indicators.length,
      };
    });

    const rawAverageScore = calculateAverageRaw(tasks.map((t) => t.rawScore));
    const averageScore =
      rawAverageScore !== null
        ? roundScore(rawAverageScore, scoringConfig.roundingMode)
        : null;
    const evaluation =
      averageScore !== null
        ? evaluatePredicate(averageScore, scoringConfig)
        : null;

    const latestAssessment =
      loAssessments.length > 0 ? loAssessments[loAssessments.length - 1] : null;
    const latestOrderedDetails = latestAssessment
      ? [...latestAssessment.details]
          .sort((a, b) => a.indicator.orderIndex - b.indicator.orderIndex)
          .map((d) => ({
            value: d.value,
            description: d.indicator.description,
            category: d.indicator.category,
          }))
      : [];

    const autoDescription = generateAutoDescription(latestOrderedDetails);
    const customDescription =
      customDescriptions[rowKey] ?? customDescriptions[lo.id] ?? null;
    const finalDescription =
      customDescription && customDescription.trim().length > 0
        ? customDescription.trim()
        : autoDescription;

    const defaultFollowUp =
      averageScore !== null
        ? latestAssessment?.followUpRecommendation?.trim() ||
          generateDefaultFollowUp(
            averageScore,
            scoringConfig,
            lo.defaultFollowUp,
            "TEACHER"
          )
        : lo.defaultFollowUp;

    teacherRows.push({
      rowKey,
      learningObjectiveId: lo.id,
      placementId: student.placements[0]?.id ?? null,
      dudiId: lo.dudiId,
      dudiName: null,
      rotationOrder: null,
      instructorName: null,
      title: lo.title,
      description: lo.description,
      assessorRole: "TEACHER",
      weight: lo.weight,
      indicatorCount: lo.indicators.length,
      tasks,
      latestTaskNumber: latestAssessment?.taskNumber ?? null,
      averageScore,
      rawAverageScore,
      evaluation,
      defaultFollowUp,
      autoDescription,
      customDescription,
      finalDescription,
    });
  }

  const allRows = [...instructorRows, ...teacherRows];
  const scoredRows = allRows.filter(
    (r): r is ConsolidatedObjectiveRow & { rawAverageScore: number } =>
      r.rawAverageScore !== null
  );

  // Aggregate from unrounded TP averages to eliminate double-rounding drift
  const finalScore = calculateFinalAggregate(
    scoredRows.map((r) => ({ score: r.rawAverageScore, weight: r.weight })),
    scoringConfig
  );
  const finalEvaluation =
    finalScore !== null ? evaluatePredicate(finalScore, scoringConfig) : null;

  const belowPassingRows = allRows.filter(
    (r) => r.evaluation?.needsFollowUp === true
  );

  const instructorAssessed = instructorRows.filter(
    (r) => r.averageScore !== null
  ).length;
  const instructorTotal = instructorRows.length;
  const teacherAssessed = teacherRows.filter(
    (r) => r.averageScore !== null
  ).length;
  const teacherTotal = teacherRows.length;
  const overallAssessed = instructorAssessed + teacherAssessed;
  const overallTotal = instructorTotal + teacherTotal;
  const isComplete = overallTotal > 0 && overallAssessed === overallTotal;

  // Compose isolated per-placement instructor notes safely for TRS
  const composedParts = student.placements
    .filter((p) => Boolean(p.instructorNote && p.instructorNote.trim().length > 0))
    .map((p) =>
      isTrsRotation
        ? `Rotasi ${p.rotationOrder} (${p.dudi.name}): ${p.instructorNote!.trim()}`
        : p.instructorNote!.trim()
    );
  const composedInstructorNote = composedParts.join(" ");
  const instructorFinalNoteOverride =
    student.attendanceAndFinalNote?.instructorFinalNote?.trim() ?? "";
  const effectiveInstructorNote =
    instructorFinalNoteOverride || composedInstructorNote;

  const finalizedAt =
    student.attendanceAndFinalNote?.finalizedAt?.toISOString() ?? null;

  return {
    student: {
      id: student.id,
      nis: student.nis,
      name: student.name,
      className: student.className,
      concentration: student.concentration,
      programKeahlian: student.programKeahlian,
    },
    teacher: {
      id: student.teacher.id,
      name: student.teacher.name,
      nip: student.teacher.nip,
      schoolName: sysSettings.schoolName || student.teacher.schoolName,
      schoolAddress: sysSettings.schoolAddress || student.teacher.schoolAddress,
      signatureUrl: student.teacher.signatureUrl ?? null,
    },
    config: fullConfig,
    isTrsRotation,
    isFinalized: finalizedAt !== null,
    isComplete,
    placements: student.placements.map((p) => ({
      id: p.id,
      dudiId: p.dudiId,
      dudiName: p.dudi.name,
      dudiAddress: p.dudi.address,
      instructorName: p.dudi.instructorName,
      instructorContact: p.dudi.instructorContact,
      jobTitle: p.jobTitle,
      startDate: p.startDate.toISOString(),
      endDate: p.endDate.toISOString(),
      status: p.status,
      rotationOrder: p.rotationOrder,
      instructorNote: p.instructorNote ?? "",
      instructorSignatureUrl: p.dudi.instructorSignatureUrl ?? null,
    })),
    instructorRows,
    teacherRows,
    allRows,
    progress: {
      instructorAssessed,
      instructorTotal,
      instructorPercent:
        instructorTotal === 0
          ? 0
          : Math.round((instructorAssessed / instructorTotal) * 100),
      teacherAssessed,
      teacherTotal,
      teacherPercent:
        teacherTotal === 0
          ? 0
          : Math.round((teacherAssessed / teacherTotal) * 100),
      overallAssessed,
      overallTotal,
      overallPercent:
        overallTotal === 0
          ? 0
          : Math.round((overallAssessed / overallTotal) * 100),
    },
    finalScore,
    finalEvaluation,
    hasBelowPassingTp:
      belowPassingRows.length > 0 || finalEvaluation?.needsFollowUp === true,
    belowPassingRows,
    attendance: {
      sickDays: student.attendanceAndFinalNote?.sickDays ?? 0,
      permitDays: student.attendanceAndFinalNote?.permitDays ?? 0,
      absentDays: student.attendanceAndFinalNote?.absentDays ?? 0,
      teacherFinalNote: student.attendanceAndFinalNote?.teacherFinalNote ?? "",
      instructorFinalNote: effectiveInstructorNote,
      instructorFinalNoteOverride,
      composedInstructorNote,
      customDescriptions,
      finalizedAt,
    },
  };
}

export async function getAllStudentConsolidations(
  teacherId?: string | null
): Promise<StudentConsolidation[]> {
  const students = await prisma.student.findMany({
    where: teacherId ? { teacherId } : undefined,
    select: { id: true, teacherId: true },
    orderBy: [{ className: "asc" }, { name: "asc" }],
  });
  const results = await Promise.all(
    students.map((s) => getStudentConsolidation(s.id, s.teacherId))
  );
  return results.filter((r): r is StudentConsolidation => r !== null);
}
