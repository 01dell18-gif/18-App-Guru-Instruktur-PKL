import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  masterDudiBulkAssignSchema,
  normalizeDudiNameKey,
  syncMasterDudisToTeacher,
} from "@/lib/master-database";

export async function POST(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = masterDudiBulkAssignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Permintaan tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;

    if (d.action === "PULL_FROM_LIVE") {
      const [liveDudis, existingMasters] = await Promise.all([
        prisma.dudiPartner.findMany({
          orderBy: { createdAt: "asc" },
          include: { teacher: { select: { role: true } } },
        }),
        prisma.masterDudi.findMany({
          include: { assignments: { select: { teacherId: true } } },
        }),
      ]);

      const masterMap = new Map(
        existingMasters.map((m) => [
          m.nameKey,
          {
            id: m.id,
            teacherIds: new Set(m.assignments.map((a) => a.teacherId)),
          },
        ])
      );

      let createdCount = 0;
      let mergedAssignmentCount = 0;

      for (const live of liveDudis) {
        const isTeacherOwner = live.teacher.role === "TEACHER";
        const key = normalizeDudiNameKey(live.name);
        const existing = masterMap.get(key);
        if (!existing) {
          const created = await prisma.masterDudi.create({
            data: {
              name: live.name,
              nameKey: key,
              address: live.address,
              instructorName: live.instructorName,
              instructorContact: live.instructorContact,
              concentration: live.concentration,
              ...(isTeacherOwner
                ? {
                    assignments: {
                      create: [{ teacherId: live.teacherId }],
                    },
                  }
                : {}),
            },
            select: { id: true },
          });
          masterMap.set(key, {
            id: created.id,
            teacherIds: new Set(isTeacherOwner ? [live.teacherId] : []),
          });
          createdCount++;
        } else if (isTeacherOwner && !existing.teacherIds.has(live.teacherId)) {
          await prisma.masterDudiAssignment.create({
            data: {
              masterDudiId: existing.id,
              teacherId: live.teacherId,
            },
          });
          existing.teacherIds.add(live.teacherId);
          mergedAssignmentCount++;
        }
      }

      if (createdCount > 0 || mergedAssignmentCount > 0) {
        await recordAuditLog({
          teacherId: admin.id,
          actorRole: "ADMIN",
          actorLabel: admin.name,
          action: "PULL_LIVE_DUDI_TO_MASTER",
          entityType: "MasterDudi",
          summary: `Menarik DUDI aktif ke Database DUDI Master: ${createdCount} baru, ${mergedAssignmentCount} tautan guru digabungkan.`,
        });
      }

      return NextResponse.json({
        ok: true,
        createdCount,
        mergedAssignmentCount,
        message: `Selesai menarik data aktif: ${createdCount} DUDI baru masuk ke Database Master dan ${mergedAssignmentCount} penugasan guru digabungkan.`,
      });
    }

    if (d.ids.length === 0) {
      return NextResponse.json(
        { error: "Pilih minimal 1 mitra DUDI terlebih dahulu." },
        { status: 400 }
      );
    }

    const uniqueTeacherIds = Array.from(new Set(d.assignedTeacherIds));
    if (uniqueTeacherIds.length > 0) {
      const foundTeachers = await prisma.teacher.findMany({
        where: { id: { in: uniqueTeacherIds } },
        select: { id: true, role: true },
      });
      if (foundTeachers.length !== uniqueTeacherIds.length) {
        return NextResponse.json(
          { error: "Sebagian Guru Pembimbing tujuan tidak ditemukan." },
          { status: 404 }
        );
      }
      if (foundTeachers.some((t) => t.role !== "TEACHER")) {
        return NextResponse.json(
          {
            error:
              "Semua target plotting harus berupa akun Guru Pembimbing (Akun Admin bukan Guru Pembimbing).",
          },
          { status: 400 }
        );
      }
    }

    await prisma.$transaction(async (tx) => {
      if (d.mode === "REPLACE") {
        await tx.masterDudiAssignment.deleteMany({
          where: { masterDudiId: { in: d.ids } },
        });
        if (uniqueTeacherIds.length > 0) {
          const pairs = d.ids.flatMap((masterDudiId) =>
            uniqueTeacherIds.map((teacherId) => ({ masterDudiId, teacherId }))
          );
          await tx.masterDudiAssignment.createMany({ data: pairs });
        }
      } else {
        const existingPairs = await tx.masterDudiAssignment.findMany({
          where: {
            masterDudiId: { in: d.ids },
            teacherId: { in: uniqueTeacherIds },
          },
          select: { masterDudiId: true, teacherId: true },
        });
        const existingSet = new Set(
          existingPairs.map((p) => `${p.masterDudiId}:${p.teacherId}`)
        );
        const toCreate: Array<{ masterDudiId: string; teacherId: string }> = [];
        for (const mdId of d.ids) {
          for (const tId of uniqueTeacherIds) {
            if (!existingSet.has(`${mdId}:${tId}`)) {
              toCreate.push({ masterDudiId: mdId, teacherId: tId });
            }
          }
        }
        if (toCreate.length > 0) {
          await tx.masterDudiAssignment.createMany({ data: toCreate });
        }
      }
    });

    let totalSynced = 0;
    if (d.syncToActive && uniqueTeacherIds.length > 0) {
      for (const tid of uniqueTeacherIds) {
        const res = await syncMasterDudisToTeacher(
          d.ids,
          tid,
          { role: "ADMIN", label: admin.name },
          d.defaultPinCode
        );
        totalSynced += res.createdCount;
      }
    }

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "BULK_ASSIGN_MASTER_DUDI",
      entityType: "MasterDudi",
      summary: `Plotting ${d.ids.length} DUDI master (${d.mode}) -> ${uniqueTeacherIds.length} guru pembimbing${
        d.syncToActive ? ` (+${totalSynced} disinkronkan ke Mitra DUDI aktif)` : ""
      }.`,
    });

    return NextResponse.json({
      ok: true,
      updatedCount: d.ids.length,
      teacherCount: uniqueTeacherIds.length,
      totalSynced,
      message:
        uniqueTeacherIds.length === 0
          ? `${d.ids.length} DUDI diatur menjadi Terbuka (Semua Guru).`
          : `Plotting ${d.ids.length} DUDI ke ${uniqueTeacherIds.length} guru selesai${
              d.syncToActive ? ` (${totalSynced} DUDI baru masuk daftar guru)` : ""
            }.`,
    });
  } catch (err) {
    console.error("[POST /api/admin/database/dudi/bulk-assign]", err);
    return NextResponse.json(
      { error: "Gagal memproses plotting/sinkronisasi DUDI master." },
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
        { error: "Pilih DUDI yang akan dihapus." },
        { status: 400 }
      );
    }

    const res = await prisma.masterDudi.deleteMany({
      where: all ? undefined : { id: { in: ids } },
    });

    if (res.count > 0) {
      await recordAuditLog({
        teacherId: admin.id,
        actorRole: "ADMIN",
        actorLabel: admin.name,
        action: "BULK_DELETE_MASTER_DUDI",
        entityType: "MasterDudi",
        summary: `Menghapus ${res.count} entri dari Database DUDI Master (data DUDI aktif guru tetap aman).`,
      });
    }

    return NextResponse.json({
      ok: true,
      deletedCount: res.count,
      message: `${res.count} data DUDI dihapus dari Database Master.`,
    });
  } catch (err) {
    console.error("[DELETE /api/admin/database/dudi/bulk-assign]", err);
    return NextResponse.json(
      { error: "Gagal menghapus data DUDI master." },
      { status: 500 }
    );
  }
}
