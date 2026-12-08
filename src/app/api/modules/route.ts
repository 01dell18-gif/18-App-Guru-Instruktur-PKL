import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { getEffectiveAiConfig } from "@/lib/ai-config";
import { matchesConcentration, normalizeConcentrationKey } from "@/lib/consolidation";
import { moduleSaveSchema } from "@/lib/module-types";
import { findProgramByConcentration } from "@/lib/concentrations";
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

  const [modules, dudis, allObjectives, teacherOptions, aiCfg] =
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
          teacher: { select: { id: true, name: true, schoolName: true } },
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
            orderBy: [{ role: "asc" }, { name: "asc" }],
            select: { id: true, name: true, role: true, isActive: true },
          })
        : Promise.resolve([]),
      getEffectiveAiConfig(),
    ]);

  const dudiOptions = dudis.map((d) => {
    const instObjs = allObjectives.filter(
      (o) => o.dudiId === d.id && o.assessorRole === "INSTRUCTOR"
    );
    const inferredConcs = new Set<string>();
    if (d.concentration.trim()) inferredConcs.add(d.concentration.trim());
    else {
      for (const o of instObjs) {
        if (o.concentration?.trim()) inferredConcs.add(o.concentration.trim());
      }
      for (const p of d.placements) {
        if (p.student.concentration?.trim()) {
          inferredConcs.add(p.student.concentration.trim());
        }
      }
    }
    const targetConcs = Array.from(inferredConcs);
    const ownerTeachObjs = allObjectives.filter(
      (o) =>
        o.teacherId === d.teacherId &&
        o.assessorRole === "TEACHER" &&
        (o.dudiId === d.id || o.dudiId === null)
    );
    const matchedTeachObjs = ownerTeachObjs.filter((o) => {
      if (o.dudiId === d.id) return true;
      if (!o.concentration?.trim()) return true;
      if (targetConcs.length === 0) {
        const distinct = new Set(
          ownerTeachObjs
            .map((x) => normalizeConcentrationKey(x.concentration))
            .filter(Boolean)
        );
        return distinct.size <= 1;
      }
      return targetConcs.some((c) => matchesConcentration(o.concentration, c));
    });

    const primaryConc = d.concentration.trim() || targetConcs[0] || "";
    const primaryProg =
      d.placements[0]?.student.programKeahlian ||
      findProgramByConcentration(primaryConc) ||
      primaryConc;

    let suggestedDuration = "Disesuaikan dengan kondisi pekerjaan";
    if (d.placements.length > 0) {
      const starts = d.placements.map((p) => p.startDate.getTime());
      const ends = d.placements.map((p) => p.endDate.getTime());
      const diffDays = Math.max(
        1,
        Math.round((Math.max(...ends) - Math.min(...starts)) / 86_400_000)
      );
      const months = Math.max(1, Math.round(diffDays / 30));
      suggestedDuration = `± ${months} Bulan (${diffDays} hari kalender · menyesuaikan pekerjaan DUDI)`;
    }

    return {
      id: d.id,
      teacherId: d.teacherId,
      teacherName: d.teacher.name,
      name: d.name,
      address: d.address,
      instructorName: d.instructorName,
      concentration: primaryConc,
      programKeahlian: primaryProg,
      studentCount: d.placements.length,
      suggestedDuration,
      suggestedClass:
        d.placements[0]?.student.className
          ? `${d.placements[0].student.className} / Semester 1–2`
          : "XII / 1–2",
      objectives: [...instObjs, ...matchedTeachObjs].map((o) => ({
        id: o.id,
        title: o.title,
        assessorRole: o.assessorRole,
        weight: o.weight,
        indicatorCount: o._count.indicators,
      })),
    };
  });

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
