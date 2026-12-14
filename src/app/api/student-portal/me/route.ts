import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStudentApi } from "@/lib/auth";
import { getStudentConsolidation } from "@/lib/consolidation";
import { getGlobalSystemSettings } from "@/lib/system-settings";
import { resolveTeacherBranding } from "@/lib/branding-server";
import { teachingModuleContentSchema } from "@/lib/module-types";
import {
  getDefaultReflectionQuestions,
  getDefaultSelfAssessmentItems,
  parseSubmissionPayload,
} from "@/lib/student-deliverables";

export async function GET() {
  const { student, errorResponse } = await requireStudentApi();
  if (errorResponse) return errorResponse;

  const [consolidation, sysSettings, logbooks, submissions, ownerCfg] =
    await Promise.all([
      getStudentConsolidation(student.id, student.teacherId),
      getGlobalSystemSettings(),
      prisma.studentLogbook.findMany({
        where: { studentId: student.id },
        orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
        take: 100,
      }),
      prisma.studentTaskSubmission.findMany({
        where: { studentId: student.id },
        orderBy: [{ workDate: "desc" }, { createdAt: "desc" }],
        take: 100,
        include: {
          learningObjective: {
            select: { id: true, title: true, assessorRole: true },
          },
        },
      }),
      prisma.assessmentConfig.findUnique({
        where: { teacherId: student.teacherId },
        select: { logoUrl: true, letterheadUrl: true },
      }),
    ]);

  if (!consolidation) {
    return NextResponse.json(
      { error: "Data murid tidak ditemukan." },
      { status: 404 }
    );
  }

  const branding = await resolveTeacherBranding(ownerCfg);
  const placementDudiIds = consolidation.placements.map((p) => p.dudiId);

  const rawModules =
    placementDudiIds.length > 0
      ? await prisma.teachingModule.findMany({
          where: {
            teacherId: student.teacherId,
            dudiId: { in: placementDudiIds },
          },
          orderBy: { updatedAt: "desc" },
          include: {
            dudi: { select: { name: true } },
          },
        })
      : [];

  // CRITICAL PRIVACY/SECURITY: Strip expectedAnswer (kunciJawaban B/S) from student module payload!
  const modules = rawModules.map((m) => {
    let safeSummary: {
      posisiKerja?: string;
      kesiapanMurid?: string;
      karakteristikMateri?: string;
      deskripsiPelaksanaan?: string;
      jobSheet?: {
        namaPekerjaan: string;
        estimasiDurasi: string;
        ketentuanK3lh: string[];
        langkahKerja: Array<{ title: string; instruction: string }>;
      };
      asesmenMandiri: Array<{
        category?: string;
        statement: string;
      }>;
      jurnalRefleksi: string[];
      rencanaEnamBulan?: Array<{
        bulanKe: string;
        fokusTahap: string;
        keterkaitanTp?: string;
        kegiatanUtama: string;
        targetBukti?: string;
      }>;
    } | null = null;
    try {
      const parsed = teachingModuleContentSchema.parse(JSON.parse(m.contentJson));
      safeSummary = {
        posisiKerja: parsed.posisiKerja,
        kesiapanMurid: parsed.kesiapanMurid,
        karakteristikMateri: parsed.karakteristikMateri,
        deskripsiPelaksanaan: parsed.deskripsiPelaksanaan,
        jobSheet: parsed.jobSheet,
        asesmenMandiri: parsed.asesmenMandiri.map((item) => ({
          category: item.category,
          statement: item.statement,
        })),
        jurnalRefleksi: parsed.jurnalRefleksi,
        rencanaEnamBulan: parsed.rencanaEnamBulan,
      };
    } catch {
      safeSummary = null;
    }
    return {
      id: m.id,
      title: m.title,
      dudiName: m.dudi.name,
      concentration: m.concentration,
      duration: m.duration,
      updatedAt: m.updatedAt.toISOString(),
      content: safeSummary,
    };
  });

  const canShowScores =
    consolidation.isFinalized || sysSettings.studentPortalShowInterimScore;

  const maskedRows = consolidation.allRows.map((r) => ({
    rowKey: r.rowKey,
    learningObjectiveId: r.learningObjectiveId,
    title: r.title,
    assessorRole: r.assessorRole,
    dudiName: r.dudiName,
    rotationOrder: r.rotationOrder,
    indicatorCount: r.indicatorCount,
    tasksCount: r.tasks.length,
    averageScore: canShowScores ? r.averageScore : null,
    predicate: canShowScores ? r.evaluation?.predicate ?? null : null,
    finalDescription: canShowScores ? r.finalDescription : "",
  }));

  return NextResponse.json(
    {
      school: {
        name: consolidation.teacher.schoolName,
        address: consolidation.teacher.schoolAddress,
        logoUrl: branding.logoUrl,
        academicYear: consolidation.config.academicYear,
        cityName: consolidation.config.cityName,
      },
      student: {
        ...consolidation.student,
        phone: student.phone,
        email: student.email,
        avatarUrl: student.avatarUrl ?? "",
        signatureUrl: student.signatureUrl ?? "",
      },
      teacher: {
        name: consolidation.teacher.name,
        nip: consolidation.teacher.nip,
      },
      kkm: consolidation.config.minPassingScore,
      roundingMode: consolidation.config.roundingMode,
      isFinalized: consolidation.isFinalized,
      canShowScores,
      finalScore: canShowScores ? consolidation.finalScore : null,
      finalPredicate: canShowScores
        ? consolidation.finalEvaluation?.predicate ?? null
        : null,
      progress: consolidation.progress,
      placements: consolidation.placements.map((p) => ({
        id: p.id,
        dudiId: p.dudiId,
        dudiName: p.dudiName,
        dudiAddress: p.dudiAddress,
        instructorName: p.instructorName,
        jobTitle: p.jobTitle,
        startDate: p.startDate,
        endDate: p.endDate,
        rotationOrder: p.rotationOrder,
        status: p.status,
      })),
      rows: maskedRows,
      attendance: {
        sickDays: consolidation.attendance.sickDays,
        permitDays: consolidation.attendance.permitDays,
        absentDays: consolidation.attendance.absentDays,
        teacherFinalNote: canShowScores
          ? consolidation.attendance.teacherFinalNote
          : "",
        instructorFinalNote: canShowScores
          ? consolidation.attendance.instructorFinalNote
          : "",
      },
      modules,
      logbooks: logbooks.map((l) => ({
        id: l.id,
        activityDate: l.entryDate.toISOString(),
        title: l.activityTitle,
        description: l.activityDetail,
        reflection: l.reflection,
        createdAt: l.createdAt.toISOString(),
      })),
      submissions: submissions.map((s) => ({
        id: s.id,
        taskType: s.taskType,
        learningObjectiveId: s.learningObjectiveId,
        learningObjectiveTitle: s.learningObjective?.title ?? null,
        learningObjectiveRole: s.learningObjective?.assessorRole ?? null,
        taskNumber: s.taskNumber,
        title: s.title,
        workDate: s.workDate.toISOString(),
        payload: parseSubmissionPayload(s.payloadJson),
        evidenceUrl: s.evidenceUrl,
        hasAttachment: Boolean(s.attachmentData),
        attachmentName: s.attachmentName,
        attachmentMime: s.attachmentMime,
        attachmentPreviewData: s.attachmentMime.startsWith("image/")
          ? s.attachmentData
          : "",
        status: s.status,
        reviewerNote: s.reviewerNote,
        updatedAt: s.updatedAt.toISOString(),
      })),
      defaultSelfAssessment: getDefaultSelfAssessmentItems(
        consolidation.student.concentration
      ),
      defaultReflectionQuestions: getDefaultReflectionQuestions(
        consolidation.student.concentration
      ),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
