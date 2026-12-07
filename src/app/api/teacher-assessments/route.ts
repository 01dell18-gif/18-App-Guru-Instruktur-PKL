import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { assessmentSubmitSchema } from "@/lib/validation";
import {
  calculateTaskScore,
  evaluatePredicate,
  generateDefaultFollowUp,
  normalizeScoringConfig,
} from "@/lib/scoring";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = assessmentSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data penilaian tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (!d.studentId) {
      return NextResponse.json(
        { error: "ID murid wajib disertakan." },
        { status: 400 }
      );
    }

    const isAdmin = teacher.role === "ADMIN";
    const student = await prisma.student.findFirst({
      where: isAdmin ? { id: d.studentId } : { id: d.studentId, teacherId: teacher.id },
      include: {
        placements: { orderBy: { rotationOrder: "asc" }, take: 1 },
        attendanceAndFinalNote: { select: { finalizedAt: true } },
      },
    });

    if (!student) {
      return NextResponse.json(
        { error: "Murid tidak ditemukan." },
        { status: 404 }
      );
    }

    const [lo, rawConfig] = await Promise.all([
      prisma.learningObjective.findFirst({
        where: { id: d.learningObjectiveId, teacherId: student.teacherId },
        include: { indicators: true },
      }),
      prisma.assessmentConfig.findUnique({ where: { teacherId: student.teacherId } }),
    ]);
    if (student.attendanceAndFinalNote?.finalizedAt) {
      return NextResponse.json(
        {
          error:
            "Rapor murid sudah difinalisasi dan terkunci. Buka kembali finalisasi pada Tab 3 sebelum mengubah nilai.",
        },
        { status: 423 }
      );
    }
    if (!lo) {
      return NextResponse.json(
        { error: "Tujuan Pembelajaran tidak ditemukan." },
        { status: 404 }
      );
    }

    if (lo.assessorRole !== "TEACHER") {
      return NextResponse.json(
        {
          error:
            "Akses ditolak (RBAC): TP ini berwenang dinilai oleh Instruktur DUDI, bukan Guru Pembimbing.",
        },
        { status: 403 }
      );
    }

    if (lo.indicators.length === 0) {
      return NextResponse.json(
        { error: "TP belum memiliki indikator penilaian." },
        { status: 400 }
      );
    }

    // Require every current indicator to be explicitly scored (no silent default 0)
    const detailMap = new Map(d.details.map((item) => [item.indicatorId, item]));
    const missingCount = lo.indicators.filter(
      (ind) => !detailMap.has(ind.id)
    ).length;
    if (missingCount > 0) {
      return NextResponse.json(
        {
          error: `Masih ada ${missingCount} indikator yang belum dipilih Ya (1) atau Tidak (0).`,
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

    const config = normalizeScoringConfig(rawConfig);
    const score = calculateTaskScore(
      normalizedDetails.map((item) => item.value),
      config.roundingMode
    );
    const evalResult = evaluatePredicate(score, config);
    const followUp =
      d.followUpRecommendation && d.followUpRecommendation.trim().length > 0
        ? d.followUpRecommendation.trim()
        : generateDefaultFollowUp(score, config, lo.defaultFollowUp, "TEACHER");

    const assessedAt = d.assessedAt ? new Date(d.assessedAt) : new Date();
    const validDate = Number.isNaN(assessedAt.getTime())
      ? new Date()
      : assessedAt;
    const linkedPlacementId = student.placements[0]?.id ?? null;

    const saved = await prisma.$transaction(async (tx) => {
      const existingList = await tx.assessment.findMany({
        where: {
          studentId: student.id,
          learningObjectiveId: lo.id,
          taskNumber: d.taskNumber,
          assessedByRole: "TEACHER",
        },
        orderBy: { createdAt: "asc" },
      });

      if (existingList.length > 0) {
        const primary = existingList[0];
        // Clean up any accidental duplicates if placementId was null previously
        if (existingList.length > 1) {
          await tx.assessment.deleteMany({
            where: { id: { in: existingList.slice(1).map((x) => x.id) } },
          });
        }
        await tx.assessmentDetail.deleteMany({
          where: { assessmentId: primary.id },
        });
        return tx.assessment.update({
          where: { id: primary.id },
          data: {
            placementId: primary.placementId ?? linkedPlacementId,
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
          studentId: student.id,
          placementId: linkedPlacementId,
          learningObjectiveId: lo.id,
          taskNumber: d.taskNumber,
          assessedAt: validDate,
          score,
          predicate: evalResult.predicate,
          notes: d.notes?.trim() || null,
          followUpRecommendation: followUp,
          assessedByRole: "TEACHER",
          details: { create: normalizedDetails },
        },
        include: { details: true },
      });
    });

    await recordAuditLog({
      teacherId: student.teacherId,
      studentId: student.id,
      actorRole: isAdmin ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "SAVE_TEACHER_ASSESSMENT",
      entityType: "Assessment",
      entityId: saved.id,
      summary: `Simpan nilai Guru Tugas ${d.taskNumber} untuk "${lo.title.slice(
        0,
        45
      )}" = ${score} (${evalResult.predicate}).`,
    });

    return NextResponse.json({
      assessment: saved,
      evaluation: evalResult,
    });
  } catch (err) {
    console.error("POST /api/teacher-assessments error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan penilaian Guru." },
      { status: 500 }
    );
  }
}
