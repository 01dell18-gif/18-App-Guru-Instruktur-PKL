import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { rubricCreateSchema } from "@/lib/validation";
import { PRESET_LIST } from "@/lib/presets";

export async function GET(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const isAdmin = teacher.role === "ADMIN";
  const url = new URL(req.url);
  const requestedTeacherId = url.searchParams.get("teacherId")?.trim();
  const scopeTeacherId = isAdmin
    ? requestedTeacherId && requestedTeacherId !== "ALL"
      ? requestedTeacherId
      : null
    : teacher.id;

  const [rubrics, dudiPartners, teacherOptions, assessmentConfigs] =
    await Promise.all([
      prisma.learningObjective.findMany({
        where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
        orderBy: [{ assessorRole: "asc" }, { orderIndex: "asc" }, { createdAt: "asc" }],
        include: {
          teacher: { select: { id: true, name: true } },
          dudi: { select: { id: true, name: true, concentration: true, teacherId: true } },
          indicators: { orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }] },
          _count: { select: { assessments: true } },
        },
      }),
      prisma.dudiPartner.findMany({
        where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          concentration: true,
          instructorName: true,
          teacherId: true,
          teacher: { select: { id: true, name: true } },
          placements: {
            select: {
              student: { select: { concentration: true } },
            },
          },
        },
      }),
      isAdmin
        ? prisma.teacher.findMany({
            where: { role: "TEACHER" },
            orderBy: [{ name: "asc" }],
            select: { id: true, name: true, role: true, isActive: true },
          })
        : Promise.resolve([]),
      prisma.assessmentConfig.findMany({
        where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
        select: { teacherId: true, aggregationMode: true },
      }),
    ]);

  const teacherAggregationModes: Record<string, "AVERAGE" | "WEIGHTED"> = {};
  for (const cfg of assessmentConfigs) {
    teacherAggregationModes[cfg.teacherId] =
      cfg.aggregationMode === "WEIGHTED" ? "WEIGHTED" : "AVERAGE";
  }

  return NextResponse.json({
    rubrics,
    dudiPartners: dudiPartners.map((d) => ({
      id: d.id,
      name: d.name,
      concentration: d.concentration,
      instructorName: d.instructorName,
      teacherId: d.teacherId,
      teacher: d.teacher,
      studentConcentrations: Array.from(
        new Set(
          d.placements
            .map((p) => p.student.concentration?.trim())
            .filter((s): s is string => Boolean(s))
        )
      ),
    })),
    isAdminScope: isAdmin,
    viewerId: teacher.id,
    teacherOptions,
    teacherAggregationModes,
    presets: PRESET_LIST.map((p) => ({
      id: p.id,
      category: p.category,
      shortTitle: p.shortTitle,
      dudiSector: p.dudiSector,
      pageRef: p.pageRef,
      label: p.label,
      programKeahlian: p.programKeahlian,
      concentration: p.concentration,
      sourceNote: p.sourceNote,
      objectives: p.objectives.map((o) => ({
        code: o.code,
        title: o.title,
        description: o.description,
        assessorRole: o.assessorRole,
        weight: o.weight,
        sourcePage: o.sourcePage,
        isVerbatim: o.isVerbatim,
        indicatorCount: o.indicators.length,
        indicators: o.indicators.map((ind) => ({
          category: ind.category ?? null,
          description: ind.description,
        })),
      })),
    })),
  });
}

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = rubricCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data rubrik tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const isAdmin = teacher.role === "ADMIN";
    let ownerTeacherId = teacher.id;

    if (d.assessorRole === "INSTRUCTOR") {
      if (!d.dudiId) {
        return NextResponse.json(
          { error: "TP untuk Instruktur DUDI wajib memilih DUDI mitra." },
          { status: 400 }
        );
      }
      const dudi = await prisma.dudiPartner.findFirst({
        where: isAdmin ? { id: d.dudiId } : { id: d.dudiId, teacherId: teacher.id },
      });
      if (!dudi) {
        return NextResponse.json(
          { error: "DUDI mitra tidak ditemukan." },
          { status: 404 }
        );
      }
      ownerTeacherId = dudi.teacherId;
    } else if (d.dudiId) {
      const dudi = await prisma.dudiPartner.findFirst({
        where: isAdmin ? { id: d.dudiId } : { id: d.dudiId, teacherId: teacher.id },
      });
      if (!dudi) {
        return NextResponse.json(
          { error: "DUDI mitra tidak ditemukan." },
          { status: 404 }
        );
      }
      ownerTeacherId = dudi.teacherId;
    } else if (isAdmin) {
      if (!d.teacherId) {
        return NextResponse.json(
          {
            error:
              "Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih Guru Pembimbing pemilik TP terlebih dahulu.",
          },
          { status: 400 }
        );
      }
      const targetTeacher = await prisma.teacher.findUnique({
        where: { id: d.teacherId },
        select: { id: true, role: true },
      });
      if (!targetTeacher) {
        return NextResponse.json(
          { error: "Guru pembimbing tujuan tidak ditemukan." },
          { status: 404 }
        );
      }
      if (targetTeacher.role !== "TEACHER") {
        return NextResponse.json(
          {
            error:
              "Akun Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih akun Guru Pembimbing.",
          },
          { status: 400 }
        );
      }
      ownerTeacherId = targetTeacher.id;
    }

    const count = await prisma.learningObjective.count({
      where: {
        teacherId: ownerTeacherId,
        assessorRole: d.assessorRole,
        ...(d.dudiId ? { dudiId: d.dudiId } : {}),
      },
    });

    const created = await prisma.learningObjective.create({
      data: {
        teacherId: ownerTeacherId,
        dudiId: d.dudiId || null,
        templateGroup: d.templateGroup ?? "CUSTOM",
        concentration: d.concentration?.trim() || null,
        title: d.title,
        description: d.description?.trim() || null,
        assessorRole: d.assessorRole,
        defaultFollowUp: d.defaultFollowUp?.trim() || null,
        weight: d.weight,
        orderIndex: d.orderIndex ?? count + 1,
        indicators: {
          create: d.indicators.map((ind, idx) => ({
            category: ind.category?.trim() || null,
            description: ind.description.trim(),
            orderIndex: ind.orderIndex ?? idx + 1,
          })),
        },
      },
      include: {
        dudi: { select: { id: true, name: true, concentration: true } },
        indicators: { orderBy: { orderIndex: "asc" } },
        _count: { select: { assessments: true } },
      },
    });

    return NextResponse.json({ rubric: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/rubrics error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan Tujuan Pembelajaran." },
      { status: 500 }
    );
  }
}
