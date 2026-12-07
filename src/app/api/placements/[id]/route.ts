import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { placementUpdateSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

import { recordAuditLog } from "@/lib/audit";

export async function PATCH(req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const existing = await prisma.placement.findFirst({
    where: isAdmin ? { id } : { id, student: { teacherId: teacher.id } },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          teacherId: true,
          attendanceAndFinalNote: { select: { finalizedAt: true } },
        },
      },
      dudi: { select: { id: true, name: true } },
      _count: {
        select: {
          assessments: { where: { assessedByRole: "INSTRUCTOR" } },
        },
      },
    },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Penempatan PKL tidak ditemukan." },
      { status: 404 }
    );
  }
  if (existing.student.attendanceAndFinalNote?.finalizedAt) {
    return NextResponse.json(
      {
        error:
          "Rapor murid sudah difinalisasi dan terkunci. Buka kunci finalisasi terlebih dahulu untuk mengubah penempatan.",
      },
      { status: 423 }
    );
  }

  try {
    const body = await req.json();
    const parsed = placementUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const nextStart = d.startDate ? new Date(d.startDate) : existing.startDate;
    const nextEnd = d.endDate ? new Date(d.endDate) : existing.endDate;
    if (Number.isNaN(nextStart.getTime()) || Number.isNaN(nextEnd.getTime())) {
      return NextResponse.json(
        { error: "Format tanggal penempatan tidak valid." },
        { status: 400 }
      );
    }
    if (nextEnd < nextStart) {
      return NextResponse.json(
        { error: "Tanggal selesai harus sama atau setelah tanggal mulai." },
        { status: 400 }
      );
    }

    let nextDudiId = existing.dudiId;
    let nextDudiName = existing.dudi.name;
    if (d.dudiId && d.dudiId !== existing.dudiId) {
      if (existing._count.assessments > 0) {
        return NextResponse.json(
          {
            error: `Mitra DUDI tidak dapat diganti karena sudah memiliki ${existing._count.assessments} rekaman penilaian Instruktur. Tambahkan penempatan rotasi baru (TRS) atau hapus nilai terkait terlebih dahulu.`,
          },
          { status: 409 }
        );
      }
      const targetDudi = await prisma.dudiPartner.findFirst({
        where: { id: d.dudiId, teacherId: existing.student.teacherId },
        select: { id: true, name: true },
      });
      if (!targetDudi) {
        return NextResponse.json(
          {
            error:
              "Mitra DUDI tujuan tidak ditemukan pada Guru Pembimbing murid ini.",
          },
          { status: 404 }
        );
      }
      nextDudiId = targetDudi.id;
      nextDudiName = targetDudi.name;
    }

    const updated = await prisma.placement.update({
      where: { id },
      data: {
        dudiId: nextDudiId,
        ...(d.jobTitle !== undefined ? { jobTitle: d.jobTitle } : {}),
        ...(d.status !== undefined ? { status: d.status } : {}),
        ...(d.rotationOrder !== undefined ? { rotationOrder: d.rotationOrder } : {}),
        startDate: nextStart,
        endDate: nextEnd,
      },
      include: {
        dudi: { select: { name: true, instructorName: true } },
      },
    });

    await recordAuditLog({
      teacherId: existing.student.teacherId,
      studentId: existing.student.id,
      actorRole: isAdmin ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "UPDATE_PLACEMENT",
      entityType: "Placement",
      entityId: existing.id,
      summary: `Penempatan R${updated.rotationOrder} murid "${existing.student.name}" di "${nextDudiName}" (${updated.status}) diperbarui.`,
    });

    return NextResponse.json({ placement: updated });
  } catch (err) {
    console.error("PATCH /api/placements/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui penempatan." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const existing = await prisma.placement.findFirst({
    where: isAdmin ? { id } : { id, student: { teacherId: teacher.id } },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          teacherId: true,
          attendanceAndFinalNote: { select: { finalizedAt: true } },
        },
      },
      dudi: { select: { name: true } },
    },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Penempatan PKL tidak ditemukan." },
      { status: 404 }
    );
  }
  if (existing.student.attendanceAndFinalNote?.finalizedAt) {
    return NextResponse.json(
      {
        error:
          "Rapor murid sudah difinalisasi dan terkunci. Buka kunci finalisasi terlebih dahulu sebelum menghapus penempatan.",
      },
      { status: 423 }
    );
  }

  await prisma.placement.delete({ where: { id } });

  await recordAuditLog({
    teacherId: existing.student.teacherId,
    studentId: existing.student.id,
    actorRole: isAdmin ? "ADMIN" : "TEACHER",
    actorLabel: teacher.name,
    action: "DELETE_PLACEMENT",
    entityType: "Placement",
    entityId: existing.id,
    summary: `Penempatan R${existing.rotationOrder} murid "${existing.student.name}" di "${existing.dudi.name}" dihapus.`,
  });

  return NextResponse.json({ ok: true });
}
