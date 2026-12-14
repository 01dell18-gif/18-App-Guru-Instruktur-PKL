import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const reviewSchema = z.object({
  status: z.enum(["SUBMITTED", "REVIEWED"]).optional(),
  reviewerNote: z.string().trim().max(1500),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; submissionId: string }> }
) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id, submissionId } = await context.params;
  const isAdmin = teacher.role === "ADMIN";

  const student = await prisma.student.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
    select: { id: true, name: true, teacherId: true },
  });
  if (!student) {
    return NextResponse.json(
      { error: "Data murid tidak ditemukan." },
      { status: 404 }
    );
  }

  const existing = await prisma.studentTaskSubmission.findFirst({
    where: { id: submissionId, studentId: student.id },
    select: { id: true, title: true },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Tugas murid tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Catatan tidak valid." },
        { status: 400 }
      );
    }

    const updated = await prisma.studentTaskSubmission.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status ?? "REVIEWED",
        reviewerNote: parsed.data.reviewerNote,
      },
    });

    await recordAuditLog({
      teacherId: student.teacherId,
      studentId: student.id,
      actorRole: teacher.role,
      actorLabel: teacher.name,
      action: "REVIEW_STUDENT_TASK",
      entityType: "StudentTaskSubmission",
      entityId: updated.id,
      summary: `${teacher.name} menelaah tugas "${existing.title}" milik ${student.name}.`,
    });

    return NextResponse.json({
      ok: true,
      submission: {
        id: updated.id,
        status: updated.status,
        reviewerNote: updated.reviewerNote,
      },
    });
  } catch (err) {
    console.error("[PATCH /api/students/[id]/submissions/[submissionId]]", err);
    return NextResponse.json(
      { error: "Gagal menyimpan catatan telaah." },
      { status: 500 }
    );
  }
}
