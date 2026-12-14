import { redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth";
import { PortalDirectoryClient } from "@/components/PortalDirectoryClient";

export default async function TeacherPortalsPage() {
  const teacher = await getTeacherSession();
  if (!teacher) {
    redirect("/login");
  }
  if (teacher.role === "ADMIN") {
    redirect("/dashboard/admin/portals");
  }

  return (
    <PortalDirectoryClient
      isAdmin={false}
      apiBase="/api/portals"
      reportBase="/reports/portals"
      wordApiBase="/api/portals/export-word"
    />
  );
}
