import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { getTeacherSession } from "@/lib/auth";
import { getStudentPortfolioBundle } from "@/lib/student-deliverables";
import { resolveRequestOriginFromHeaders } from "@/lib/portal-url";
import { StudentPortfolioPrintClient } from "@/components/StudentPortfolioPrintClient";

export default async function TeacherStudentPortfolioReportPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    redirect("/login");
  }

  const { studentId } = await params;
  const scopeTeacherId = teacher.role === "ADMIN" ? undefined : teacher.id;
  const bundle = await getStudentPortfolioBundle(studentId, scopeTeacherId);
  if (!bundle) {
    notFound();
  }

  const hdrs = await headers();
  const originBase = resolveRequestOriginFromHeaders(hdrs);

  return (
    <StudentPortfolioPrintClient
      bundle={bundle}
      viewerRole="TEACHER"
      originBase={originBase}
    />
  );
}
