import type { PrismaClient } from "@prisma/client";

export interface ResetDataPreview {
  deletable: {
    students: number;
    placements: number;
    dudiPartners: number;
    learningObjectives: number;
    indicators: number;
    assessments: number;
    teachingModules: number;
    logbooks: number;
    taskSubmissions: number;
    auditLogs: number;
    masterStudents: number;
    masterTeachers: number;
    masterDudis: number;
    nonAdminTeachers: number;
  };
  preserved: {
    adminAccounts: number;
    adminNames: Array<{ name: string; email: string }>;
    systemSettingsCount: number;
    adminConfigsCount: number;
  };
}

export interface ResetSchoolDataOptions {
  includeMasterDatabase: boolean;
  includeNonAdminTeachers: boolean;
}

export interface ResetSchoolDataResult {
  assessments: number;
  assessmentDetails: number;
  taskSubmissions: number;
  logbooks: number;
  attendanceNotes: number;
  placements: number;
  indicators: number;
  learningObjectives: number;
  teachingModules: number;
  students: number;
  dudiPartners: number;
  auditLogs: number;
  masterDudiAssignments: number;
  masterDudis: number;
  masterStudents: number;
  masterTeachers: number;
  nonAdminTeachers: number;
}

export async function getSchoolDataResetPreview(
  db: PrismaClient
): Promise<ResetDataPreview> {
  const [
    students,
    placements,
    dudiPartners,
    learningObjectives,
    indicators,
    assessments,
    teachingModules,
    logbooks,
    taskSubmissions,
    auditLogs,
    masterStudents,
    masterTeachers,
    masterDudis,
    nonAdminTeachers,
    adminUsers,
    systemSettingsCount,
    adminConfigsCount,
  ] = await Promise.all([
    db.student.count(),
    db.placement.count(),
    db.dudiPartner.count(),
    db.learningObjective.count(),
    db.indicator.count(),
    db.assessment.count(),
    db.teachingModule.count(),
    db.studentLogbook.count(),
    db.studentTaskSubmission.count(),
    db.auditLog.count(),
    db.masterStudent.count(),
    db.masterTeacher.count(),
    db.masterDudi.count(),
    db.teacher.count({ where: { role: { not: "ADMIN" } } }),
    db.teacher.findMany({
      where: { role: "ADMIN" },
      orderBy: { name: "asc" },
      select: { name: true, email: true },
    }),
    db.systemSetting.count(),
    db.assessmentConfig.count({ where: { teacher: { role: "ADMIN" } } }),
  ]);

  return {
    deletable: {
      students,
      placements,
      dudiPartners,
      learningObjectives,
      indicators,
      assessments,
      teachingModules,
      logbooks,
      taskSubmissions,
      auditLogs,
      masterStudents,
      masterTeachers,
      masterDudis,
      nonAdminTeachers,
    },
    preserved: {
      adminAccounts: adminUsers.length,
      adminNames: adminUsers,
      systemSettingsCount,
      adminConfigsCount,
    },
  };
}

/**
 * Menghapus data operasional PKL (dan opsional Database Master / akun Guru non-Admin)
 * di dalam 1 transaksi atomik. Selalu mempertahankan:
 * - Seluruh akun role ADMIN beserta AssessmentConfig miliknya
 * - Seluruh konfigurasi default sistem (SystemSetting: identitas sekolah, logo, kop surat, KKM default, AI key, portal URL)
 */
export async function executeSchoolDataReset(
  db: PrismaClient,
  options: ResetSchoolDataOptions
): Promise<ResetSchoolDataResult> {
  return db.$transaction(async (tx) => {
    const assessmentDetails = (await tx.assessmentDetail.deleteMany({})).count;
    const assessments = (await tx.assessment.deleteMany({})).count;
    const taskSubmissions = (await tx.studentTaskSubmission.deleteMany({})).count;
    const logbooks = (await tx.studentLogbook.deleteMany({})).count;
    const attendanceNotes = (await tx.attendanceAndFinalNote.deleteMany({})).count;
    const placements = (await tx.placement.deleteMany({})).count;
    const indicators = (await tx.indicator.deleteMany({})).count;
    const learningObjectives = (await tx.learningObjective.deleteMany({})).count;
    const teachingModules = (await tx.teachingModule.deleteMany({})).count;
    const students = (await tx.student.deleteMany({})).count;
    const dudiPartners = (await tx.dudiPartner.deleteMany({})).count;
    const auditLogs = (await tx.auditLog.deleteMany({})).count;

    let masterDudiAssignments = 0;
    let masterDudis = 0;
    let masterStudents = 0;
    let masterTeachers = 0;

    if (options.includeMasterDatabase) {
      masterDudiAssignments = (await tx.masterDudiAssignment.deleteMany({})).count;
      masterDudis = (await tx.masterDudi.deleteMany({})).count;
      masterStudents = (await tx.masterStudent.deleteMany({})).count;
      masterTeachers = (await tx.masterTeacher.deleteMany({})).count;
    }

    let nonAdminTeachers = 0;
    if (options.includeNonAdminTeachers) {
      await tx.assessmentConfig.deleteMany({
        where: { teacher: { role: { not: "ADMIN" } } },
      });
      nonAdminTeachers = (
        await tx.teacher.deleteMany({
          where: { role: { not: "ADMIN" } },
        })
      ).count;
    }

    return {
      assessments,
      assessmentDetails,
      taskSubmissions,
      logbooks,
      attendanceNotes,
      placements,
      indicators,
      learningObjectives,
      teachingModules,
      students,
      dudiPartners,
      auditLogs,
      masterDudiAssignments,
      masterDudis,
      masterStudents,
      masterTeachers,
      nonAdminTeachers,
    };
  });
}
