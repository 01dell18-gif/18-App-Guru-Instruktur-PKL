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
import { DEFAULT_LETTERHEAD_URL, DEFAULT_LOGO_URL } from "@/lib/branding";
import { resolveTeacherBranding } from "@/lib/branding-server";
import {
  getGlobalSystemSettings,
  SYSTEM_SETTING_KEYS,
} from "@/lib/system-settings";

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

  const [existingConfig, teacherOptions, sysSettings] = await Promise.all([
    prisma.assessmentConfig.findUnique({
      where: { teacherId: targetTeacher.id },
    }),
    isAdmin
      ? prisma.teacher.findMany({
          where: { role: "TEACHER" },
          orderBy: [{ name: "asc" }],
          select: { id: true, name: true, role: true, isActive: true },
        })
      : Promise.resolve([]),
    getGlobalSystemSettings(),
  ]);

  const config =
    existingConfig ??
    (await prisma.assessmentConfig.create({
      data: {
        teacherId: targetTeacher.id,
        minPassingScore: sysSettings.defaultKkm.minPassingScore,
        followUpThreshold: sysSettings.defaultKkm.followUpThreshold,
        predicateMode: sysSettings.defaultKkm.predicateMode,
        aggregationMode: sysSettings.defaultKkm.aggregationMode,
        roundingMode: sysSettings.defaultKkm.roundingMode,
        academicYear: sysSettings.academicYear,
        cityName: sysSettings.cityName,
      },
    }));

  const resolvedBranding = await resolveTeacherBranding(config);

  return NextResponse.json({
    config,
    resolvedBranding,
    schoolIdentity: {
      schoolName: sysSettings.schoolName,
      schoolAddress: sysSettings.schoolAddress,
      cityName: sysSettings.cityName,
      academicYear: sysSettings.academicYear,
      headmasterName: sysSettings.headmasterName,
      headmasterNip: sysSettings.headmasterNip,
      logoUrl: resolvedBranding.logoUrl,
      letterheadUrl: resolvedBranding.letterheadUrl,
    },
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
      isAdmin &&
      typeof body?.targetTeacherId === "string" &&
      body.targetTeacherId.trim()
        ? body.targetTeacherId.trim()
        : teacher.id;

    // RBAC Server-Side (Poin #6 & #7): Identitas sekolah, Logo Web & Kop Surat hanya boleh diubah Admin lewat Pengaturan Sistem!
    const forbiddenSystemFields = [
      "logoUrl",
      "letterheadUrl",
      "schoolName",
      "schoolAddress",
      "cityName",
      "academicYear",
    ];
    if (!isAdmin) {
      const attemptedForbidden = forbiddenSystemFields.some(
        (k) => body && Object.prototype.hasOwnProperty.call(body, k)
      );
      if (attemptedForbidden) {
        return NextResponse.json(
          {
            error:
              "Akses ditolak: Logo Web, Kop Surat, Nama/Alamat Sekolah, Kota, dan Tahun Ajaran hanya dapat diubah oleh Admin pada menu Pengaturan Sistem.",
          },
          { status: 403 }
        );
      }
    }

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
    const sysSettings = await getGlobalSystemSettings();

    const result = await prisma.$transaction(async (tx) => {
      const targetTeacherRow = await tx.teacher.findUniqueOrThrow({
        where: { id: requestedTargetId },
        select: {
          id: true,
          name: true,
          nip: true,
          email: true,
          schoolName: true,
          schoolAddress: true,
        },
      });

      const updatedConfig = await tx.assessmentConfig.upsert({
        where: { teacherId: requestedTargetId },
        create: {
          teacherId: requestedTargetId,
          minPassingScore: d.minPassingScore,
          followUpThreshold: d.followUpThreshold ?? null,
          predicateMode: d.predicateMode,
          aggregationMode: d.aggregationMode,
          roundingMode: d.roundingMode ?? "ONE_DECIMAL",
          academicYear: sysSettings.academicYear,
          cityName: sysSettings.cityName,
        },
        update: {
          minPassingScore: d.minPassingScore,
          ...(d.followUpThreshold !== undefined
            ? { followUpThreshold: d.followUpThreshold }
            : {}),
          predicateMode: d.predicateMode,
          aggregationMode: d.aggregationMode,
          ...(d.roundingMode ? { roundingMode: d.roundingMode } : {}),
        },
      });

      let appliedTeacherCount = 1;
      const syncTargets = [requestedTargetId];

      if (isAdmin && d.applyKkmToAll) {
        const otherTeachers = await tx.teacher.findMany({
          where: { id: { not: requestedTargetId } },
          select: { id: true },
        });
        for (const t of otherTeachers) {
          await tx.assessmentConfig.upsert({
            where: { teacherId: t.id },
            create: {
              teacherId: t.id,
              minPassingScore: d.minPassingScore,
              followUpThreshold: d.followUpThreshold ?? null,
              predicateMode: d.predicateMode,
              aggregationMode: d.aggregationMode,
              roundingMode: d.roundingMode ?? "ONE_DECIMAL",
              academicYear: sysSettings.academicYear,
              cityName: sysSettings.cityName,
            },
            update: {
              minPassingScore: d.minPassingScore,
              ...(d.followUpThreshold !== undefined
                ? { followUpThreshold: d.followUpThreshold }
                : {}),
              predicateMode: d.predicateMode,
              aggregationMode: d.aggregationMode,
              ...(d.roundingMode ? { roundingMode: d.roundingMode } : {}),
            },
          });
          syncTargets.push(t.id);
        }
        appliedTeacherCount += otherTeachers.length;

        // Simpan standar KKM default sekolah
        const kkmPairs: Array<[string, string]> = [
          [SYSTEM_SETTING_KEYS.DEFAULT_KKM, String(d.minPassingScore)],
          [
            SYSTEM_SETTING_KEYS.DEFAULT_FOLLOWUP,
            d.followUpThreshold !== null && d.followUpThreshold !== undefined
              ? String(d.followUpThreshold)
              : "",
          ],
          [SYSTEM_SETTING_KEYS.DEFAULT_PREDICATE_MODE, d.predicateMode],
          [SYSTEM_SETTING_KEYS.DEFAULT_AGGREGATION_MODE, d.aggregationMode],
          [
            SYSTEM_SETTING_KEYS.DEFAULT_ROUNDING_MODE,
            d.roundingMode ?? "ONE_DECIMAL",
          ],
        ];
        for (const [k, v] of kkmPairs) {
          await tx.systemSetting.upsert({
            where: { key: k },
            create: { key: k, value: v },
            update: { value: v },
          });
        }
      }

      // Sinkronkan skor tampilan & predikat pada seluruh asesmen terdampak
      const normalized = normalizeScoringConfig(updatedConfig);
      const existingAssessments = await tx.assessment.findMany({
        where: { student: { teacherId: { in: syncTargets } } },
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
        teacher: targetTeacherRow,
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
      summary: `Pengaturan KKM (${result.teacher.name}) diperbarui: KKM=${d.minPassingScore}, TindakLanjut=${
        d.followUpThreshold ?? d.minPassingScore
      }, Predikat=${d.predicateMode}, Agregasi=${d.aggregationMode}${
        d.applyKkmToAll && isAdmin
          ? `, Diterapkan ke ${result.appliedTeacherCount} akun`
          : ""
      }.`,
    });

    return NextResponse.json({
      config: result.config,
      resolvedBranding,
      teacher: result.teacher,
      appliedTeacherCount: result.appliedTeacherCount,
    });
  } catch (err) {
    console.error("PUT /api/config error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan KKM." },
      { status: 500 }
    );
  }
}
