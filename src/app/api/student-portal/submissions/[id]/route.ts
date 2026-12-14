import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStudentApi } from "@/lib/auth";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { student, errorResponse } = await requireStudentApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.studentTaskSubmission.findFirst({
    where: { id, studentId: student.id },
    select: { id: true, status: true },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Tugas tidak ditemukan." },
      { status: 404 }
    );
  }
  if (existing.status === "REVIEWED") {
    return NextResponse.json(
      {
        error:
          "Tugas yang sudah diperiksa oleh Guru Pembimbing tidak dapat dihapus.",
      },
      { status: 409 }
    );
  }

  await prisma.studentTaskSubmission.delete({ where: { id: existing.id } });
  return NextResponse.json({ ok: true, deletedId: id });
}
