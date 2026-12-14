import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  masterDudiCreateSchema,
  normalizeDudiNameKey,
  syncMasterDudisToTeacher,
} from "@/lib/master-database";

export async function GET(req: Request) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const concentration = (url.searchParams.get("concentration") ?? "").trim();
  const assignedTeacherId = (url.searchParams.get("assignedTeacherId") ?? "ALL").trim();

  const [allMasters, teachers, liveDudis] = await Promise.all([
    prisma.masterDudi.findMany({
      orderBy: { name: "asc" },
      include: {
        assignments: {
          include: {
            teacher: {
              select: { id: true, name: true, email: true, isActive: true },
            },
          },
        },
      },
    }),
    prisma.teacher.findMany({
      where: { role: "TEACHER" },
      orderBy: [{ name: "asc" }],
      select: { id: true, name: true, email: true, role: true, isActive: true },
    }),
    prisma.dudiPartner.findMany({
      select: {
        id: true,
        name: true,
        teacherId: true,
        teacher: { select: { id: true, name: true } },
      },
    }),
  ]);

  const liveByKey = new Map<string, Array<{ id: string; teacherId: string; teacherName: string }>>();
  for (const d of liveDudis) {
    const key = normalizeDudiNameKey(d.name);
    const list = liveByKey.get(key) ?? [];
    list.push({ id: d.id, teacherId: d.teacherId, teacherName: d.teacher.name });
    liveByKey.set(key, list);
  }

  const enriched = allMasters.map((m) => ({
    id: m.id,
    name: m.name,
    nameKey: m.nameKey,
    address: m.address,
    instructorName: m.instructorName,
    instructorContact: m.instructorContact,
    concentration: m.concentration,
    notes: m.notes,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
    assignedTeachers: m.assignments.map((a) => a.teacher),
    assignedTeacherIds: m.assignments.map((a) => a.teacherId),
    activeLinks: liveByKey.get(m.nameKey) ?? [],
  }));

  const filtered = enriched.filter((d) => {
    if (concentration && d.concentration !== concentration) return false;
    if (assignedTeacherId === "UNASSIGNED" && d.assignedTeachers.length > 0) {
      return false;
    }
    if (
      assignedTeacherId !== "ALL" &&
      assignedTeacherId !== "UNASSIGNED" &&
      !d.assignedTeacherIds.includes(assignedTeacherId)
    ) {
      return false;
    }
    if (q) {
      const hay = [
        d.name,
        d.address,
        d.instructorName,
        d.instructorContact,
        d.concentration,
        d.notes,
        d.assignedTeachers.map((t) => t.name).join(" "),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const concentrations = Array.from(
    new Set(allMasters.map((d) => d.concentration).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, "id"));

  return NextResponse.json({
    dudis: filtered,
    filterOptions: { concentrations, teachers },
    stats: {
      total: enriched.length,
      filtered: filtered.length,
      assigned: enriched.filter((d) => d.assignedTeachers.length > 0).length,
      openToAll: enriched.filter((d) => d.assignedTeachers.length === 0).length,
      syncedActive: enriched.filter((d) => d.activeLinks.length > 0).length,
    },
  });
}

export async function POST(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = masterDudiCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data DUDI master tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const uniqueTeacherIds = Array.from(new Set(d.assignedTeacherIds));
    if (uniqueTeacherIds.length > 0) {
      const foundTeachers = await prisma.teacher.findMany({
        where: { id: { in: uniqueTeacherIds } },
        select: { id: true, role: true },
      });
      if (foundTeachers.length !== uniqueTeacherIds.length) {
        return NextResponse.json(
          { error: "Sebagian Guru Pembimbing yang dipilih tidak ditemukan." },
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

    const nameKey = normalizeDudiNameKey(d.name);
    const created = await prisma.masterDudi.create({
      data: {
        name: d.name,
        nameKey,
        address: d.address ?? "",
        instructorName: d.instructorName,
        instructorContact: d.instructorContact ?? "",
        concentration: d.concentration ?? "",
        notes: d.notes ?? "",
        ...(uniqueTeacherIds.length > 0
          ? {
              assignments: {
                create: uniqueTeacherIds.map((teacherId) => ({ teacherId })),
              },
            }
          : {}),
      },
      include: {
        assignments: {
          include: {
            teacher: { select: { id: true, name: true, email: true, isActive: true } },
          },
        },
      },
    });

    if (d.syncToActive && uniqueTeacherIds.length > 0) {
      for (const tid of uniqueTeacherIds) {
        await syncMasterDudisToTeacher(
          [created.id],
          tid,
          { role: "ADMIN", label: admin.name },
          d.defaultPinCode
        );
      }
    }

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "CREATE_MASTER_DUDI",
      entityType: "MasterDudi",
      entityId: created.id,
      summary: `Data DUDI Master "${created.name}" ditambahkan (${created.assignments.length} guru pembimbing diplot).`,
    });

    return NextResponse.json({ dudi: created }, { status: 201 });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Nama DUDI yang sama sudah terdaftar di Database DUDI Master." },
        { status: 409 }
      );
    }
    console.error("[POST /api/admin/database/dudi]", err);
    return NextResponse.json(
      { error: "Gagal menambahkan data DUDI ke Database Master." },
      { status: 500 }
    );
  }
}
