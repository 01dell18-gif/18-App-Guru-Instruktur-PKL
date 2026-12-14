import { notFound, redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth";
import { getStudentPortfolioBundle } from "@/lib/student-deliverables";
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

  return <StudentPortfolioPrintClient bundle={bundle} viewerRole="TEACHER" />;
}
