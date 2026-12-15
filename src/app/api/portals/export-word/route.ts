import { NextResponse } from "next/server";
import { requireTeacherApi } from "@/lib/auth";
import { getAdminPortalDirectory } from "@/lib/admin-portals";
import { resolveRequestOriginFromHeaders } from "@/lib/portal-url";
import { buildAdminPortalsWordHtml } from "@/lib/word-export";

export async function GET(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const url = new URL(req.url);
  const rawScope = (url.searchParams.get("scope") ?? "ALL").toUpperCase();
  const scope: "ALL" | "STUDENTS" | "DUDIS" =
    rawScope === "STUDENTS" || rawScope === "DUDIS" ? rawScope : "ALL";

  const scopeOwner = teacher.role === "ADMIN" ? null : teacher.id;
  const payload = await getAdminPortalDirectory(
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

  const explicitOrigin = url.searchParams.get("origin") ?? "";
  const requestOrigin =
    explicitOrigin.trim() ||
    resolveRequestOriginFromHeaders(req.headers, req.url);

  const mode =
    (url.searchParams.get("mode") ?? "table").toLowerCase() === "cards"
      ? "cards"
      : "table";
  const includeQr = url.searchParams.get("qr") !== "0";

  const html = await buildAdminPortalsWordHtml(payload, scope, requestOrigin, {
    mode,
    includeQr,
  });
  const prefix = mode === "cards" ? "Kartu_Akses" : "Daftar_Akun";
  const suffix =
    scope === "STUDENTS"
      ? "Portal_Murid"
      : scope === "DUDIS"
        ? "Portal_DUDI"
        : "Portal_Murid_dan_DUDI";

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "application/msword; charset=utf-8",
      "Content-Disposition": `attachment; filename="${prefix}_${suffix}.doc"`,
      "Cache-Control": "no-store",
    },
  });
}
