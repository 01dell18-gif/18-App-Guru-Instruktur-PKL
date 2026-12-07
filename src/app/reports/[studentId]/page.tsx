import { notFound, redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth";
import { getStudentConsolidation } from "@/lib/consolidation";
import { prisma } from "@/lib/prisma";
import { resolveTeacherBranding } from "@/lib/branding-server";
import { ReportPrintClient } from "@/components/ReportPrintClient";

export default async function StudentReportPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    redirect("/login");
  }

  const { studentId } = await params;
  const consolidation = await getStudentConsolidation(
    studentId,
    teacher.role === "ADMIN" ? null : teacher.id
  );
  if (!consolidation) {
    notFound();
  }

  const ownerCfg = await prisma.assessmentConfig.findUnique({
    where: { teacherId: consolidation.teacher.id },
    select: { logoUrl: true, letterheadUrl: true },
  });
  const branding = await resolveTeacherBranding(ownerCfg);

  return (
    <ReportPrintClient
      data={consolidation}
      letterheadUrl={branding.letterheadUrl}
      printedDateIso={
        consolidation.attendance.finalizedAt ?? new Date().toISOString()
      }
    />
  );
}
