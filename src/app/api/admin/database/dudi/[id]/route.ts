import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  masterDudiUpdateSchema,
  normalizeDudiNameKey,
} from "@/lib/master-database";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.masterDudi.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Data DUDI master tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = masterDudiUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pembaruan DUDI tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const uniqueTeacherIds =
      d.assignedTeacherIds !== undefined
        ? Array.from(new Set(d.assignedTeacherIds))
        : undefined;

    if (uniqueTeacherIds && uniqueTeacherIds.length > 0) {
      const foundTeachers = await prisma.teacher.findMany({
        where: { id: { in: uniqueTeacherIds } },
        select: { id: true, role: true },
      });
      if (foundTeachers.length !== uniqueTeacherIds.length) {
        return NextResponse.json(
          { error: "Sebagian Guru Pembimbing tujuan tidak ditemukan." },
          { status: 404 }
        );
      }
      if (foundTeachers.some((t) => t.role !== "TEACHER")) {
        return NextResponse.json(
          {
            error:
              "Semua target plotting harus berupa akun Guru Pembimbing (Akun Admin bukan Guru Pembimbing).",
          },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (uniqueTeacherIds !== undefined) {
        await tx.masterDudiAssignment.deleteMany({
          where: { masterDudiId: id },
        });
        if (uniqueTeacherIds.length > 0) {
          await tx.masterDudiAssignment.createMany({
            data: uniqueTeacherIds.map((teacherId) => ({
              masterDudiId: id,
              teacherId,
            })),
          });
        }
      }

      return tx.masterDudi.update({
        where: { id },
        data: {
          ...(d.name !== undefined
            ? { name: d.name, nameKey: normalizeDudiNameKey(d.name) }
            : {}),
          ...(d.address !== undefined ? { address: d.address } : {}),
          ...(d.instructorName !== undefined
            ? { instructorName: d.instructorName }
            : {}),
          ...(d.instructorContact !== undefined
            ? { instructorContact: d.instructorContact }
            : {}),
          ...(d.concentration !== undefined
            ? { concentration: d.concentration }
            : {}),
          ...(d.notes !== undefined ? { notes: d.notes } : {}),
        },
        include: {
          assignments: {
            include: {
              teacher: {
                select: { id: true, name: true, email: true, isActive: true },
              },
            },
          },
        },
      });
    });

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "UPDATE_MASTER_DUDI",
      entityType: "MasterDudi",
      entityId: updated.id,
      summary: `Database DUDI "${updated.name}" diperbarui (${updated.assignments.length} guru pembimbing diplot).`,
    });

    return NextResponse.json({ dudi: updated });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Nama DUDI tersebut sudah digunakan entri lain di Database Master." },
        { status: 409 }
      );
    }
    console.error("[PATCH /api/admin/database/dudi/[id]]", err);
    return NextResponse.json(
      { error: "Gagal memperbarui data DUDI master." },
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
  const existing = await prisma.masterDudi.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Data DUDI master tidak ditemukan." },
      { status: 404 }
    );
  }

  await prisma.masterDudi.delete({ where: { id } });

  await recordAuditLog({
    teacherId: admin.id,
    actorRole: "ADMIN",
    actorLabel: admin.name,
    action: "DELETE_MASTER_DUDI",
    entityType: "MasterDudi",
    entityId: existing.id,
    summary: `Data DUDI Master "${existing.name}" dihapus dari Database Induk.`,
  });

  return NextResponse.json({ ok: true });
}
