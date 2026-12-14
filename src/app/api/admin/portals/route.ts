import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getAdminPortalDirectory } from "@/lib/admin-portals";

export async function GET(req: Request) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const url = new URL(req.url);
  const data = await getAdminPortalDirectory({
    teacherId: url.searchParams.get("teacherId") ?? "",
    className: url.searchParams.get("className") ?? "",
    concentration: url.searchParams.get("concentration") ?? "",
    dudiId: url.searchParams.get("dudiId") ?? "",
    status: url.searchParams.get("status") ?? "ALL",
    q: url.searchParams.get("q") ?? "",
  });

  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}
