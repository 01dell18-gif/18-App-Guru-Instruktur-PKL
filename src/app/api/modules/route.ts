import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { getEffectiveAiConfig } from "@/lib/ai-config";
import {
  matchTeacherObjectivesForDudi,
  resolveDudiDisplayConcentration,
} from "@/lib/dudi-matching";
import { moduleSaveSchema } from "@/lib/module-types";
import { findProgramByConcentration } from "@/lib/concentrations";
import { resolveTeacherBranding } from "@/lib/branding-server";
import { getGlobalSystemSettings } from "@/lib/system-settings";
import { formatDateShortId } from "@/lib/format";
import { recordAuditLog } from "@/lib/audit";

export async function GET(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const isAdmin = teacher.role === "ADMIN";
  const url = new URL(req.url);
  const reqTeacherId = url.searchParams.get("teacherId")?.trim();
  const scopeTeacherId = isAdmin
    ? reqTeacherId && reqTeacherId !== "ALL"
      ? reqTeacherId
      : null
    : teacher.id;

  const [modules, dudis, allObjectives, teacherOptions, aiCfg, sysSettings] =
    await Promise.all([
      prisma.teachingModule.findMany({
        where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
        orderBy: { updatedAt: "desc" },
        include: {
          teacher: { select: { id: true, name: true, nip: true, schoolName: true } },
          dudi: {
            select: {
              id: true,
              name: true,
              instructorName: true,
              concentration: true,
            },
          },
        },
      }),
      prisma.dudiPartner.findMany({
        where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
        orderBy: { name: "asc" },
        include: {
          teacher: {
            select: {
              id: true,
              name: true,
              nip: true,
              signatureUrl: true,
              schoolName: true,
              schoolAddress: true,
              assessmentConfig: true,
            },
          },
          placements: {
            select: {
              jobTitle: true,
              startDate: true,
              endDate: true,
              student: {
                select: {
                  className: true,
                  concentration: true,
                  programKeahlian: true,
                },
              },
            },
          },
        },
      }),
      prisma.learningObjective.findMany({
        where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
        orderBy: [{ assessorRole: "asc" }, { orderIndex: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          teacherId: true,
          dudiId: true,
          title: true,
          assessorRole: true,
          concentration: true,
          weight: true,
          _count: { select: { indicators: true } },
        },
      }),
      isAdmin
        ? prisma.teacher.findMany({
            where: { role: "TEACHER" },
            orderBy: [{ name: "asc" }],
            select: { id: true, name: true, role: true, isActive: true },
          })
        : Promise.resolve([]),
      getEffectiveAiConfig(),
      getGlobalSystemSettings(),
    ]);

  const brandingCache = new Map<string, string>();
  const dudiOptions = await Promise.all(
    dudis.map(async (d) => {
      const instObjs = allObjectives.filter(
        (o) => o.dudiId === d.id && o.assessorRole === "INSTRUCTOR"
      );
      const placedStudentConcs = d.placements.map((p) => p.student.concentration);
      const matchedTeachObjs = matchTeacherObjectivesForDudi(
        d,
        instObjs,
        placedStudentConcs,
        allObjectives
      );
      const displayConc = resolveDudiDisplayConcentration(
        d,
        instObjs,
        placedStudentConcs
      );
      const primaryConc = displayConc.concentration;
      const primaryProg =
        d.placements[0]?.student.programKeahlian ||
        findProgramByConcentration(primaryConc) ||
        primaryConc;

      let suggestedDuration =
        "6 Bulan (24 Minggu · Orientasi 8 JP + Praktik Kerja DUDI)";
      if (d.placements.length > 0) {
        const starts = d.placements.map((p) => p.startDate.getTime());
        const ends = d.placements.map((p) => p.endDate.getTime());
        const minStart = new Date(Math.min(...starts));
        const maxEnd = new Date(Math.max(...ends));
        suggestedDuration = `6 Bulan (${formatDateShortId(minStart)} – ${formatDateShortId(maxEnd)} · Orientasi 8 JP + Praktik Kerja DUDI)`;
      }

      let letterheadUrl = brandingCache.get(d.teacherId);
      if (letterheadUrl === undefined) {
        const br = await resolveTeacherBranding(d.teacher.assessmentConfig);
        letterheadUrl = br.letterheadUrl;
        brandingCache.set(d.teacherId, letterheadUrl);
      }

      return {
        id: d.id,
        teacherId: d.teacherId,
        teacherName: d.teacher.name,
        teacherNip: d.teacher.nip,
        teacherSignatureUrl: d.teacher.signatureUrl ?? null,
        schoolName: sysSettings.schoolName || d.teacher.schoolName,
        schoolAddress: sysSettings.schoolAddress || d.teacher.schoolAddress,
        academicYear:
          sysSettings.academicYear ||
          d.teacher.assessmentConfig?.academicYear ||
          "2026/2027",
        cityName:
          sysSettings.cityName || d.teacher.assessmentConfig?.cityName || "Klungkung",
        headmasterName: sysSettings.headmasterName,
        headmasterNip: sysSettings.headmasterNip,
        kkm: Math.round(d.teacher.assessmentConfig?.minPassingScore ?? 70),
        letterheadUrl,
        name: d.name,
        address: d.address,
        instructorName: d.instructorName,
        instructorSignatureUrl: d.instructorSignatureUrl ?? null,
        concentration: primaryConc,
        sectorLabel: displayConc.sectorLabel,
        programKeahlian: primaryProg,
        studentCount: d.placements.length,
        suggestedDuration,
        suggestedClass:
          d.placements[0]?.student.className
            ? `${d.placements[0].student.className} / Semester 1–2`
            : "XII / Semester 1–2",
        objectives: [...instObjs, ...matchedTeachObjs].map((o) => ({
          id: o.id,
          title: o.title,
          assessorRole: o.assessorRole,
          weight: o.weight,
          indicatorCount: o._count.indicators,
        })),
      };
    })
  );

  return NextResponse.json(
    {
      modules: modules.map((m) => ({
        id: m.id,
        teacherId: m.teacherId,
        dudiId: m.dudiId,
        title: m.title,
        programKeahlian: m.programKeahlian,
        concentration: m.concentration,
        phase: m.phase,
        classSemester: m.classSemester,
        duration: m.duration,
        sourceMode: m.sourceMode,
        aiModelUsed: m.aiModelUsed,
        objectiveCount: (() => {
          try {
            const parsed = JSON.parse(m.contentJson);
            return Array.isArray(parsed?.objectives) ? parsed.objectives.length : 0;
          } catch {
            return 0;
          }
        })(),
        createdAt: m.createdAt.toISOString(),
        updatedAt: m.updatedAt.toISOString(),
        teacher: m.teacher,
        dudi: m.dudi,
      })),
      dudiOptions,
      isAdminScope: isAdmin,
      teacherOptions,
      aiStatus: {
        configured: Boolean(aiCfg.apiKey),
        model: aiCfg.model,
        lastStatus: aiCfg.lastStatus,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = moduleSaveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Data modul ajar tidak valid.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const isAdmin = teacher.role === "ADMIN";
    const dudi = await prisma.dudiPartner.findFirst({
      where: isAdmin ? { id: d.dudiId } : { id: d.dudiId, teacherId: teacher.id },
      select: { id: true, teacherId: true, name: true },
    });
    if (!dudi) {
      return NextResponse.json(
        { error: "Mitra DUDI tidak ditemukan." },
        { status: 404 }
      );
    }

    const created = await prisma.teachingModule.create({
      data: {
        teacherId: dudi.teacherId,
        dudiId: dudi.id,
        title: d.title,
        programKeahlian: d.programKeahlian,
        concentration: d.concentration,
        phase: d.phase,
        classSemester: d.classSemester,
        duration: d.duration,
        sourceMode: d.sourceMode,
        aiModelUsed: d.aiModelUsed ?? null,
        objectiveIdsJson: JSON.stringify(d.objectiveIds),
        contentJson: JSON.stringify(d.content),
      },
    });

    await recordAuditLog({
      teacherId: dudi.teacherId,
      actorRole: isAdmin ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "CREATE_TEACHING_MODULE",
      entityType: "TeachingModule",
      entityId: created.id,
      summary: `Menyimpan modul ajar "${created.title}" untuk ${dudi.name} (${created.sourceMode}).`,
    });

    return NextResponse.json({ module: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/modules error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan modul ajar." },
      { status: 500 }
    );
  }
}
