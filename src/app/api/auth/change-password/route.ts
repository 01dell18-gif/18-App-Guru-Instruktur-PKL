import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  attachTeacherSessionCookie,
  hashPassword,
  requireTeacherApi,
  verifyPassword,
} from "@/lib/auth";
import { changePasswordSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Input password tidak valid." },
        { status: 400 }
      );
    }

    const record = await prisma.teacher.findUnique({
      where: { id: teacher.id },
    });
    if (!record) {
      return NextResponse.json(
        { error: "Akun guru tidak ditemukan." },
        { status: 404 }
      );
    }

    const valid = await verifyPassword(
      parsed.data.currentPassword,
      record.passwordHash
    );
    if (!valid) {
      return NextResponse.json(
        { error: "Password saat ini tidak sesuai." },
        { status: 401 }
      );
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    const updated = await prisma.teacher.update({
      where: { id: teacher.id },
      data: {
        passwordHash: newHash,
        sessionVersion: { increment: 1 },
      },
      select: { id: true, email: true, sessionVersion: true, name: true },
    });

    await recordAuditLog({
      teacherId: teacher.id,
      actorRole: "TEACHER",
      actorLabel: updated.name,
      action: "CHANGE_PASSWORD",
      entityType: "Teacher",
      entityId: teacher.id,
      summary: "Password akun Guru diperbarui dan sesi lama dicabut.",
    });

    const res = NextResponse.json({
      ok: true,
      message: "Password berhasil diubah. Sesi pada perangkat lain telah dicabut.",
    });
    attachTeacherSessionCookie(res, updated, req);
    return res;
  } catch (err) {
    console.error("POST /api/auth/change-password error:", err);
    return NextResponse.json(
      { error: "Gagal mengubah password." },
      { status: 500 }
    );
  }
}
