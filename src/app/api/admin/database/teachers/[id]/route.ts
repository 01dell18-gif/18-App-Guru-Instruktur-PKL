import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { masterTeacherUpdateSchema } from "@/lib/master-database";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.masterTeacher.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Data guru master tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = masterTeacherUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pembaruan tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const nextEmail = d.email ? d.email.toLowerCase() : existing.email;
    let nextLinkedId = existing.linkedTeacherId;
    if (d.email && nextEmail !== existing.email) {
      const hit = await prisma.teacher.findUnique({
        where: { email: nextEmail },
        select: { id: true },
      });
      nextLinkedId = hit?.id ?? null;
    }

    const updated = await prisma.masterTeacher.update({
      where: { id },
      data: {
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.nip !== undefined ? { nip: d.nip } : {}),
        ...(d.email !== undefined ? { email: nextEmail, linkedTeacherId: nextLinkedId } : {}),
        ...(d.phone !== undefined ? { phone: d.phone } : {}),
        ...(d.department !== undefined ? { department: d.department } : {}),
        ...(d.notes !== undefined ? { notes: d.notes } : {}),
      },
      include: {
        linkedTeacher: {
          select: { id: true, name: true, email: true, role: true, isActive: true },
        },
      },
    });

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "UPDATE_MASTER_TEACHER",
      entityType: "MasterTeacher",
      entityId: updated.id,
      summary: `Database Guru Master "${updated.name}" (${updated.email}) diperbarui.`,
    });

    return NextResponse.json({
      teacher: { ...updated, hasAccount: Boolean(updated.linkedTeacher) },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Email guru sudah digunakan di Database Guru Master." },
        { status: 409 }
      );
    }
    console.error("[PATCH /api/admin/database/teachers/[id]]", err);
    return NextResponse.json(
      { error: "Gagal memperbarui data guru master." },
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
  const existing = await prisma.masterTeacher.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Data guru master tidak ditemukan." },
      { status: 404 }
    );
  }

  await prisma.masterTeacher.delete({ where: { id } });

  await recordAuditLog({
    teacherId: admin.id,
    actorRole: "ADMIN",
    actorLabel: admin.name,
    action: "DELETE_MASTER_TEACHER",
    entityType: "MasterTeacher",
    entityId: existing.id,
    summary: `Data Guru Master "${existing.name}" dihapus dari direktori (akun login aktif tidak dihapus).`,
  });

  return NextResponse.json({ ok: true });
}
