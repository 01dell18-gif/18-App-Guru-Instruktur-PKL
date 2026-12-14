import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";

export async function GET(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const isAdmin = teacher.role === "ADMIN";
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const className = (url.searchParams.get("className") ?? "").trim();
  const concentration = (url.searchParams.get("concentration") ?? "").trim();
  const onlyAssigned = url.searchParams.get("onlyAssigned") === "1";
  const requestedTargetTeacherId = (url.searchParams.get("teacherId") ?? "").trim();

  const teacherOptions = isAdmin
    ? await prisma.teacher.findMany({
        where: { role: "TEACHER", isActive: true },
        orderBy: [{ name: "asc" }],
        select: { id: true, name: true, role: true },
      })
    : [];

  const targetTeacherId = isAdmin
    ? requestedTargetTeacherId || teacherOptions[0]?.id || ""
    : teacher.id;

  const [masters, targetLiveStudents] = await Promise.all([
    prisma.masterStudent.findMany({
      where: isAdmin
        ? undefined
        : {
            OR: [{ assignedTeacherId: teacher.id }, { assignedTeacherId: null }],
          },
      orderBy: [{ className: "asc" }, { name: "asc" }],
      include: {
        assignedTeacher: { select: { id: true, name: true } },
      },
    }),
    targetTeacherId
      ? prisma.student.findMany({
          where: { teacherId: targetTeacherId },
          select: { nis: true },
        })
      : Promise.resolve([]),
  ]);

  const existingNisSet = new Set(
    targetLiveStudents.map((s) => s.nis.trim().toLowerCase())
  );

  const enriched = masters.map((m) => ({
    id: m.id,
    nis: m.nis,
    name: m.name,
    className: m.className,
    programKeahlian: m.programKeahlian,
    concentration: m.concentration,
    phone: m.phone,
    email: m.email,
    assignedTeacherId: m.assignedTeacherId,
    assignedTeacherName: m.assignedTeacher?.name ?? null,
    isAssignedToTarget: m.assignedTeacherId === targetTeacherId,
    alreadyInList: existingNisSet.has(m.nis.trim().toLowerCase()),
  }));

  const filtered = enriched.filter((m) => {
    if (onlyAssigned && !m.isAssignedToTarget) return false;
    if (className && m.className !== className) return false;
    if (concentration && m.concentration !== concentration) return false;
    if (q) {
      const hay = [m.nis, m.name, m.className, m.concentration, m.assignedTeacherName ?? ""]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const classes = Array.from(new Set(enriched.map((m) => m.className))).sort((a, b) =>
    a.localeCompare(b, "id")
  );
  const concentrations = Array.from(
    new Set(enriched.map((m) => m.concentration))
  ).sort((a, b) => a.localeCompare(b, "id"));

  return NextResponse.json({
    students: filtered,
    targetTeacherId,
    isAdminScope: isAdmin,
    teacherOptions,
    filterOptions: { classes, concentrations },
  });
}
