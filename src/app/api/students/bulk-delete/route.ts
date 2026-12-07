import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const bulkDeleteSchema = z.object({
  confirmText: z.string().trim(),
  teacherId: z.string().trim().optional(),
});

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = bulkDeleteSchema.safeParse(body);
    if (!parsed.success || parsed.data.confirmText !== "HAPUS MURID") {
      return NextResponse.json(
        {
          error:
            'Konfirmasi tidak sesuai. Ketik tepat "HAPUS MURID" (huruf kapital) untuk melanjutkan.',
        },
        { status: 400 }
      );
    }

    const isAdmin = teacher.role === "ADMIN";
    const requestedTeacherId = parsed.data.teacherId;
    const scopeTeacherId = isAdmin
      ? requestedTeacherId && requestedTeacherId !== "ALL"
        ? requestedTeacherId
        : null
      : teacher.id;

    const candidates = await prisma.student.findMany({
      where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
      select: {
        id: true,
        teacherId: true,
        attendanceAndFinalNote: { select: { finalizedAt: true } },
      },
    });

    const deletableIds = candidates
      .filter((s) => !s.attendanceAndFinalNote?.finalizedAt)
      .map((s) => s.id);
    const protectedFinalizedCount = candidates.length - deletableIds.length;

    if (deletableIds.length === 0) {
      return NextResponse.json(
        {
          deletedCount: 0,
          protectedFinalizedCount,
          error:
            protectedFinalizedCount > 0
              ? `Tidak ada murid yang dihapus karena seluruh ${protectedFinalizedCount} murid sudah berstatus Final (terkunci). Buka kunci finalisasi terlebih dahulu bila ingin menghapus.`
              : "Tidak ada data murid pada cakupan yang dipilih.",
        },
        { status: protectedFinalizedCount > 0 ? 423 : 400 }
      );
    }

    const result = await prisma.student.deleteMany({
      where: { id: { in: deletableIds } },
    });

    await recordAuditLog({
      teacherId: scopeTeacherId ?? teacher.id,
      actorRole: isAdmin ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "BULK_DELETE_STUDENTS",
      entityType: "Student",
      summary: `Hapus massal ${result.count} data murid${
        scopeTeacherId ? "" : " (lintas semua guru)"
      }${
        protectedFinalizedCount > 0
          ? `; ${protectedFinalizedCount} murid terfinalisasi otomatis dilindungi`
          : ""
      }.`,
    });

    return NextResponse.json({
      deletedCount: result.count,
      protectedFinalizedCount,
      message: `${result.count} data murid berhasil dihapus permanen${
        protectedFinalizedCount > 0
          ? ` (${protectedFinalizedCount} murid berstatus Final otomatis dilindungi & dilewati)`
          : ""
      }.`,
    });
  } catch (err) {
    console.error("POST /api/students/bulk-delete error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus semua data murid." },
      { status: 500 }
    );
  }
}
