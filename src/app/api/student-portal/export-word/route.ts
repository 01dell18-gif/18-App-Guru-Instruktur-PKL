import { NextResponse } from "next/server";
import { requireStudentApi } from "@/lib/auth";
import { getStudentPortfolioBundle } from "@/lib/student-deliverables";
import { resolveRequestOriginFromHeaders } from "@/lib/portal-url";
import { buildStudentPortfolioWordHtml } from "@/lib/word-export";

export async function GET(req: Request) {
  const { student, errorResponse } = await requireStudentApi();
  if (errorResponse) return errorResponse;

  const bundle = await getStudentPortfolioBundle(student.id, student.teacherId);
  if (!bundle) {
    return NextResponse.json(
      { error: "Data murid tidak ditemukan." },
      { status: 404 }
    );
  }

  const originBase = resolveRequestOriginFromHeaders(req.headers, req.url);
  const html = buildStudentPortfolioWordHtml(bundle, "STUDENT", originBase);
  const safeName = bundle.student.name
    .replace(/[^a-zA-Z0-9\s_-]/g, "")
    .trim()
    .replace(/\s+/g, "_");
  const filename = `Portofolio_Tugas_PKL_${safeName || bundle.student.nis}.doc`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "application/msword; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
