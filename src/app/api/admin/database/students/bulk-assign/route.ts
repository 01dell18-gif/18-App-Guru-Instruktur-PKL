import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  masterStudentBulkAssignSchema,
  syncMasterStudentsToTeacher,
} from "@/lib/master-database";

export async function POST(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = masterStudentBulkAssignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Permintaan tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;

    if (d.action === "PULL_FROM_LIVE") {
      const liveStudents = await prisma.student.findMany({
        orderBy: { createdAt: "asc" },
        include: { teacher: { select: { role: true } } },
      });
      const existingMasters = await prisma.masterStudent.findMany({
        select: { nis: true },
      });
      const existingNis = new Set(existingMasters.map((m) => m.nis.trim().toLowerCase()));
      let importedCount = 0;
      let skippedCount = 0;

      for (const s of liveStudents) {
        const key = s.nis.trim().toLowerCase();
        if (existingNis.has(key)) {
          skippedCount++;
          continue;
        }
        await prisma.masterStudent.create({
          data: {
            nis: s.nis,
            name: s.name,
            className: s.className,
            programKeahlian: s.programKeahlian,
            concentration: s.concentration,
            phone: s.phone,
            email: s.email,
            assignedTeacherId: s.teacher.role === "TEACHER" ? s.teacherId : null,
          },
        });
        existingNis.add(key);
        importedCount++;
      }

      if (importedCount > 0) {
        await recordAuditLog({
          teacherId: admin.id,
          actorRole: "ADMIN",
          actorLabel: admin.name,
          action: "PULL_LIVE_STUDENTS_TO_MASTER",
          entityType: "MasterStudent",
          summary: `Menarik ${importedCount} murid aktif ke Database Murid Master (${skippedCount} sudah ada).`,
        });
      }

      return NextResponse.json({
        ok: true,
        importedCount,
        skippedCount,
        message: `Selesai menarik data aktif: ${importedCount} murid masuk ke Database Master (${skippedCount} sudah terdaftar).`,
      });
    }

    if (d.ids.length === 0) {
      return NextResponse.json(
        { error: "Pilih minimal 1 murid terlebih dahulu." },
        { status: 400 }
      );
    }

    let teacherName = "Belum Diplot";
    if (d.assignedTeacherId) {
      const teacher = await prisma.teacher.findUnique({
        where: { id: d.assignedTeacherId },
        select: { id: true, name: true, role: true },
      });
      if (!teacher) {
        return NextResponse.json(
          { error: "Guru pembimbing tujuan tidak ditemukan." },
          { status: 404 }
        );
      }
      if (teacher.role !== "TEACHER") {
        return NextResponse.json(
          {
            error:
              "Akun Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih akun Guru Pembimbing.",
          },
          { status: 400 }
        );
      }
      teacherName = teacher.name;
    }

    const updated = await prisma.masterStudent.updateMany({
      where: { id: { in: d.ids } },
      data: { assignedTeacherId: d.assignedTeacherId ?? null },
    });

    let synced = { createdCount: 0, skippedCount: 0 };
    if (d.syncToActive && d.assignedTeacherId) {
      synced = await syncMasterStudentsToTeacher(
        d.ids,
        d.assignedTeacherId,
        { role: "ADMIN", label: admin.name },
        d.defaultPortalPin
      );
    }

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "BULK_ASSIGN_MASTER_STUDENTS",
      entityType: "MasterStudent",
      summary: `Plotting ${updated.count} murid master -> Guru: ${teacherName}${
        d.syncToActive && d.assignedTeacherId
          ? ` (+ ${synced.createdCount} masuk daftar bimbingan aktif)`
          : ""
      }.`,
    });

    return NextResponse.json({
      ok: true,
      updatedCount: updated.count,
      synced,
      message: `${updated.count} murid diplot ke "${teacherName}"${
        d.syncToActive && d.assignedTeacherId
          ? ` (${synced.createdCount} ditambahkan ke Data Murid & Nilai, ${synced.skippedCount} sudah ada).`
          : "."
      }`,
    });
  } catch (err) {
    console.error("[POST /api/admin/database/students/bulk-assign]", err);
    return NextResponse.json(
      { error: "Gagal memproses plotting/sinkronisasi murid master." },
      { status: 500 }
    );
  }
}

const bulkDeleteSchema = z.object({
  ids: z.array(z.string().trim().min(1)).max(1000).optional(),
  all: z.boolean().optional(),
});

export async function DELETE(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = bulkDeleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Permintaan hapus tidak valid." }, { status: 400 });
    }

    const { ids, all } = parsed.data;
    if (!all && (!ids || ids.length === 0)) {
      return NextResponse.json(
        { error: "Pilih murid yang akan dihapus." },
        { status: 400 }
      );
    }

    const res = await prisma.masterStudent.deleteMany({
      where: all ? undefined : { id: { in: ids } },
    });

    if (res.count > 0) {
      await recordAuditLog({
        teacherId: admin.id,
        actorRole: "ADMIN",
        actorLabel: admin.name,
        action: "BULK_DELETE_MASTER_STUDENTS",
        entityType: "MasterStudent",
        summary: `Menghapus ${res.count} murid dari Database Murid Master (data nilai guru aktif tetap aman).`,
      });
    }

    return NextResponse.json({
      ok: true,
      deletedCount: res.count,
      message: `${res.count} data murid dihapus dari Database Master.`,
    });
  } catch (err) {
    console.error("[DELETE /api/admin/database/students/bulk-assign]", err);
    return NextResponse.json(
      { error: "Gagal menghapus data murid master." },
      { status: 500 }
    );
  }
}
