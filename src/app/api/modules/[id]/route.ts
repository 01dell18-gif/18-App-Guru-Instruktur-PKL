import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { moduleUpdateSchema } from "@/lib/module-types";
import { recordAuditLog } from "@/lib/audit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const mod = await prisma.teachingModule.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
    include: {
      teacher: { select: { id: true, name: true, nip: true, schoolName: true } },
      dudi: {
        select: {
          id: true,
          name: true,
          address: true,
          instructorName: true,
          concentration: true,
        },
      },
    },
  });

  if (!mod) {
    return NextResponse.json(
      { error: "Modul ajar tidak ditemukan." },
      { status: 404 }
    );
  }

  let content = null;
  let objectiveIds: string[] = [];
  try {
    content = JSON.parse(mod.contentJson);
  } catch {
    content = null;
  }
  try {
    objectiveIds = JSON.parse(mod.objectiveIdsJson);
  } catch {
    objectiveIds = [];
  }

  return NextResponse.json(
    {
      module: {
        id: mod.id,
        teacherId: mod.teacherId,
        dudiId: mod.dudiId,
        title: mod.title,
        programKeahlian: mod.programKeahlian,
        concentration: mod.concentration,
        phase: mod.phase,
        classSemester: mod.classSemester,
        duration: mod.duration,
        sourceMode: mod.sourceMode,
        aiModelUsed: mod.aiModelUsed,
        objectiveIds,
        content,
        createdAt: mod.createdAt.toISOString(),
        updatedAt: mod.updatedAt.toISOString(),
        teacher: mod.teacher,
        dudi: mod.dudi,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const existing = await prisma.teachingModule.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
    select: { id: true, teacherId: true, title: true },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Modul ajar tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = moduleUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Data pembaruan modul tidak valid.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await prisma.teachingModule.update({
      where: { id: existing.id },
      data: {
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.programKeahlian !== undefined
          ? { programKeahlian: d.programKeahlian }
          : {}),
        ...(d.concentration !== undefined
          ? { concentration: d.concentration }
          : {}),
        ...(d.phase !== undefined ? { phase: d.phase } : {}),
        ...(d.classSemester !== undefined
          ? { classSemester: d.classSemester }
          : {}),
        ...(d.duration !== undefined ? { duration: d.duration } : {}),
        ...(d.sourceMode !== undefined ? { sourceMode: d.sourceMode } : {}),
        ...(d.aiModelUsed !== undefined ? { aiModelUsed: d.aiModelUsed } : {}),
        ...(d.objectiveIds !== undefined
          ? { objectiveIdsJson: JSON.stringify(d.objectiveIds) }
          : {}),
        ...(d.content !== undefined
          ? { contentJson: JSON.stringify(d.content) }
          : {}),
      },
    });

    await recordAuditLog({
      teacherId: existing.teacherId,
      actorRole: isAdmin ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "UPDATE_TEACHING_MODULE",
      entityType: "TeachingModule",
      entityId: updated.id,
      summary: `Memperbarui modul ajar "${updated.title}".`,
    });

    return NextResponse.json({ module: updated });
  } catch (err) {
    console.error("PATCH /api/modules/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui modul ajar." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const existing = await prisma.teachingModule.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
    select: { id: true, teacherId: true, title: true },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Modul ajar tidak ditemukan." },
      { status: 404 }
    );
  }

  await prisma.teachingModule.delete({ where: { id: existing.id } });
  await recordAuditLog({
    teacherId: existing.teacherId,
    actorRole: isAdmin ? "ADMIN" : "TEACHER",
    actorLabel: teacher.name,
    action: "DELETE_TEACHING_MODULE",
    entityType: "TeachingModule",
    entityId: existing.id,
    summary: `Menghapus modul ajar "${existing.title}".`,
  });

  return NextResponse.json({ deleted: true });
}
