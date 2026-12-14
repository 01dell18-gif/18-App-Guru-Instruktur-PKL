import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { getStudentConsolidation } from "@/lib/consolidation";
import { resolveTeacherBranding } from "@/lib/branding-server";
import { buildStudentReportWordHtml } from "@/lib/word-export";

export async function GET(
  _req: Request,
  context: { params: Promise<{ studentId: string }> }
) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { studentId } = await context.params;
  const consolidation = await getStudentConsolidation(
    studentId,
    teacher.role === "ADMIN" ? null : teacher.id
  );
  if (!consolidation) {
    return NextResponse.json(
      { error: "Data murid tidak ditemukan." },
      { status: 404 }
    );
  }

  const ownerCfg = await prisma.assessmentConfig.findUnique({
    where: { teacherId: consolidation.teacher.id },
    select: { logoUrl: true, letterheadUrl: true },
  });
  const branding = await resolveTeacherBranding(ownerCfg);
  const html = buildStudentReportWordHtml(consolidation, branding.letterheadUrl);

  const safeName =
    consolidation.student.name
      .replace(/[^A-Za-z0-9\-_ ]+/g, "")
      .trim()
      .replace(/\s+/g, "_")
      .slice(0, 48) || "Murid_PKL";

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "application/msword; charset=utf-8",
      "Content-Disposition": `attachment; filename="Daftar_Nilai_PKL_${safeName}.doc"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
