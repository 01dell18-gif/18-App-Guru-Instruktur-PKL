import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { configUpdateSchema } from "@/lib/validation";
import {
  calculateTaskScore,
  evaluatePredicate,
  normalizeScoringConfig,
} from "@/lib/scoring";
import { recordAuditLog } from "@/lib/audit";
import {
  DEFAULT_LETTERHEAD_URL,
  DEFAULT_LOGO_URL,
  sanitizeStoredBrandingUrl,
} from "@/lib/branding";
import { resolveTeacherBranding } from "@/lib/branding-server";

export async function GET(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const isAdmin = teacher.role === "ADMIN";
  const requestedId = new URL(req.url).searchParams.get("teacherId")?.trim();
  const targetTeacherId = isAdmin && requestedId ? requestedId : teacher.id;

  const targetTeacher =
    targetTeacherId === teacher.id
      ? teacher
      : await prisma.teacher.findUnique({
          where: { id: targetTeacherId },
          select: {
            id: true,
            name: true,
            nip: true,
            email: true,
            role: true,
            schoolName: true,
            schoolAddress: true,
          },
        });

  if (!targetTeacher) {
    return NextResponse.json(
      { error: "Akun guru pembimbing tidak ditemukan." },
      { status: 404 }
    );
  }

  const [existingConfig, teacherOptions] = await Promise.all([
    prisma.assessmentConfig.findUnique({
      where: { teacherId: targetTeacher.id },
    }),
    isAdmin
      ? prisma.teacher.findMany({
          orderBy: [{ role: "asc" }, { name: "asc" }],
          select: { id: true, name: true, role: true, isActive: true },
        })
      : Promise.resolve([]),
  ]);

  const config =
    existingConfig ??
    (await prisma.assessmentConfig.create({
      data: { teacherId: targetTeacher.id },
    }));

  const resolvedBranding = await resolveTeacherBranding(config);

  return NextResponse.json({
    config,
    resolvedBranding,
    defaults: {
      logoUrl: DEFAULT_LOGO_URL,
      letterheadUrl: DEFAULT_LETTERHEAD_URL,
    },
    teacher: targetTeacher,
    viewer: { id: teacher.id, role: teacher.role, name: teacher.name },
    isAdminScope: isAdmin,
    teacherOptions,
  });
}

export async function PUT(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const isAdmin = teacher.role === "ADMIN";
    const requestedTargetId =
      isAdmin && typeof body?.targetTeacherId === "string" && body.targetTeacherId.trim()
        ? body.targetTeacherId.trim()
        : teacher.id;

    const targetExists =
      requestedTargetId === teacher.id
        ? true
        : Boolean(
            await prisma.teacher.findUnique({
              where: { id: requestedTargetId },
              select: { id: true },
            })
          );
    if (!targetExists) {
      return NextResponse.json(
        { error: "Akun guru pembimbing tujuan tidak ditemukan." },
        { status: 404 }
      );
    }

    const parsed = configUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Konfigurasi tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const updatedTeacher = await tx.teacher.update({
        where: { id: requestedTargetId },
        data: {
          ...(d.teacherName !== undefined ? { name: d.teacherName } : {}),
          ...(d.teacherNip !== undefined ? { nip: d.teacherNip } : {}),
          ...(d.schoolName !== undefined ? { schoolName: d.schoolName } : {}),
          ...(d.schoolAddress !== undefined
            ? { schoolAddress: d.schoolAddress }
            : {}),
        },
        select: {
          id: true,
          name: true,
          nip: true,
          email: true,
          schoolName: true,
          schoolAddress: true,
        },
      });

      const nextLogoUrl = sanitizeStoredBrandingUrl(d.logoUrl);
      const nextLetterheadUrl = sanitizeStoredBrandingUrl(d.letterheadUrl);

      const updatedConfig = await tx.assessmentConfig.upsert({
        where: { teacherId: requestedTargetId },
        create: {
          teacherId: requestedTargetId,
          minPassingScore: d.minPassingScore,
          followUpThreshold: d.followUpThreshold ?? null,
          predicateMode: d.predicateMode,
          aggregationMode: d.aggregationMode,
          roundingMode: d.roundingMode ?? "ONE_DECIMAL",
          academicYear: d.academicYear ?? "2025/2026",
          cityName: d.cityName ?? "Jakarta",
          ...(nextLogoUrl !== undefined ? { logoUrl: nextLogoUrl } : {}),
          ...(nextLetterheadUrl !== undefined
            ? { letterheadUrl: nextLetterheadUrl }
            : {}),
        },
        update: {
          minPassingScore: d.minPassingScore,
          ...(d.followUpThreshold !== undefined
            ? { followUpThreshold: d.followUpThreshold }
            : {}),
          predicateMode: d.predicateMode,
          aggregationMode: d.aggregationMode,
          ...(d.roundingMode ? { roundingMode: d.roundingMode } : {}),
          ...(d.academicYear ? { academicYear: d.academicYear } : {}),
          ...(d.cityName ? { cityName: d.cityName } : {}),
          ...(nextLogoUrl !== undefined ? { logoUrl: nextLogoUrl } : {}),
          ...(nextLetterheadUrl !== undefined
            ? { letterheadUrl: nextLetterheadUrl }
            : {}),
        },
      });

      let appliedTeacherCount = 1;
      if (
        isAdmin &&
        d.applyBrandingToAll &&
        (nextLogoUrl !== undefined || nextLetterheadUrl !== undefined)
      ) {
        const allTeachers = await tx.teacher.findMany({
          where: { id: { not: requestedTargetId } },
          select: { id: true },
        });
        for (const t of allTeachers) {
          await tx.assessmentConfig.upsert({
            where: { teacherId: t.id },
            create: {
              teacherId: t.id,
              ...(nextLogoUrl !== undefined ? { logoUrl: nextLogoUrl } : {}),
              ...(nextLetterheadUrl !== undefined
                ? { letterheadUrl: nextLetterheadUrl }
                : {}),
            },
            update: {
              ...(nextLogoUrl !== undefined ? { logoUrl: nextLogoUrl } : {}),
              ...(nextLetterheadUrl !== undefined
                ? { letterheadUrl: nextLetterheadUrl }
                : {}),
            },
          });
        }
        appliedTeacherCount += allTeachers.length;
      }

      // Synchronize persisted Assessment display score & predicate
      const normalized = normalizeScoringConfig(updatedConfig);
      const existingAssessments = await tx.assessment.findMany({
        where: { student: { teacherId: requestedTargetId } },
        include: { details: { select: { value: true } } },
      });

      for (const a of existingAssessments) {
        const recalculatedScore =
          a.details.length > 0
            ? calculateTaskScore(
                a.details.map((item) => item.value),
                normalized.roundingMode
              )
            : a.score;
        const evalResult = evaluatePredicate(recalculatedScore, normalized);
        if (
          recalculatedScore !== a.score ||
          evalResult.predicate !== a.predicate
        ) {
          await tx.assessment.update({
            where: { id: a.id },
            data: {
              score: recalculatedScore,
              predicate: evalResult.predicate,
            },
          });
        }
      }

      return {
        config: updatedConfig,
        teacher: updatedTeacher,
        appliedTeacherCount,
      };
    });

    const resolvedBranding = await resolveTeacherBranding(result.config);

    await recordAuditLog({
      teacherId: requestedTargetId,
      actorRole: isAdmin ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "UPDATE_CONFIG",
      entityType: "AssessmentConfig",
      entityId: result.config.id,
      summary: `Pengaturan (${result.teacher.name}) diperbarui: KKM=${d.minPassingScore}, TindakLanjut=${
        d.followUpThreshold ?? d.minPassingScore
      }, Predikat=${d.predicateMode}, Agregasi=${d.aggregationMode}${
        d.applyBrandingToAll && isAdmin
          ? `, Branding diterapkan ke ${result.appliedTeacherCount} akun`
          : ""
      }.`,
    });

    return NextResponse.json({
      ...result,
      resolvedBranding,
    });
  } catch (err) {
    console.error("PUT /api/config error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan penilaian." },
      { status: 500 }
    );
  }
}
