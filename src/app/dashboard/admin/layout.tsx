import { redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    redirect("/login");
  }
  if (teacher.role !== "ADMIN") {
    redirect("/dashboard");
  }

  return <>{children}</>;
}
