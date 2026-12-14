import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { encryptPin, requireTeacherApi } from "@/lib/auth";
import { getStudentConsolidation } from "@/lib/consolidation";
import { recordAuditLog } from "@/lib/audit";
import { studentUpdateSchema } from "@/lib/validation";
import { parseSubmissionPayload } from "@/lib/student-deliverables";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const consolidation = await getStudentConsolidation(
    id,
    isAdmin ? null : teacher.id
  );
  if (!consolidation) {
    return NextResponse.json(
      { error: "Data murid tidak ditemukan." },
      { status: 404 }
    );
  }

  const ownerTeacherId = consolidation.teacher.id;
  const teacherObjectiveIds = consolidation.teacherRows.map(
    (r) => r.learningObjectiveId
  );
  const [teacherObjectives, auditLogs, studentLogbooks, studentSubmissions] =
    await Promise.all([
      prisma.learningObjective.findMany({
        where: {
          id: { in: teacherObjectiveIds },
          teacherId: ownerTeacherId,
          assessorRole: "TEACHER",
        },
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: {
          indicators: { orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }] },
          assessments: {
            where: { studentId: id, assessedByRole: "TEACHER" },
            orderBy: { taskNumber: "asc" },
            include: {
              details: true,
            },
          },
        },
      }),
      prisma.auditLog.findMany({
        where: { teacherId: ownerTeacherId, studentId: id },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.studentLogbook.findMany({
        where: { studentId: id },
        orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
        take: 60,
      }),
      prisma.studentTaskSubmission.findMany({
        where: { studentId: id },
        orderBy: [{ workDate: "desc" }, { createdAt: "desc" }],
        take: 60,
        include: {
          learningObjective: {
            select: { id: true, title: true, assessorRole: true },
          },
        },
      }),
    ]);

  return NextResponse.json({
    consolidation,
    teacherObjectives,
    auditLogs,
    studentLogbooks: studentLogbooks.map((l) => ({
      id: l.id,
      activityDate: l.entryDate.toISOString(),
      title: l.activityTitle,
      description: l.activityDetail,
      reflection: l.reflection,
      createdAt: l.createdAt.toISOString(),
    })),
    studentSubmissions: studentSubmissions.map((s) => ({
      id: s.id,
      taskType: s.taskType,
      learningObjectiveId: s.learningObjectiveId,
      learningObjectiveTitle: s.learningObjective?.title ?? null,
      learningObjectiveRole: s.learningObjective?.assessorRole ?? null,
      taskNumber: s.taskNumber,
      title: s.title,
      workDate: s.workDate.toISOString(),
      payload: parseSubmissionPayload(s.payloadJson),
      evidenceUrl: s.evidenceUrl,
      hasAttachment: Boolean(s.attachmentData),
      attachmentName: s.attachmentName,
      attachmentMime: s.attachmentMime,
      attachmentPreviewData: s.attachmentMime.startsWith("image/")
        ? s.attachmentData
        : "",
      status: s.status,
      reviewerNote: s.reviewerNote,
      updatedAt: s.updatedAt.toISOString(),
    })),
  });
}

export async function PATCH(req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const existing = await prisma.student.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
    include: {
      attendanceAndFinalNote: { select: { finalizedAt: true } },
    },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Data murid tidak ditemukan." },
      { status: 404 }
    );
  }
  if (existing.attendanceAndFinalNote?.finalizedAt) {
    return NextResponse.json(
      {
        error:
          "Rapor murid sudah difinalisasi dan terkunci. Buka kunci finalisasi di halaman Detail Murid sebelum mengubah identitas/konsentrasi murid.",
      },
      { status: 423 }
    );
  }

  try {
    const body = await req.json();
    const parsed = studentUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
        { status: 400 }
      );
    }

    const { portalPin: rawPortalPin, ...studentFields } = parsed.data;
    const updated = await prisma.student.update({
      where: { id },
      data: {
        ...studentFields,
        ...(rawPortalPin
          ? {
              portalPin: encryptPin(rawPortalPin),
              portalPinVersion: { increment: 1 },
              failedPortalPinAttempts: 0,
              portalPinLockedUntil: null,
            }
          : {}),
      },
    });

    await recordAuditLog({
      teacherId: existing.teacherId,
      studentId: existing.id,
      actorRole: isAdmin ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "UPDATE_STUDENT",
      entityType: "Student",
      entityId: existing.id,
      summary: `Data murid "${updated.name}" (NIS ${updated.nis}, ${updated.className}, ${updated.concentration}) diperbarui${
        rawPortalPin ? " termasuk PIN Portal" : ""
      }.`,
    });

    return NextResponse.json({ student: updated });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "NIS sudah digunakan murid lain pada Guru Pembimbing yang sama." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Gagal memperbarui data murid." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const existing = await prisma.student.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
    include: {
      attendanceAndFinalNote: { select: { finalizedAt: true } },
    },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Data murid tidak ditemukan." },
      { status: 404 }
    );
  }
  if (existing.attendanceAndFinalNote?.finalizedAt) {
    return NextResponse.json(
      {
        error: `Rapor murid "${existing.name}" sudah difinalisasi dan terkunci. Buka kunci finalisasi di halaman Detail Murid sebelum menghapus data murid.`,
      },
      { status: 423 }
    );
  }

  await prisma.student.delete({ where: { id } });

  await recordAuditLog({
    teacherId: existing.teacherId,
    actorRole: isAdmin ? "ADMIN" : "TEACHER",
    actorLabel: teacher.name,
    action: "DELETE_STUDENT",
    entityType: "Student",
    entityId: existing.id,
    summary: `Data murid "${existing.name}" (NIS ${existing.nis}) dihapus permanen beserta seluruh nilainya.`,
  });

  return NextResponse.json({ ok: true });
}
