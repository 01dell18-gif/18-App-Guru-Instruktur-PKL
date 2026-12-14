import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";

export async function DELETE(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const url = new URL(req.url);
    const all = url.searchParams.get("all");
    const id = url.searchParams.get("id")?.trim();

    if (all === "1" || all === "true") {
      const deleted = await prisma.auditLog.deleteMany({});
      return NextResponse.json({
        ok: true,
        deletedCount: deleted.count,
        actor: admin.name,
      });
    }

    if (!id) {
      return NextResponse.json(
        { error: "Parameter id atau all=1 diperlukan." },
        { status: 400 }
      );
    }

    const existing = await prisma.auditLog.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Log audit tidak ditemukan." },
        { status: 404 }
      );
    }

    await prisma.auditLog.delete({ where: { id } });
    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err) {
    console.error("[DELETE /api/admin/audit-logs]", err);
    return NextResponse.json(
      { error: "Gagal menghapus log audit." },
      { status: 500 }
    );
  }
}
