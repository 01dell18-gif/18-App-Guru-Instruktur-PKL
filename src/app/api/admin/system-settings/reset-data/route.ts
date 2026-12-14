import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi, verifyPassword } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  executeSchoolDataReset,
  getSchoolDataResetPreview,
} from "@/lib/reset-school-data";

const resetRequestSchema = z.object({
  adminPassword: z.string().min(1, "Password akun Admin wajib diisi."),
  confirmPhrase: z.string().trim(),
  includeMasterDatabase: z.boolean().default(true),
  includeNonAdminTeachers: z.boolean().default(false),
});

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const preview = await getSchoolDataResetPreview(prisma);
  return NextResponse.json(preview, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = resetRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Permintaan reset tidak valid." },
        { status: 400 }
      );
    }

    const {
      adminPassword,
      confirmPhrase,
      includeMasterDatabase,
      includeNonAdminTeachers,
    } = parsed.data;

    if (confirmPhrase.toUpperCase() !== "HAPUS DATA") {
      return NextResponse.json(
        { error: 'Ketik tepat "HAPUS DATA" pada kolom konfirmasi.' },
        { status: 400 }
      );
    }

    const adminRecord = await prisma.teacher.findUnique({
      where: { id: admin.id },
      select: { id: true, role: true, passwordHash: true },
    });
    if (!adminRecord || adminRecord.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Akun Admin tidak valid." },
        { status: 403 }
      );
    }

    const validPassword = await verifyPassword(
      adminPassword,
      adminRecord.passwordHash
    );
    if (!validPassword) {
      return NextResponse.json(
        { error: "Password akun Admin tidak sesuai." },
        { status: 403 }
      );
    }

    const deleted = await executeSchoolDataReset(prisma, {
      includeMasterDatabase,
      includeNonAdminTeachers,
    });

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "RESET_SCHOOL_DATA",
      entityType: "SystemSetting",
      summary: `Reset data sekolah selesai: ${deleted.students} murid, ${deleted.dudiPartners} DUDI, ${deleted.learningObjectives} TP, ${deleted.assessments} penilaian${
        includeMasterDatabase
          ? `, ${deleted.masterStudents} master murid, ${deleted.masterDudis} master DUDI, ${deleted.masterTeachers} master guru`
          : ""
      }${
        includeNonAdminTeachers
          ? `, ${deleted.nonAdminTeachers} akun guru non-Admin`
          : ""
      } dihapus. Akun Admin & pengaturan default tetap aman.`,
    });

    return NextResponse.json(
      {
        ok: true,
        deleted,
        message:
          "Data PKL berhasil dihapus untuk pembuatan data baru. Akun Admin dan pengaturan default sekolah tetap dipertahankan.",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("POST /api/admin/system-settings/reset-data error:", err);
    return NextResponse.json(
      { error: "Gagal menjalankan penghapusan data sekolah." },
      { status: 500 }
    );
  }
}
