import { NextResponse } from "next/server";
import { requireTeacherApi } from "@/lib/auth";
import { getStudentPortfolioBundle } from "@/lib/student-deliverables";
import { resolveRequestOriginFromHeaders } from "@/lib/portal-url";
import { buildStudentPortfolioWordHtml } from "@/lib/word-export";

export async function GET(
  req: Request,
  context: { params: Promise<{ studentId: string }> }
) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { studentId } = await context.params;
  const scopeTeacherId = teacher.role === "ADMIN" ? undefined : teacher.id;
  const bundle = await getStudentPortfolioBundle(studentId, scopeTeacherId);
  if (!bundle) {
    return NextResponse.json(
      { error: "Data murid tidak ditemukan atau bukan bimbingan Anda." },
      { status: 404 }
    );
  }

  const originBase = resolveRequestOriginFromHeaders(req.headers, req.url);
  const html = buildStudentPortfolioWordHtml(bundle, "TEACHER", originBase);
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
