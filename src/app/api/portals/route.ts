import { NextResponse } from "next/server";
import { requireTeacherApi } from "@/lib/auth";
import { getAdminPortalDirectory } from "@/lib/admin-portals";

export async function GET(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const url = new URL(req.url);
  const scopeOwner = teacher.role === "ADMIN" ? null : teacher.id;

  const data = await getAdminPortalDirectory(
    {
      teacherId: scopeOwner ?? (url.searchParams.get("teacherId") ?? ""),
      className: url.searchParams.get("className") ?? "",
      concentration: url.searchParams.get("concentration") ?? "",
      dudiId: url.searchParams.get("dudiId") ?? "",
      status: url.searchParams.get("status") ?? "ALL",
      q: url.searchParams.get("q") ?? "",
    },
    scopeOwner
  );

  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}
