import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { clearRateLimitPrefix } from "@/lib/rate-limit";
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
    if (!parsed.success || parsed.data.confirmText !== "HAPUS DUDI") {
      return NextResponse.json(
        {
          error:
            'Konfirmasi tidak sesuai. Ketik tepat "HAPUS DUDI" (huruf kapital) untuk melanjutkan.',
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

    const candidates = await prisma.dudiPartner.findMany({
      where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
      select: {
        id: true,
        placements: {
          where: {
            student: { attendanceAndFinalNote: { finalizedAt: { not: null } } },
          },
          select: { id: true },
          take: 1,
        },
      },
    });

    const deletableIds = candidates
      .filter((d) => d.placements.length === 0)
      .map((d) => d.id);
    const protectedFinalizedCount = candidates.length - deletableIds.length;

    if (deletableIds.length === 0) {
      return NextResponse.json(
        {
          deletedCount: 0,
          protectedFinalizedCount,
          error:
            protectedFinalizedCount > 0
              ? `Tidak ada DUDI yang dihapus karena seluruh ${protectedFinalizedCount} DUDI memiliki murid dengan rapor berstatus Final (terkunci). Buka kunci finalisasi murid terkait terlebih dahulu.`
              : "Tidak ada data mitra DUDI pada cakupan yang dipilih.",
        },
        { status: protectedFinalizedCount > 0 ? 423 : 400 }
      );
    }

    const result = await prisma.dudiPartner.deleteMany({
      where: { id: { in: deletableIds } },
    });

    for (const id of deletableIds) {
      clearRateLimitPrefix(`dudi-pin:${id}:`);
    }

    await recordAuditLog({
      teacherId: scopeTeacherId ?? teacher.id,
      actorRole: isAdmin ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "BULK_DELETE_DUDIS",
      entityType: "DudiPartner",
      summary: `Hapus massal ${result.count} mitra DUDI${
        scopeTeacherId ? "" : " (lintas semua guru)"
      }${
        protectedFinalizedCount > 0
          ? `; ${protectedFinalizedCount} DUDI dengan murid terfinalisasi otomatis dilindungi`
          : ""
      }.`,
    });

    return NextResponse.json({
      deletedCount: result.count,
      protectedFinalizedCount,
      message: `${result.count} mitra DUDI berhasil dihapus permanen${
        protectedFinalizedCount > 0
          ? ` (${protectedFinalizedCount} DUDI dengan murid Final otomatis dilindungi & dilewati)`
          : ""
      }.`,
    });
  } catch (err) {
    console.error("POST /api/dudi-partners/bulk-delete error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus semua data mitra DUDI." },
      { status: 500 }
    );
  }
}
