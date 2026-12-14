import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStudentApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { matchesConcentration } from "@/lib/consolidation";
import {
  extractAttachmentMime,
  parseSubmissionPayload,
  submissionCreateSchema,
  validateDeliverablePayload,
} from "@/lib/student-deliverables";

export async function POST(req: Request) {
  const { student, errorResponse } = await requireStudentApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = submissionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tugas tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const payloadCheck = validateDeliverablePayload(d.taskType, d.payload);
    if (!payloadCheck.ok) {
      return NextResponse.json({ error: payloadCheck.error }, { status: 400 });
    }

    let verifiedObjectiveId: string | null = null;
    if (d.learningObjectiveId) {
      const placements = await prisma.placement.findMany({
        where: { studentId: student.id },
        select: { dudiId: true },
      });
      const dudiIds = placements.map((p) => p.dudiId);
      const lo = await prisma.learningObjective.findFirst({
        where: {
          id: d.learningObjectiveId,
          teacherId: student.teacherId,
        },
        select: { id: true, dudiId: true, assessorRole: true, concentration: true },
      });
      const allowed =
        lo &&
        ((lo.dudiId && dudiIds.includes(lo.dudiId)) ||
          (!lo.dudiId &&
            lo.assessorRole === "TEACHER" &&
            matchesConcentration(lo.concentration, student.concentration)));
      if (!allowed) {
        return NextResponse.json(
          { error: "Tujuan Pembelajaran (TP) yang dipilih tidak sesuai penempatan Anda." },
          { status: 403 }
        );
      }
      verifiedObjectiveId = lo.id;
    }

    const attachmentData = d.attachmentData ?? "";
    const attachmentMime = attachmentData
      ? extractAttachmentMime(attachmentData)
      : "";
    const attachmentName = attachmentData
      ? (d.attachmentName || "lampiran-bukti").replace(/[^\w.\-\s()]/g, "_").slice(0, 140)
      : "";

    // Check update if id provided and owned by student
    let saved;
    if (d.id) {
      const existing = await prisma.studentTaskSubmission.findFirst({
        where: { id: d.id, studentId: student.id },
        select: { id: true, status: true },
      });
      if (!existing) {
        return NextResponse.json(
          { error: "Tugas yang akan diperbarui tidak ditemukan." },
          { status: 404 }
        );
      }
      if (existing.status === "REVIEWED") {
        return NextResponse.json(
          { error: "Tugas yang sudah diperiksa Guru Pembimbing tidak dapat diubah." },
          { status: 409 }
        );
      }
      saved = await prisma.studentTaskSubmission.update({
        where: { id: existing.id },
        data: {
          learningObjectiveId: verifiedObjectiveId,
          taskType: d.taskType,
          taskNumber: d.taskNumber,
          title: d.title,
          workDate: new Date(d.workDate),
          payloadJson: JSON.stringify(payloadCheck.data),
          evidenceUrl: d.evidenceUrl ?? "",
          attachmentData,
          attachmentName,
          attachmentMime,
          status: "SUBMITTED",
        },
        include: {
          learningObjective: { select: { id: true, title: true, assessorRole: true } },
        },
      });
    } else {
      saved = await prisma.studentTaskSubmission.create({
        data: {
          studentId: student.id,
          learningObjectiveId: verifiedObjectiveId,
          taskType: d.taskType,
          taskNumber: d.taskNumber,
          title: d.title,
          workDate: new Date(d.workDate),
          payloadJson: JSON.stringify(payloadCheck.data),
          evidenceUrl: d.evidenceUrl ?? "",
          attachmentData,
          attachmentName,
          attachmentMime,
          status: "SUBMITTED",
        },
        include: {
          learningObjective: { select: { id: true, title: true, assessorRole: true } },
        },
      });
    }

    await recordAuditLog({
      teacherId: student.teacherId,
      studentId: student.id,
      actorRole: "TEACHER",
      actorLabel: `Murid: ${student.name}`,
      action: "SUBMIT_STUDENT_TASK",
      entityType: "StudentTaskSubmission",
      entityId: saved.id,
      summary: `${student.name} mengirim tugas ${d.taskType}: "${saved.title}".`,
    });

    return NextResponse.json(
      {
        submission: {
          id: saved.id,
          taskType: saved.taskType,
          learningObjectiveId: saved.learningObjectiveId,
          learningObjectiveTitle: saved.learningObjective?.title ?? null,
          learningObjectiveRole: saved.learningObjective?.assessorRole ?? null,
          taskNumber: saved.taskNumber,
          title: saved.title,
          workDate: saved.workDate.toISOString(),
          payload: parseSubmissionPayload(saved.payloadJson),
          evidenceUrl: saved.evidenceUrl,
          hasAttachment: Boolean(saved.attachmentData),
          attachmentName: saved.attachmentName,
          attachmentMime: saved.attachmentMime,
          attachmentPreviewData: saved.attachmentMime.startsWith("image/")
            ? saved.attachmentData
            : "",
          status: saved.status,
          reviewerNote: saved.reviewerNote,
          updatedAt: saved.updatedAt.toISOString(),
        },
      },
      { status: d.id ? 200 : 201 }
    );
  } catch (err) {
    console.error("[POST /api/student-portal/submissions]", err);
    return NextResponse.json(
      { error: "Gagal menyimpan tugas PKL murid." },
      { status: 500 }
    );
  }
}
