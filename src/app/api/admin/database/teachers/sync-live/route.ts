import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST() {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const accounts = await prisma.teacher.findMany({
    where: { role: "TEACHER" },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      nip: true,
      email: true,
      phone: true,
      role: true,
    },
  });

  const existingMasters = await prisma.masterTeacher.findMany({
    select: { id: true, email: true, linkedTeacherId: true },
  });
  const byEmail = new Map(
    existingMasters.map((m) => [m.email.trim().toLowerCase(), m])
  );

  let importedCount = 0;
  let linkedCount = 0;

  for (const acc of accounts) {
    const emailLower = acc.email.trim().toLowerCase();
    const hit = byEmail.get(emailLower);
    if (!hit) {
      await prisma.masterTeacher.create({
        data: {
          name: acc.name,
          nip: acc.nip,
          email: emailLower,
          phone: acc.phone,
          department: acc.role === "ADMIN" ? "Admin Sekolah" : "Guru Pembimbing PKL",
          linkedTeacherId: acc.id,
        },
      });
      importedCount++;
    } else if (!hit.linkedTeacherId) {
      await prisma.masterTeacher.update({
        where: { id: hit.id },
        data: { linkedTeacherId: acc.id },
      });
      linkedCount++;
    }
  }

  if (importedCount > 0 || linkedCount > 0) {
    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "PULL_LIVE_TEACHERS_TO_MASTER",
      entityType: "MasterTeacher",
      summary: `Sinkronisasi akun guru aktif ke Database Guru: ${importedCount} guru baru ditarik, ${linkedCount} ditautkan.`,
    });
  }

  return NextResponse.json({
    ok: true,
    importedCount,
    linkedCount,
    message: `Sinkronisasi selesai: ${importedCount} guru baru ditarik, ${linkedCount} ditautkan ke akun aktif.`,
  });
}
