import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDudiApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

interface RouteContext {
  params: Promise<{ accessToken: string; id: string }>;
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { accessToken, id } = await context.params;
  const { dudi, errorResponse } = await requireDudiApi(accessToken);
  if (errorResponse) return errorResponse;

  const existing = await prisma.assessment.findFirst({
    where: {
      id,
      assessedByRole: "INSTRUCTOR",
      placement: { dudiId: dudi.id },
    },
    include: {
      student: {
        select: {
          attendanceAndFinalNote: { select: { finalizedAt: true } },
        },
      },
      learningObjective: { select: { title: true } },
    },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Penilaian tidak ditemukan atau di luar kewenangan DUDI ini." },
      { status: 404 }
    );
  }

  if (existing.student.attendanceAndFinalNote?.finalizedAt) {
    return NextResponse.json(
      {
        error:
          "Rapor murid sudah difinalisasi dan dikunci oleh Guru Pembimbing.",
      },
      { status: 423 }
    );
  }

  await prisma.assessment.delete({ where: { id } });

  await recordAuditLog({
    teacherId: dudi.teacherId,
    studentId: existing.studentId,
    actorRole: "INSTRUCTOR",
    actorLabel: `${dudi.instructorName} (${dudi.name})`,
    action: "DELETE_DUDI_ASSESSMENT",
    entityType: "Assessment",
    entityId: existing.id,
    summary: `Hapus nilai DUDI Tugas ${existing.taskNumber} (${existing.score}) pada "${existing.learningObjective.title.slice(
      0,
      45
    )}".`,
  });

  return NextResponse.json({ ok: true });
}
