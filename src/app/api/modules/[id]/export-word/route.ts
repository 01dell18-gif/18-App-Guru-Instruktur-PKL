import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { formatDateId } from "@/lib/format";
import { teachingModuleContentSchema } from "@/lib/module-types";
import { buildModuleWordHtml } from "@/lib/module-generator";
import { resolveTeacherBranding } from "@/lib/branding-server";
import { getGlobalSystemSettings } from "@/lib/system-settings";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const mod = await prisma.teachingModule.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
    include: {
      teacher: { include: { assessmentConfig: true } },
      dudi: true,
    },
  });
  if (!mod) {
    return NextResponse.json(
      { error: "Modul ajar tidak ditemukan." },
      { status: 404 }
    );
  }

  let parsedContent;
  try {
    parsedContent = teachingModuleContentSchema.parse(
      JSON.parse(mod.contentJson)
    );
  } catch {
    return NextResponse.json(
      { error: "Isi modul ajar rusak dan tidak dapat diekspor." },
      { status: 500 }
    );
  }

  const cfg = mod.teacher.assessmentConfig;
  const [branding, sysSettings] = await Promise.all([
    resolveTeacherBranding(cfg),
    getGlobalSystemSettings(),
  ]);

  const html = buildModuleWordHtml({
    title: mod.title,
    schoolName: sysSettings.schoolName || mod.teacher.schoolName,
    schoolAddress: sysSettings.schoolAddress || mod.teacher.schoolAddress,
    teacherName: mod.teacher.name,
    teacherNip: mod.teacher.nip,
    teacherSignatureUrl: mod.teacher.signatureUrl,
    dudiName: mod.dudi.name,
    dudiAddress: mod.dudi.address,
    instructorName: mod.dudi.instructorName,
    instructorSignatureUrl: mod.dudi.instructorSignatureUrl,
    letterheadUrl: branding.letterheadUrl,
    headmasterName: sysSettings.headmasterName || parsedContent.headmasterName,
    headmasterNip: sysSettings.headmasterNip || parsedContent.headmasterNip,
    programKeahlian: mod.programKeahlian,
    concentration: mod.concentration,
    phase: mod.phase,
    classSemester: mod.classSemester,
    duration: mod.duration,
    academicYear: sysSettings.academicYear || cfg?.academicYear || "2026/2027",
    cityName: sysSettings.cityName || cfg?.cityName || "Klungkung",
    kkm: Math.round(cfg?.minPassingScore ?? 70),
    content: parsedContent,
    printedDateLabel: formatDateId(mod.updatedAt.toISOString()),
  });

  const safeFile =
    mod.title
      .replace(/[^A-Za-z0-9\-_ ]+/g, "")
      .trim()
      .replace(/\s+/g, "_")
      .slice(0, 64) || "Modul_PKL";

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "application/msword; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeFile}.doc"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
