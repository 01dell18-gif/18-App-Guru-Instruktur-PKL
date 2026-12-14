import { notFound, redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveTeacherBranding } from "@/lib/branding-server";
import { getGlobalSystemSettings } from "@/lib/system-settings";
import { teachingModuleContentSchema } from "@/lib/module-types";
import { ModulePrintClient } from "@/components/ModulePrintClient";

export const dynamic = "force-dynamic";

export default async function ModuleReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    redirect("/login");
  }

  const { id } = await params;
  const mod = await prisma.teachingModule.findFirst({
    where:
      teacher.role === "ADMIN" ? { id } : { id, teacherId: teacher.id },
    include: {
      teacher: { include: { assessmentConfig: true } },
      dudi: true,
    },
  });

  if (!mod) {
    notFound();
  }

  let parsedContent;
  try {
    parsedContent = teachingModuleContentSchema.parse(
      JSON.parse(mod.contentJson)
    );
  } catch {
    notFound();
  }

  const cfg = mod.teacher.assessmentConfig;
  const [branding, sysSettings] = await Promise.all([
    resolveTeacherBranding(cfg),
    getGlobalSystemSettings(),
  ]);

  return (
    <ModulePrintClient
      data={{
        id: mod.id,
        title: mod.title,
        programKeahlian: mod.programKeahlian,
        concentration: mod.concentration,
        phase: mod.phase,
        classSemester: mod.classSemester,
        duration: mod.duration,
        sourceMode: mod.sourceMode === "AI_GEMINI" ? "AI_GEMINI" : "TEMPLATE",
        aiModelUsed: mod.aiModelUsed,
        updatedAtIso: mod.updatedAt.toISOString(),
        schoolName: sysSettings.schoolName || mod.teacher.schoolName,
        schoolAddress: sysSettings.schoolAddress || mod.teacher.schoolAddress,
        teacherName: mod.teacher.name,
        teacherNip: mod.teacher.nip,
        teacherSignatureUrl: mod.teacher.signatureUrl,
        dudiName: mod.dudi.name,
        dudiAddress: mod.dudi.address,
        instructorName: mod.dudi.instructorName,
        instructorSignatureUrl: mod.dudi.instructorSignatureUrl,
        headmasterName: sysSettings.headmasterName || parsedContent.headmasterName,
        headmasterNip: sysSettings.headmasterNip || parsedContent.headmasterNip,
        academicYear:
          sysSettings.academicYear || cfg?.academicYear || "2026/2027",
        cityName: sysSettings.cityName || cfg?.cityName || "Klungkung",
        kkm: Math.round(cfg?.minPassingScore ?? 70),
        letterheadUrl: branding.letterheadUrl,
        content: parsedContent,
      }}
    />
  );
}
