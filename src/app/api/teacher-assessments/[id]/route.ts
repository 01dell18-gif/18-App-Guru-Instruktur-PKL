import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const existing = await prisma.assessment.findFirst({
    where: isAdmin
      ? { id }
      : {
          id,
          student: { teacherId: teacher.id },
        },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          teacherId: true,
          attendanceAndFinalNote: { select: { finalizedAt: true } },
        },
      },
      learningObjective: { select: { title: true } },
    },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Data penilaian tidak ditemukan." },
      { status: 404 }
    );
  }
  if (existing.assessedByRole !== "TEACHER") {
    return NextResponse.json(
      {
        error:
          "Akses ditolak (RBAC): Guru tidak dapat menghapus penilaian Instruktur DUDI.",
      },
      { status: 403 }
    );
  }
  if (existing.student.attendanceAndFinalNote?.finalizedAt) {
    return NextResponse.json(
      {
        error:
          "Rapor murid sudah difinalisasi dan terkunci. Buka kembali finalisasi sebelum menghapus nilai.",
      },
      { status: 423 }
    );
  }

  await prisma.assessment.delete({ where: { id } });

  await recordAuditLog({
    teacherId: existing.student.teacherId,
    studentId: existing.studentId,
    actorRole: isAdmin ? "ADMIN" : "TEACHER",
    actorLabel: teacher.name,
    action: "DELETE_TEACHER_ASSESSMENT",
    entityType: "Assessment",
    entityId: existing.id,
    summary: `Hapus nilai Guru Tugas ${existing.taskNumber} (${existing.score}) pada "${existing.learningObjective.title.slice(
      0,
      45
    )}".`,
  });

  return NextResponse.json({ ok: true });
}
