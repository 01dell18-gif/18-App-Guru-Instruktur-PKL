import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getTeacherSession } from "@/lib/auth";
import { getAdminPortalDirectory } from "@/lib/admin-portals";
import {
  resolveEffectiveOrigin,
  resolveRequestOriginFromHeaders,
} from "@/lib/portal-url";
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
  const runtimeOrigin = resolveRequestOriginFromHeaders(hdrs);
  const originBase = resolveEffectiveOrigin(
    payload.school.portalBaseUrl,
    runtimeOrigin
  );

  return (
    <AdminPortalsPrintClient
      payload={payload}
      initialMode={initialMode}
      initialScope={initialScope}
      originBase={originBase}
    />
  );
}
