import { redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveTeacherBranding } from "@/lib/branding-server";
import { TeacherShell } from "@/components/TeacherShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    redirect("/login");
  }

  const cfg = await prisma.assessmentConfig.findUnique({
    where: { teacherId: teacher.id },
    select: { logoUrl: true, letterheadUrl: true },
  });
  const branding = await resolveTeacherBranding(cfg);

  return (
    <TeacherShell teacher={teacher} logoUrl={branding.logoUrl}>
      {children}
    </TeacherShell>
  );
}
