import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  masterStudentUpdateSchema,
  resolveProgramKeahlian,
} from "@/lib/master-database";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.masterStudent.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Data murid master tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = masterStudentUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pembaruan tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.assignedTeacherId) {
      const t = await prisma.teacher.findUnique({
        where: { id: d.assignedTeacherId },
        select: { id: true, role: true },
      });
      if (!t) {
        return NextResponse.json(
          { error: "Guru pembimbing tujuan tidak ditemukan." },
          { status: 404 }
        );
      }
      if (t.role !== "TEACHER") {
        return NextResponse.json(
          {
            error:
              "Akun Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih akun Guru Pembimbing.",
          },
          { status: 400 }
        );
      }
    }

    const nextConc = d.concentration ?? existing.concentration;
    const nextProg =
      d.programKeahlian !== undefined || d.concentration !== undefined
        ? resolveProgramKeahlian(d.programKeahlian ?? existing.programKeahlian, nextConc)
        : existing.programKeahlian;

    const updated = await prisma.masterStudent.update({
      where: { id },
      data: {
        ...(d.nis !== undefined ? { nis: d.nis } : {}),
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.className !== undefined ? { className: d.className } : {}),
        ...(d.concentration !== undefined ? { concentration: d.concentration } : {}),
        programKeahlian: nextProg,
        ...(d.phone !== undefined ? { phone: d.phone } : {}),
        ...(d.email !== undefined ? { email: d.email } : {}),
        ...(d.notes !== undefined ? { notes: d.notes } : {}),
        ...(d.assignedTeacherId !== undefined
          ? { assignedTeacherId: d.assignedTeacherId }
          : {}),
      },
      include: {
        assignedTeacher: {
          select: { id: true, name: true, email: true, isActive: true },
        },
      },
    });

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "UPDATE_MASTER_STUDENT",
      entityType: "MasterStudent",
      entityId: updated.id,
      summary: `Database Murid "${updated.name}" (NIS ${updated.nis}) diperbarui${
        updated.assignedTeacher ? ` -> Guru: ${updated.assignedTeacher.name}` : ""
      }.`,
    });

    return NextResponse.json({ student: updated });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "NIS sudah digunakan murid master lain." },
        { status: 409 }
      );
    }
    console.error("[PATCH /api/admin/database/students/[id]]", err);
    return NextResponse.json(
      { error: "Gagal memperbarui data murid master." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.masterStudent.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Data murid master tidak ditemukan." },
      { status: 404 }
    );
  }

  await prisma.masterStudent.delete({ where: { id } });

  await recordAuditLog({
    teacherId: admin.id,
    actorRole: "ADMIN",
    actorLabel: admin.name,
    action: "DELETE_MASTER_STUDENT",
    entityType: "MasterStudent",
    entityId: existing.id,
    summary: `Data Murid Master "${existing.name}" (NIS ${existing.nis}) dihapus dari Database Induk.`,
  });

  return NextResponse.json({ ok: true });
}
