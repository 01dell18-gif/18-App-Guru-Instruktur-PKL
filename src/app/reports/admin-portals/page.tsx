import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getTeacherSession } from "@/lib/auth";
import { getAdminPortalDirectory } from "@/lib/admin-portals";
import { AdminPortalsPrintClient } from "@/components/AdminPortalsPrintClient";

export default async function AdminPortalsPrintPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    redirect("/login");
  }
  if (teacher.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const sp = await searchParams;
  const pick = (k: string) => {
    const v = sp[k];
    return typeof v === "string" ? v : Array.isArray(v) ? v[0] ?? "" : "";
  };

  const payload = await getAdminPortalDirectory({
    teacherId: pick("teacherId"),
    className: pick("className"),
    concentration: pick("concentration"),
    dudiId: pick("dudiId"),
    status: pick("status") || "ALL",
    q: pick("q"),
  });

  const rawMode = pick("mode").toLowerCase();
  const initialMode = rawMode === "cards" ? "cards" : "table";

  const rawScope = pick("scope").toUpperCase();
  const initialScope =
    rawScope === "STUDENTS" || rawScope === "DUDIS" ? rawScope : "ALL";

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host") || "";
  const proto = hdrs.get("x-forwarded-proto") || "http";
  const originBase = host ? `${proto}://${host}` : "";

  return (
    <AdminPortalsPrintClient
      payload={payload}
      initialMode={initialMode}
      initialScope={initialScope}
      originBase={originBase}
    />
  );
}
