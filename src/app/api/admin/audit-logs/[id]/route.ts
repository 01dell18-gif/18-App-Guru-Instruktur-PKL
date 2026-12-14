import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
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
    console.error("[DELETE /api/admin/audit-logs/[id]]", err);
    return NextResponse.json(
      { error: "Gagal menghapus log audit." },
      { status: 500 }
    );
  }
}
