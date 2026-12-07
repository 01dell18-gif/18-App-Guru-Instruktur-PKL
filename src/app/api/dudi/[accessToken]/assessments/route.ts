import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDudiApi } from "@/lib/auth";
import { assessmentSubmitSchema } from "@/lib/validation";
import {
  calculateTaskScore,
  evaluatePredicate,
  generateDefaultFollowUp,
  normalizeScoringConfig,
} from "@/lib/scoring";
import { recordAuditLog } from "@/lib/audit";

interface RouteContext {
  params: Promise<{ accessToken: string }>;
}

export async function POST(req: Request, context: RouteContext) {
  const { accessToken } = await context.params;
  const { dudi, errorResponse } = await requireDudiApi(accessToken);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = assessmentSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data penilaian tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (!d.placementId) {
      return NextResponse.json(
        { error: "ID penempatan murid wajib disertakan." },
        { status: 400 }
      );
    }

    const placement = await prisma.placement.findFirst({
      where: { id: d.placementId, dudiId: dudi.id },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            attendanceAndFinalNote: { select: { finalizedAt: true } },
          },
        },
      },
    });
    if (!placement) {
      return NextResponse.json(
        { error: "Akses ditolak: murid tidak terdaftar pada DUDI ini." },
        { status: 403 }
      );
    }

    if (placement.student.attendanceAndFinalNote?.finalizedAt) {
      return NextResponse.json(
        {
          error:
            "Rapor PKL murid ini sudah difinalisasi dan dikunci oleh Guru Pembimbing. Hubungi Guru jika perlu revisi nilai.",
        },
        { status: 423 }
      );
    }

    const lo = await prisma.learningObjective.findUnique({
      where: { id: d.learningObjectiveId },
      include: { indicators: true },
    });
    if (!lo) {
      return NextResponse.json(
        { error: "Tujuan Pembelajaran tidak ditemukan." },
        { status: 404 }
      );
    }
    if (lo.assessorRole !== "INSTRUCTOR" || lo.dudiId !== dudi.id) {
      return NextResponse.json(
        {
          error:
            "Akses ditolak (RBAC): Instruktur DUDI hanya dapat menilai TP dengan kewenangan INSTRUCTOR pada DUDI miliknya.",
        },
        { status: 403 }
      );
    }

    if (lo.indicators.length === 0) {
      return NextResponse.json(
        { error: "Tujuan Pembelajaran belum memiliki indikator penilaian." },
        { status: 400 }
      );
    }

    // Require every indicator to be explicitly scored (prevents accidental 0s on untouched items)
    const detailMap = new Map(d.details.map((item) => [item.indicatorId, item]));
    const missingCount = lo.indicators.filter(
      (ind) => !detailMap.has(ind.id)
    ).length;
    if (missingCount > 0) {
      return NextResponse.json(
        {
          error: `Masih ada ${missingCount} indikator yang belum dipilih Ya (1) atau Tidak (0). Lengkapi semua indikator sebelum menyimpan.`,
        },
        { status: 400 }
      );
    }

    const normalizedDetails = lo.indicators.map((ind) => {
      const provided = detailMap.get(ind.id)!;
      return {
        indicatorId: ind.id,
        value: provided.value === 1 ? 1 : 0,
        note: provided.note?.trim() || null,
      };
    });

    const config = normalizeScoringConfig(dudi.teacher.assessmentConfig);
    const score = calculateTaskScore(
      normalizedDetails.map((item) => item.value),
      config.roundingMode
    );
    const evalResult = evaluatePredicate(score, config);
    const followUp =
      d.followUpRecommendation && d.followUpRecommendation.trim().length > 0
        ? d.followUpRecommendation.trim()
        : generateDefaultFollowUp(
            score,
            config,
            lo.defaultFollowUp,
            "INSTRUCTOR"
          );

    const assessedAt = d.assessedAt ? new Date(d.assessedAt) : new Date();
    const validDate = Number.isNaN(assessedAt.getTime())
      ? new Date()
      : assessedAt;

    const saved = await prisma.$transaction(async (tx) => {
      const existing = await tx.assessment.findFirst({
        where: {
          placementId: placement.id,
          learningObjectiveId: lo.id,
          taskNumber: d.taskNumber,
          assessedByRole: "INSTRUCTOR",
        },
      });

      if (existing) {
        await tx.assessmentDetail.deleteMany({
          where: { assessmentId: existing.id },
        });
        return tx.assessment.update({
          where: { id: existing.id },
          data: {
            assessedAt: validDate,
            score,
            predicate: evalResult.predicate,
            notes: d.notes?.trim() || null,
            followUpRecommendation: followUp,
            details: { create: normalizedDetails },
          },
          include: { details: true },
        });
      }

      return tx.assessment.create({
        data: {
          studentId: placement.studentId,
          placementId: placement.id,
          learningObjectiveId: lo.id,
          taskNumber: d.taskNumber,
          assessedAt: validDate,
          score,
          predicate: evalResult.predicate,
          notes: d.notes?.trim() || null,
          followUpRecommendation: followUp,
          assessedByRole: "INSTRUCTOR",
          details: { create: normalizedDetails },
        },
        include: { details: true },
      });
    });

    await recordAuditLog({
      teacherId: dudi.teacherId,
      studentId: placement.studentId,
      actorRole: "INSTRUCTOR",
      actorLabel: `${dudi.instructorName} (${dudi.name})`,
      action: "SAVE_DUDI_ASSESSMENT",
      entityType: "Assessment",
      entityId: saved.id,
      summary: `Simpan nilai DUDI Tugas ${d.taskNumber} untuk "${lo.title.slice(
        0,
        45
      )}" = ${score} (${evalResult.predicate}).`,
    });

    return NextResponse.json({
      assessment: saved,
      evaluation: evalResult,
    });
  } catch (err) {
    console.error("POST /api/dudi/[accessToken]/assessments error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan penilaian Instruktur DUDI." },
      { status: 500 }
    );
  }
}
