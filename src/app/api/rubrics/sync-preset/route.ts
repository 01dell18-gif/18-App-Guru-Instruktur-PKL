import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { RUBRIC_PRESETS, type PresetId } from "@/lib/presets";
import { matchTeacherObjectivesForDudi } from "@/lib/dudi-matching";
import { recordAuditLog } from "@/lib/audit";

const syncSchema = z.object({
  dudiId: z.string().trim().optional(),
  objectiveId: z.string().trim().optional(),
});

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  let rawBody: unknown = {};
  try {
    rawBody = await req.json();
  } catch {
    rawBody = {};
  }

  const parsed = syncSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parameter sinkronisasi tidak valid." },
      { status: 400 }
    );
  }

  const { dudiId, objectiveId } = parsed.data;
  const isAdmin = teacher.role === "ADMIN";

  // Jika dudiId diberikan, kumpulkan TP Instruktur milik DUDI tsb DAN TP Guru Pembimbing yang cocok (dudiId: null atau dudiId)
  let scopedObjectiveIds: string[] | null = null;
  if (dudiId) {
    const dudi = await prisma.dudiPartner.findFirst({
      where: isAdmin ? { id: dudiId } : { id: dudiId, teacherId: teacher.id },
      include: {
        learningObjectives: {
          where: { assessorRole: "INSTRUCTOR" },
          select: {
            id: true,
            teacherId: true,
            dudiId: true,
            assessorRole: true,
            concentration: true,
            templateGroup: true,
            title: true,
          },
        },
        placements: {
          include: {
            student: { select: { concentration: true } },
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

    const teacherCandidates = await prisma.learningObjective.findMany({
      where: {
        teacherId: dudi.teacherId,
        assessorRole: "TEACHER",
        OR: [{ dudiId: dudi.id }, { dudiId: null }],
      },
      select: {
        id: true,
        teacherId: true,
        dudiId: true,
        assessorRole: true,
        concentration: true,
        templateGroup: true,
        title: true,
      },
    });

    const placedConcs = dudi.placements.map((p) => p.student.concentration);
    const matchedTeacherTps = matchTeacherObjectivesForDudi(
      dudi,
      dudi.learningObjectives,
      placedConcs,
      teacherCandidates
    );
    scopedObjectiveIds = Array.from(
      new Set([
        ...dudi.learningObjectives.map((o) => o.id),
        ...matchedTeacherTps.map((o) => o.id),
      ])
    );
  }

  const objectives = await prisma.learningObjective.findMany({
    where: {
      ...(isAdmin ? {} : { teacherId: teacher.id }),
      ...(objectiveId ? { id: objectiveId } : {}),
      ...(scopedObjectiveIds !== null
        ? { id: { in: scopedObjectiveIds } }
        : {}),
      templateGroup: { not: null },
    },
    include: {
      indicators: { orderBy: [{ orderIndex: "asc" }] },
      _count: { select: { assessments: true } },
    },
    orderBy: [{ assessorRole: "asc" }, { orderIndex: "asc" }],
  });

  // Group candidate objectives by teacherId + templateGroup + assessorRole to resolve ordinal position
  let upgradedCount = 0;
  let skippedWithAssessments = 0;
  let alreadyUpToDate = 0;

  for (const obj of objectives) {
    const tplKey = obj.templateGroup as PresetId | null;
    if (!tplKey || !(tplKey in RUBRIC_PRESETS)) continue;
    const preset = RUBRIC_PRESETS[tplKey];
    const roleObjectives = preset.objectives.filter(
      (o) => o.assessorRole === obj.assessorRole
    );

    // Match by exact title first, fallback to ordinal index within same templateGroup + role
    let matchedPresetObj = roleObjectives.find(
      (o) => o.title.trim().toLowerCase() === obj.title.trim().toLowerCase()
    );
    if (!matchedPresetObj) {
      const siblingIndex = objectives
        .filter(
          (x) =>
            x.teacherId === obj.teacherId &&
            x.templateGroup === obj.templateGroup &&
            x.assessorRole === obj.assessorRole
        )
        .findIndex((x) => x.id === obj.id);
      if (siblingIndex >= 0 && siblingIndex < roleObjectives.length) {
        matchedPresetObj = roleObjectives[siblingIndex];
      }
    }

    if (!matchedPresetObj) continue;

    if (obj.indicators.length >= matchedPresetObj.indicators.length) {
      alreadyUpToDate++;
      continue;
    }

    if (obj._count.assessments > 0) {
      skippedWithAssessments++;
      continue;
    }

    await prisma.$transaction(async (tx) => {
      await tx.indicator.deleteMany({
        where: { learningObjectiveId: obj.id },
      });
      await tx.indicator.createMany({
        data: matchedPresetObj.indicators.map((ind, idx) => ({
          learningObjectiveId: obj.id,
          category: ind.category ?? null,
          description: ind.description,
          orderIndex: idx + 1,
        })),
      });
    });
    upgradedCount++;
  }

  if (upgradedCount > 0) {
    await recordAuditLog({
      teacherId: teacher.id,
      actorRole: teacher.role,
      actorLabel: teacher.name,
      action: "SYNC_PRESET_INDICATORS",
      entityType: "LearningObjective",
      entityId: objectiveId ?? dudiId ?? null,
      summary: `Sinkronisasi indikator preset 12/8: ${upgradedCount} TP diperbarui${
        skippedWithAssessments > 0
          ? `, ${skippedWithAssessments} TP dilewati karena sudah memiliki nilai`
          : ""
      }.`,
    });
  }

  return NextResponse.json({
    ok: true,
    upgradedCount,
    skippedWithAssessments,
    alreadyUpToDate,
    message:
      upgradedCount > 0
        ? `${upgradedCount} TP berhasil diperbarui ke format indikator 12/8 terbaru${
            skippedWithAssessments > 0
              ? ` (${skippedWithAssessments} TP yang sudah dinilai tetap dipertahankan aman)`
              : ""
          }.`
        : skippedWithAssessments > 0
          ? `${skippedWithAssessments} TP sudah memiliki rekaman nilai sehingga indikatornya dipertahankan demi konsistensi skor.`
          : "Seluruh indikator TP preset sudah sesuai standar terbaru (12 DUDI / 8 Guru).",
  });
}
