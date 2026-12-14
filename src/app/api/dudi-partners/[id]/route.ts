import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptPin, encryptPin, requireTeacherApi } from "@/lib/auth";
import { dudiUpdateSchema } from "@/lib/validation";
import { clearRateLimitPrefix } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const existing = await prisma.dudiPartner.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Mitra DUDI tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = dudiUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const currentPlainPin = decryptPin(existing.pinCode);
    const pinChanged = d.pinCode !== undefined && d.pinCode !== currentPlainPin;

    const updated = await prisma.dudiPartner.update({
      where: { id },
      data: {
        ...(d.name !== undefined ? { name: d.name } : {}),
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
        ...(d.instructorSignatureUrl !== undefined
          ? { instructorSignatureUrl: d.instructorSignatureUrl ?? null }
          : {}),
        ...(pinChanged && d.pinCode
          ? {
              pinCode: encryptPin(d.pinCode),
              pinVersion: { increment: 1 },
              failedPinAttempts: 0,
              pinLockedUntil: null,
            }
          : {}),
      },
    });

    if (pinChanged) {
      clearRateLimitPrefix(`dudi-pin:${existing.id}:`);
    }

    await recordAuditLog({
      teacherId: existing.teacherId,
      actorRole: isAdmin ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "UPDATE_DUDI",
      entityType: "DudiPartner",
      entityId: existing.id,
      summary: `Data mitra DUDI "${updated.name}" diperbarui${
        pinChanged ? " (PIN baru diset & sesi instruktur lama dicabut)" : ""
      }.`,
    });

    return NextResponse.json({
      dudiPartner: { ...updated, pinCode: decryptPin(updated.pinCode) },
    });
  } catch (err) {
    console.error("PATCH /api/dudi-partners/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui data DUDI." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const existing = await prisma.dudiPartner.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Mitra DUDI tidak ditemukan." },
      { status: 404 }
    );
  }

  const finalizedPlacementCount = await prisma.placement.count({
    where: {
      dudiId: id,
      student: { attendanceAndFinalNote: { finalizedAt: { not: null } } },
    },
  });
  if (finalizedPlacementCount > 0) {
    return NextResponse.json(
      {
        error: `Mitra DUDI "${existing.name}" tidak dapat dihapus karena memiliki ${finalizedPlacementCount} murid dengan rapor sudah difinalisasi. Buka kunci finalisasi murid terkait terlebih dahulu.`,
      },
      { status: 423 }
    );
  }

  await prisma.dudiPartner.delete({ where: { id } });
  clearRateLimitPrefix(`dudi-pin:${existing.id}:`);

  await recordAuditLog({
    teacherId: existing.teacherId,
    actorRole: isAdmin ? "ADMIN" : "TEACHER",
    actorLabel: teacher.name,
    action: "DELETE_DUDI",
    entityType: "DudiPartner",
    entityId: existing.id,
    summary: `Mitra DUDI "${existing.name}" dihapus beserta penempatan terkait.`,
  });

  return NextResponse.json({ ok: true });
}
