import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdminApi } from "@/lib/auth";
import { adminTeacherUpdateSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, context: RouteContext) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.teacher.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Akun tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = adminTeacherUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pembaruan tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (id === admin.id && (d.role === "TEACHER" || d.isActive === false)) {
      return NextResponse.json(
        {
          error:
            "Admin tidak dapat menurunkan peran atau menonaktifkan akun sendiri.",
        },
        { status: 400 }
      );
    }

    const shouldBumpSession = Boolean(d.newPassword) || d.isActive === false;
    const passwordHash = d.newPassword
      ? await hashPassword(d.newPassword)
      : undefined;

    const updated = await prisma.teacher.update({
      where: { id },
      data: {
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.nip !== undefined ? { nip: d.nip } : {}),
        ...(d.email !== undefined ? { email: d.email.toLowerCase() } : {}),
        ...(d.role !== undefined ? { role: d.role } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        ...(d.schoolName !== undefined ? { schoolName: d.schoolName } : {}),
        ...(d.schoolAddress !== undefined
          ? { schoolAddress: d.schoolAddress }
          : {}),
        ...(passwordHash ? { passwordHash } : {}),
        ...(shouldBumpSession ? { sessionVersion: { increment: 1 } } : {}),
      },
      select: {
        id: true,
        name: true,
        nip: true,
        email: true,
        role: true,
        isActive: true,
        schoolName: true,
        schoolAddress: true,
        createdAt: true,
      },
    });

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "TEACHER",
      actorLabel: `${admin.name} (Admin)`,
      action: d.newPassword
        ? "RESET_TEACHER_PASSWORD"
        : "UPDATE_TEACHER_ACCOUNT",
      entityType: "Teacher",
      entityId: updated.id,
      summary: d.newPassword
        ? `Password akun ${updated.name} (${updated.email}) direset Admin dan sesi lama dicabut.`
        : `Akun ${updated.name} (${updated.email}) diperbarui (Peran: ${updated.role}, Aktif: ${updated.isActive}).`,
    });

    return NextResponse.json({ account: updated });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Email sudah terdaftar pada akun lain." },
        { status: 409 }
      );
    }
    console.error("PATCH /api/admin/teachers/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui akun." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (id === admin.id) {
    return NextResponse.json(
      { error: "Admin tidak dapat menghapus akun sendiri." },
      { status: 400 }
    );
  }

  const existing = await prisma.teacher.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Akun tidak ditemukan." },
      { status: 404 }
    );
  }

  await prisma.teacher.delete({ where: { id } });

  await recordAuditLog({
    teacherId: admin.id,
    actorRole: "TEACHER",
    actorLabel: `${admin.name} (Admin)`,
    action: "DELETE_TEACHER_ACCOUNT",
    entityType: "Teacher",
    entityId: existing.id,
    summary: `Akun ${existing.name} (${existing.email}) dihapus permanen oleh Admin.`,
  });

  return NextResponse.json({ ok: true });
}
