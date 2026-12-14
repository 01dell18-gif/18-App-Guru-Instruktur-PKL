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
  const entry = await prisma.studentLogbook.findFirst({
    where: { id, studentId: student.id },
    select: { id: true },
  });
  if (!entry) {
    return NextResponse.json(
      { error: "Entri jurnal tidak ditemukan." },
      { status: 404 }
    );
  }

  await prisma.studentLogbook.delete({ where: { id: entry.id } });
  return NextResponse.json({ ok: true, deletedId: id });
}
