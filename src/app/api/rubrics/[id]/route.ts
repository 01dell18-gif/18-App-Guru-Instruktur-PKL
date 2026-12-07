import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { rubricUpdateSchema } from "@/lib/validation";
import {
  calculateTaskScore,
  evaluatePredicate,
  normalizeScoringConfig,
} from "@/lib/scoring";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const existing = await prisma.learningObjective.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
    include: { indicators: true },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Tujuan Pembelajaran tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = rubricUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data rubrik tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const finalizedAssessmentsCount = await prisma.assessment.count({
      where: {
        learningObjectiveId: id,
        student: { attendanceAndFinalNote: { finalizedAt: { not: null } } },
      },
    });
    if (finalizedAssessmentsCount > 0) {
      const weightChanged =
        d.weight !== undefined && Math.abs(d.weight - existing.weight) > 1e-6;
      const existingIds = new Set(existing.indicators.map((i) => i.id));
      const keptIds = new Set(
        (d.indicators ?? [])
          .map((i) => i.id)
          .filter((indId): indId is string => Boolean(indId && existingIds.has(indId)))
      );
      const removesIndicator =
        d.indicators !== undefined &&
        existing.indicators.some((i) => !keptIds.has(i.id));
      if (weightChanged || removesIndicator) {
        return NextResponse.json(
          {
            error:
              "Bobot atau penghapusan indikator TP ini dikunci karena dipakai pada rapor murid yang sudah difinalisasi. Buka kunci finalisasi murid terkait terlebih dahulu.",
          },
          { status: 423 }
        );
      }
    }

    if (d.dudiId) {
      const dudi = await prisma.dudiPartner.findFirst({
        where: { id: d.dudiId, teacherId: existing.teacherId },
      });
      if (!dudi) {
        return NextResponse.json(
          { error: "DUDI mitra tujuan harus berada di bawah Guru Pembimbing pemilik TP ini." },
          { status: 404 }
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.learningObjective.update({
        where: { id },
        data: {
          ...(d.title !== undefined ? { title: d.title } : {}),
          ...(d.description !== undefined
            ? { description: d.description?.trim() || null }
            : {}),
          ...(d.dudiId !== undefined
            ? {
                dudiId:
                  existing.assessorRole === "INSTRUCTOR"
                    ? d.dudiId || existing.dudiId
                    : d.dudiId || null,
              }
            : {}),
          ...(d.concentration !== undefined
            ? { concentration: d.concentration?.trim() || null }
            : {}),
          ...(d.defaultFollowUp !== undefined
            ? { defaultFollowUp: d.defaultFollowUp?.trim() || null }
            : {}),
          ...(d.weight !== undefined ? { weight: d.weight } : {}),
          ...(d.orderIndex !== undefined ? { orderIndex: d.orderIndex } : {}),
        },
      });

      if (d.indicators) {
        const existingIds = new Set(existing.indicators.map((i) => i.id));
        const keptIds = new Set<string>();

        for (let idx = 0; idx < d.indicators.length; idx++) {
          const item = d.indicators[idx];
          if (item.id && existingIds.has(item.id)) {
            keptIds.add(item.id);
            await tx.indicator.update({
              where: { id: item.id },
              data: {
                category: item.category?.trim() || null,
                description: item.description.trim(),
                orderIndex: idx + 1,
              },
            });
          } else {
            await tx.indicator.create({
              data: {
                learningObjectiveId: id,
                category: item.category?.trim() || null,
                description: item.description.trim(),
                orderIndex: idx + 1,
              },
            });
          }
        }

        const toDelete = existing.indicators
          .filter((i) => !keptIds.has(i.id))
          .map((i) => i.id);
        if (toDelete.length > 0) {
          await tx.indicator.deleteMany({
            where: { id: { in: toDelete }, learningObjectiveId: id },
          });
        }

        // Recompute scores using the owning teacher's assessment config
        const rawConfig = await tx.assessmentConfig.findUnique({
          where: { teacherId: existing.teacherId },
        });
        const cfg = normalizeScoringConfig(rawConfig);
        const affected = await tx.assessment.findMany({
          where: { learningObjectiveId: id },
          include: { details: { select: { value: true } } },
        });
        for (const a of affected) {
          const newScore = calculateTaskScore(
            a.details.map((det) => det.value),
            cfg.roundingMode
          );
          const evalRes = evaluatePredicate(newScore, cfg);
          await tx.assessment.update({
            where: { id: a.id },
            data: { score: newScore, predicate: evalRes.predicate },
          });
        }
      }

      return tx.learningObjective.findUnique({
        where: { id },
        include: {
          dudi: { select: { id: true, name: true, concentration: true } },
          indicators: { orderBy: { orderIndex: "asc" } },
          _count: { select: { assessments: true } },
        },
      });
    });

    return NextResponse.json({ rubric: updated });
  } catch (err) {
    console.error("PATCH /api/rubrics/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui Tujuan Pembelajaran." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const existing = await prisma.learningObjective.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Tujuan Pembelajaran tidak ditemukan." },
      { status: 404 }
    );
  }

  const finalizedCount = await prisma.assessment.count({
    where: {
      learningObjectiveId: id,
      student: { attendanceAndFinalNote: { finalizedAt: { not: null } } },
    },
  });
  if (finalizedCount > 0) {
    return NextResponse.json(
      {
        error:
          "TP tidak dapat dihapus karena masih terikat pada rapor murid yang sudah difinalisasi. Buka kunci finalisasi terlebih dahulu.",
      },
      { status: 423 }
    );
  }

  await prisma.learningObjective.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
