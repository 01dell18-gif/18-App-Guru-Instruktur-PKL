import { prisma } from "./prisma";
import { decryptPin, encryptPin, generatePinCode } from "./auth";
import { getGlobalSystemSettings } from "./system-settings";

export interface AdminPortalFilterParams {
  teacherId?: string;
  className?: string;
  concentration?: string;
  dudiId?: string;
  status?: string; // "ALL" | "ACTIVE" | "BELUM_DITEMPATKAN" | "WITH_ACTIVITY"
  q?: string;
}

export interface AdminPortalStudentRow {
  id: string;
  nis: string;
  name: string;
  className: string;
  programKeahlian: string;
  concentration: string;
  portalPin: string;
  portalPath: string;
  teacherId: string;
  teacherName: string;
  teacherEmail: string;
  placementsCount: number;
  activeDudiId: string | null;
  activeDudiName: string | null;
  rotationSummary: string;
  logbookCount: number;
  submissionCount: number;
  submittedTaskCount: number;
  updatedAt: string;
}

export interface AdminPortalDudiRow {
  id: string;
  name: string;
  address: string;
  instructorName: string;
  instructorContact: string;
  concentration: string;
  accessSlug: string;
  portalPath: string;
  accessPin: string;
  hasSignature: boolean;
  teacherId: string;
  teacherName: string;
  teacherEmail: string;
  studentCount: number;
  studentNames: string[];
  objectiveCount: number;
  assessmentCount: number;
  pinAttempts: number;
  pinLockedUntil: string | null;
  updatedAt: string;
}

export interface AdminPortalDirectoryPayload {
  school: {
    name: string;
    address: string;
    cityName: string;
    academicYear: string;
    logoUrl: string;
    letterheadUrl: string;
    studentPortalEnabled: boolean;
    portalBaseUrl: string;
    headmasterName: string;
    headmasterNip: string;
  };
  filters: {
    teacherId: string;
    className: string;
    concentration: string;
    dudiId: string;
    status: string;
    q: string;
  };
  filterOptions: {
    teachers: Array<{ id: string; name: string; email: string }>;
    classes: string[];
    concentrations: string[];
    dudis: Array<{ id: string; name: string; teacherId: string }>;
  };
  stats: {
    totalStudents: number;
    filteredStudents: number;
    studentsWithPlacement: number;
    studentsWithDeliverables: number;
    totalDudis: number;
    filteredDudis: number;
    dudisWithStudents: number;
    dudisLocked: number;
  };
  students: AdminPortalStudentRow[];
  dudis: AdminPortalDudiRow[];
  generatedAt: string;
}

export async function getAdminPortalDirectory(
  rawFilters: AdminPortalFilterParams = {},
  ownerTeacherIdScope?: string | null
): Promise<AdminPortalDirectoryPayload> {
  const scopedOwner = ownerTeacherIdScope?.trim() || "";
  const filters = {
    teacherId: scopedOwner || (rawFilters.teacherId ?? "").trim(),
    className: (rawFilters.className ?? "").trim(),
    concentration: (rawFilters.concentration ?? "").trim(),
    dudiId: (rawFilters.dudiId ?? "").trim(),
    status: (rawFilters.status ?? "ALL").trim() || "ALL",
    q: (rawFilters.q ?? "").trim(),
  };

  const [sysSettings, teachers, allStudents, allDudis] = await Promise.all([
    getGlobalSystemSettings(),
    prisma.teacher.findMany({
      where: scopedOwner
        ? { id: scopedOwner, isActive: true }
        : { role: "TEACHER", isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, role: true },
    }),
    prisma.student.findMany({
      where: scopedOwner ? { teacherId: scopedOwner } : undefined,
      orderBy: [{ className: "asc" }, { name: "asc" }],
      include: {
        teacher: { select: { id: true, name: true, email: true } },
        placements: {
          orderBy: { rotationOrder: "asc" },
          include: { dudi: { select: { id: true, name: true } } },
        },
        _count: {
          select: {
            logbooks: true,
            taskSubmissions: true,
          },
        },
        taskSubmissions: {
          select: { status: true },
        },
      },
    }),
    prisma.dudiPartner.findMany({
      where: scopedOwner ? { teacherId: scopedOwner } : undefined,
      orderBy: { name: "asc" },
      include: {
        teacher: { select: { id: true, name: true, email: true } },
        placements: {
          orderBy: { rotationOrder: "asc" },
          include: { student: { select: { id: true, name: true, nis: true } } },
        },
        _count: {
          select: {
            learningObjectives: true,
          },
        },
      },
    }),
  ]);

  // Auto-generate missing student portal PINs safely
  const studentsNeedingPin = allStudents.filter(
    (s) => !s.portalPin || !decryptPin(s.portalPin)
  );
  const generatedPins = new Map<string, string>();
  if (studentsNeedingPin.length > 0) {
    await Promise.all(
      studentsNeedingPin.map(async (s) => {
        const plain = generatePinCode();
        generatedPins.set(s.id, plain);
        await prisma.student.update({
          where: { id: s.id },
          data: { portalPin: encryptPin(plain) },
        });
      })
    );
  }

  // Count assessments per DUDI via active placements or instructor objectives
  const dudiAssessmentCounts = await prisma.assessment.groupBy({
    by: ["learningObjectiveId"],
    _count: { _all: true },
  });
  const objectiveCountsById = new Map(
    dudiAssessmentCounts.map((r) => [r.learningObjectiveId, r._count._all])
  );
  const allInstructorObjs = await prisma.learningObjective.findMany({
    where: { assessorRole: "INSTRUCTOR", dudiId: { not: null } },
    select: { id: true, dudiId: true },
  });
  const assessCountByDudi = new Map<string, number>();
  for (const obj of allInstructorObjs) {
    if (!obj.dudiId) continue;
    assessCountByDudi.set(
      obj.dudiId,
      (assessCountByDudi.get(obj.dudiId) ?? 0) +
        (objectiveCountsById.get(obj.id) ?? 0)
    );
  }

  const mappedStudents: AdminPortalStudentRow[] = allStudents.map((s) => {
    const pin =
      generatedPins.get(s.id) || (s.portalPin ? decryptPin(s.portalPin) : "");
    const activePlacement =
      s.placements.find((p) => p.status === "ACTIVE") ?? s.placements[0] ?? null;
    const rotationSummary =
      s.placements.length === 0
        ? "Belum Ditempatkan"
        : s.placements
            .map((p) => `R${p.rotationOrder}: ${p.dudi.name}`)
            .join(" · ");
    const submittedTaskCount = s.taskSubmissions.filter(
      (sub) => sub.status !== "DRAFT"
    ).length;

    return {
      id: s.id,
      nis: s.nis,
      name: s.name,
      className: s.className,
      programKeahlian: s.programKeahlian,
      concentration: s.concentration,
      portalPin: pin,
      portalPath: `/murid?nis=${encodeURIComponent(s.nis)}`,
      teacherId: s.teacher.id,
      teacherName: s.teacher.name,
      teacherEmail: s.teacher.email,
      placementsCount: s.placements.length,
      activeDudiId: activePlacement?.dudiId ?? null,
      activeDudiName: activePlacement?.dudi.name ?? null,
      rotationSummary,
      logbookCount: s._count.logbooks,
      submissionCount: s._count.taskSubmissions,
      submittedTaskCount,
      updatedAt: s.updatedAt.toISOString(),
    };
  });

  const mappedDudis: AdminPortalDudiRow[] = allDudis.map((d) => {
    const plainPin = d.pinCode ? decryptPin(d.pinCode) : "";
    const uniqueStudentNames = Array.from(
      new Set(d.placements.map((p) => `${p.student.name} (${p.student.nis})`))
    );
    return {
      id: d.id,
      name: d.name,
      address: d.address,
      instructorName: d.instructorName,
      instructorContact: d.instructorContact,
      concentration: d.concentration,
      accessSlug: d.accessToken,
      portalPath: `/dudi/${d.accessToken}`,
      accessPin: plainPin,
      hasSignature: Boolean(d.instructorSignatureUrl?.trim()),
      teacherId: d.teacher.id,
      teacherName: d.teacher.name,
      teacherEmail: d.teacher.email,
      studentCount: uniqueStudentNames.length,
      studentNames: uniqueStudentNames,
      objectiveCount: d._count.learningObjectives,
      assessmentCount: assessCountByDudi.get(d.id) ?? 0,
      pinAttempts: d.failedPinAttempts,
      pinLockedUntil: d.pinLockedUntil ? d.pinLockedUntil.toISOString() : null,
      updatedAt: d.updatedAt.toISOString(),
    };
  });

  const qLower = filters.q.toLowerCase();

  const filteredStudents = mappedStudents.filter((s) => {
    if (filters.teacherId && s.teacherId !== filters.teacherId) return false;
    if (
      filters.className &&
      s.className.toLowerCase() !== filters.className.toLowerCase()
    ) {
      return false;
    }
    if (
      filters.concentration &&
      s.concentration.toLowerCase() !== filters.concentration.toLowerCase()
    ) {
      return false;
    }
    if (filters.dudiId) {
      const orig = allStudents.find((st) => st.id === s.id);
      const hasDudi = orig?.placements.some((p) => p.dudiId === filters.dudiId);
      if (!hasDudi) return false;
    }
    if (filters.status === "ACTIVE" && s.placementsCount === 0) return false;
    if (filters.status === "BELUM_DITEMPATKAN" && s.placementsCount > 0) {
      return false;
    }
    if (
      filters.status === "WITH_ACTIVITY" &&
      s.logbookCount === 0 &&
      s.submissionCount === 0
    ) {
      return false;
    }
    if (qLower) {
      const hay = [
        s.name,
        s.nis,
        s.className,
        s.concentration,
        s.portalPin,
        s.teacherName,
        s.rotationSummary,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });

  const filteredDudis = mappedDudis.filter((d) => {
    if (filters.teacherId && d.teacherId !== filters.teacherId) return false;
    if (
      filters.concentration &&
      d.concentration.toLowerCase() !== filters.concentration.toLowerCase()
    ) {
      return false;
    }
    if (filters.dudiId && d.id !== filters.dudiId) return false;
    if (filters.status === "ACTIVE" && d.studentCount === 0) return false;
    if (filters.status === "BELUM_DITEMPATKAN" && d.studentCount > 0) {
      return false;
    }
    if (filters.status === "WITH_ACTIVITY" && d.assessmentCount === 0) {
      return false;
    }
    if (qLower) {
      const hay = [
        d.name,
        d.instructorName,
        d.concentration,
        d.accessSlug,
        d.accessPin,
        d.teacherName,
        d.studentNames.join(" "),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });

  const classes = Array.from(
    new Set(mappedStudents.map((s) => s.className).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, "id"));

  const concentrations = Array.from(
    new Set([
      ...mappedStudents.map((s) => s.concentration).filter(Boolean),
      ...mappedDudis.map((d) => d.concentration).filter(Boolean),
    ])
  ).sort((a, b) => a.localeCompare(b, "id"));

  const nowMs = Date.now();

  return {
    school: {
      name: sysSettings.schoolName,
      address: sysSettings.schoolAddress,
      cityName: sysSettings.cityName,
      academicYear: sysSettings.academicYear,
      logoUrl: sysSettings.logoUrl,
      letterheadUrl: sysSettings.letterheadUrl,
      studentPortalEnabled: sysSettings.studentPortalEnabled,
      portalBaseUrl: sysSettings.portalBaseUrl,
      headmasterName: sysSettings.headmasterName,
      headmasterNip: sysSettings.headmasterNip,
    },
    filters,
    filterOptions: {
      teachers: teachers.map((t) => ({ id: t.id, name: t.name, email: t.email })),
      classes,
      concentrations,
      dudis: mappedDudis.map((d) => ({
        id: d.id,
        name: d.name,
        teacherId: d.teacherId,
      })),
    },
    stats: {
      totalStudents: mappedStudents.length,
      filteredStudents: filteredStudents.length,
      studentsWithPlacement: mappedStudents.filter((s) => s.placementsCount > 0)
        .length,
      studentsWithDeliverables: mappedStudents.filter(
        (s) => s.submissionCount > 0 || s.logbookCount > 0
      ).length,
      totalDudis: mappedDudis.length,
      filteredDudis: filteredDudis.length,
      dudisWithStudents: mappedDudis.filter((d) => d.studentCount > 0).length,
      dudisLocked: mappedDudis.filter(
        (d) => d.pinLockedUntil && new Date(d.pinLockedUntil).getTime() > nowMs
      ).length,
    },
    students: filteredStudents,
    dudis: filteredDudis,
    generatedAt: new Date().toISOString(),
  };
}
