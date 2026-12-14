import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  masterStudentCreateSchema,
  resolveProgramKeahlian,
  syncMasterStudentsToTeacher,
} from "@/lib/master-database";

export async function GET(req: Request) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const className = (url.searchParams.get("className") ?? "").trim();
  const concentration = (url.searchParams.get("concentration") ?? "").trim();
  const assignedTeacherId = (url.searchParams.get("assignedTeacherId") ?? "ALL").trim();
  const syncStatus = (url.searchParams.get("syncStatus") ?? "ALL").trim();

  const [allMasters, teachers, liveStudents] = await Promise.all([
    prisma.masterStudent.findMany({
      orderBy: [{ className: "asc" }, { name: "asc" }],
      include: {
        assignedTeacher: {
          select: { id: true, name: true, email: true, isActive: true },
        },
      },
    }),
    prisma.teacher.findMany({
      where: { role: "TEACHER" },
      orderBy: [{ name: "asc" }],
      select: { id: true, name: true, email: true, role: true, isActive: true },
    }),
    prisma.student.findMany({
      select: {
        id: true,
        nis: true,
        teacherId: true,
        teacher: { select: { id: true, name: true } },
      },
    }),
  ]);

  const liveByNis = new Map<string, Array<{ id: string; teacherId: string; teacherName: string }>>();
  for (const s of liveStudents) {
    const key = s.nis.trim().toLowerCase();
    const list = liveByNis.get(key) ?? [];
    list.push({ id: s.id, teacherId: s.teacherId, teacherName: s.teacher.name });
    liveByNis.set(key, list);
  }

  const enriched = allMasters.map((m) => {
    const activeLinks = liveByNis.get(m.nis.trim().toLowerCase()) ?? [];
    return {
      ...m,
      activeLinks,
      isSyncedToAssigned: m.assignedTeacherId
        ? activeLinks.some((l) => l.teacherId === m.assignedTeacherId)
        : activeLinks.length > 0,
    };
  });

  const filtered = enriched.filter((m) => {
    if (className && m.className !== className) return false;
    if (concentration && m.concentration !== concentration) return false;
    if (assignedTeacherId === "UNASSIGNED" && m.assignedTeacherId !== null) {
      return false;
    }
    if (
      assignedTeacherId !== "ALL" &&
      assignedTeacherId !== "UNASSIGNED" &&
      m.assignedTeacherId !== assignedTeacherId
    ) {
      return false;
    }
    if (syncStatus === "SYNCED" && m.activeLinks.length === 0) return false;
    if (syncStatus === "NOT_SYNCED" && m.activeLinks.length > 0) return false;
    if (q) {
      const hay = [
        m.nis,
        m.name,
        m.className,
        m.concentration,
        m.programKeahlian,
        m.phone,
        m.email,
        m.assignedTeacher?.name ?? "",
        m.notes,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const classes = Array.from(new Set(allMasters.map((m) => m.className))).sort((a, b) =>
    a.localeCompare(b, "id")
  );
  const concentrations = Array.from(new Set(allMasters.map((m) => m.concentration))).sort(
    (a, b) => a.localeCompare(b, "id")
  );

  return NextResponse.json({
    students: filtered,
    filterOptions: { classes, concentrations, teachers },
    stats: {
      total: allMasters.length,
      filtered: filtered.length,
      assigned: allMasters.filter((m) => Boolean(m.assignedTeacherId)).length,
      unassigned: allMasters.filter((m) => !m.assignedTeacherId).length,
      syncedActive: enriched.filter((m) => m.activeLinks.length > 0).length,
    },
  });
}

export async function POST(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = masterStudentCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data murid master tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.assignedTeacherId) {
      const teacherExists = await prisma.teacher.findUnique({
        where: { id: d.assignedTeacherId },
        select: { id: true, role: true },
      });
      if (!teacherExists) {
        return NextResponse.json(
          { error: "Guru pembimbing tujuan tidak ditemukan." },
          { status: 404 }
        );
      }
      if (teacherExists.role !== "TEACHER") {
        return NextResponse.json(
          {
            error:
              "Akun Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih akun Guru Pembimbing.",
          },
          { status: 400 }
        );
      }
    }

    const programKeahlian = resolveProgramKeahlian(d.programKeahlian, d.concentration);

    const created = await prisma.masterStudent.create({
      data: {
        nis: d.nis,
        name: d.name,
        className: d.className,
        programKeahlian,
        concentration: d.concentration,
        phone: d.phone ?? "",
        email: d.email ?? "",
        assignedTeacherId: d.assignedTeacherId ?? null,
        notes: d.notes ?? "",
      },
      include: {
        assignedTeacher: {
          select: { id: true, name: true, email: true, isActive: true },
        },
      },
    });

    if (d.syncToActive && created.assignedTeacherId) {
      await syncMasterStudentsToTeacher(
        [created.id],
        created.assignedTeacherId,
        { role: "ADMIN", label: admin.name },
        d.defaultPortalPin
      );
    }

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "CREATE_MASTER_STUDENT",
      entityType: "MasterStudent",
      entityId: created.id,
      summary: `Data Murid Master "${created.name}" (NIS ${created.nis}, ${created.className}) ditambahkan${
        created.assignedTeacher ? ` & diplot ke ${created.assignedTeacher.name}` : ""
      }.`,
    });

    return NextResponse.json({ student: created }, { status: 201 });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "NIS murid sudah terdaftar pada Database Murid Master." },
        { status: 409 }
      );
    }
    console.error("[POST /api/admin/database/students]", err);
    return NextResponse.json(
      { error: "Gagal menambahkan data murid ke Database Master." },
      { status: 500 }
    );
  }
}
