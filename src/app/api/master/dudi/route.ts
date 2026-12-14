import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { normalizeDudiNameKey } from "@/lib/master-database";

export async function GET(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const isAdmin = teacher.role === "ADMIN";
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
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

  const [masters, targetLiveDudis] = await Promise.all([
    prisma.masterDudi.findMany({
      where: isAdmin
        ? undefined
        : {
            OR: [
              { assignments: { some: { teacherId: teacher.id } } },
              { assignments: { none: {} } },
            ],
          },
      orderBy: { name: "asc" },
      include: {
        assignments: {
          include: { teacher: { select: { id: true, name: true } } },
        },
      },
    }),
    targetTeacherId
      ? prisma.dudiPartner.findMany({
          where: { teacherId: targetTeacherId },
          select: { name: true },
        })
      : Promise.resolve([]),
  ]);

  const existingKeys = new Set(
    targetLiveDudis.map((d) => normalizeDudiNameKey(d.name))
  );

  const enriched = masters.map((m) => ({
    id: m.id,
    name: m.name,
    address: m.address,
    instructorName: m.instructorName,
    instructorContact: m.instructorContact,
    concentration: m.concentration,
    assignedTeacherNames: m.assignments.map((a) => a.teacher.name),
    isAssignedToTarget: m.assignments.some((a) => a.teacherId === targetTeacherId),
    isOpenToAll: m.assignments.length === 0,
    alreadyInList: existingKeys.has(m.nameKey),
  }));

  const filtered = enriched.filter((d) => {
    if (onlyAssigned && !d.isAssignedToTarget) return false;
    if (concentration && d.concentration !== concentration) return false;
    if (q) {
      const hay = [
        d.name,
        d.address,
        d.instructorName,
        d.concentration,
        d.assignedTeacherNames.join(" "),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const concentrations = Array.from(
    new Set(enriched.map((d) => d.concentration).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, "id"));

  return NextResponse.json({
    dudis: filtered,
    targetTeacherId,
    isAdminScope: isAdmin,
    teacherOptions,
    filterOptions: { concentrations },
  });
}
