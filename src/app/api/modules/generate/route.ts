import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import {
  matchTeacherObjectivesForDudi,
  resolveDudiDisplayConcentration,
} from "@/lib/dudi-matching";
import { findProgramByConcentration } from "@/lib/concentrations";
import { formatDateShortId } from "@/lib/format";
import { moduleGenerateRequestSchema } from "@/lib/module-types";
import {
  buildTemplateTeachingModule,
  generateTeachingModuleWithGemini,
} from "@/lib/module-generator";
import { checkRateLimit, recordFailure } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = moduleGenerateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Permintaan tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const isAdmin = teacher.role === "ADMIN";

    // Rate-limit ringan untuk mode AI Gemini agar kuota API sekolah tidak habis oleh klik beruntun
    if (d.mode === "AI_GEMINI") {
      const rlKey = `ai-gen:${teacher.id}`;
      const gate = checkRateLimit(rlKey);
      if (!gate.allowed) {
        return NextResponse.json(
          {
            error: `Batas sementara panggilan AI tercapai. Tunggu ${gate.retryAfterSeconds} detik atau gunakan mode Template Lokal.`,
          },
          { status: 429 }
        );
      }
      recordFailure(rlKey, 15, 10 * 60_000, 2 * 60_000);
    }

    const dudi = await prisma.dudiPartner.findFirst({
      where: isAdmin ? { id: d.dudiId } : { id: d.dudiId, teacherId: teacher.id },
      include: {
        teacher: {
          include: { assessmentConfig: true },
        },
        learningObjectives: {
          where: { assessorRole: "INSTRUCTOR" },
          orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
          include: {
            indicators: { orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }] },
          },
        },
        placements: {
          include: {
            student: {
              select: {
                concentration: true,
                programKeahlian: true,
                className: true,
              },
            },
          },
        },
      },
    });

    if (!dudi) {
      return NextResponse.json(
        { error: "Mitra DUDI tidak ditemukan." },
        { status: 404 }
      );
    }

    const placedStudentConcs = dudi.placements.map(
      (pl) => pl.student.concentration
    );

    let matchedTeacherObjectives: typeof dudi.learningObjectives = [];
    if (d.includeTeacherTps) {
      const rawT = await prisma.learningObjective.findMany({
        where: {
          teacherId: dudi.teacherId,
          assessorRole: "TEACHER",
          OR: [{ dudiId: dudi.id }, { dudiId: null }],
        },
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: {
          indicators: { orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }] },
        },
      });
      matchedTeacherObjectives = matchTeacherObjectivesForDudi(
        dudi,
        dudi.learningObjectives,
        placedStudentConcs,
        rawT
      );
    }

    const allEligible = [...dudi.learningObjectives, ...matchedTeacherObjectives];
    if (
      allEligible.length > 0 &&
      Array.isArray(d.objectiveIds) &&
      d.objectiveIds.length === 0
    ) {
      return NextResponse.json(
        {
          error:
            "Pilih minimal 1 Tujuan Pembelajaran (TP) yang akan dimasukkan ke modul ajar.",
        },
        { status: 400 }
      );
    }
    const selectedObjectives =
      d.objectiveIds && d.objectiveIds.length > 0
        ? allEligible.filter((o) => d.objectiveIds!.includes(o.id))
        : allEligible;

    if (
      allEligible.length > 0 &&
      d.objectiveIds &&
      d.objectiveIds.length > 0 &&
      selectedObjectives.length === 0
    ) {
      return NextResponse.json(
        {
          error:
            "TP yang dipilih tidak ditemukan pada DUDI ini. Muat ulang halaman lalu pilih kembali.",
        },
        { status: 400 }
      );
    }

    const displayConc = resolveDudiDisplayConcentration(
      dudi,
      dudi.learningObjectives,
      placedStudentConcs
    );
    const concentration =
      displayConc.concentration ||
      selectedObjectives[0]?.concentration?.trim() ||
      "Konsentrasi Keahlian SMK";
    const programKeahlian =
      dudi.placements[0]?.student.programKeahlian ||
      findProgramByConcentration(concentration) ||
      concentration;

    const jobTitles = Array.from(
      new Set(
        dudi.placements
          .map((p) => p.jobTitle.trim())
          .filter((jt) => jt && !/^rotasi\s+\d+\s*[—–-]\s*$/i.test(jt))
      )
    );

    let duration = d.duration?.trim() || "";
    if (!duration) {
      if (dudi.placements.length > 0) {
        const starts = dudi.placements.map((p) => p.startDate.getTime());
        const ends = dudi.placements.map((p) => p.endDate.getTime());
        const minStart = new Date(Math.min(...starts));
        const maxEnd = new Date(Math.max(...ends));
        duration = `6 Bulan (${formatDateShortId(minStart)} – ${formatDateShortId(maxEnd)} · Orientasi 8 JP + Praktik Kerja DUDI)`;
      } else {
        duration = "6 Bulan (24 Minggu · Orientasi 8 JP + Praktik Kerja DUDI)";
      }
    }

    const kkm = Math.round(dudi.teacher.assessmentConfig?.minPassingScore ?? 70);
    const academicYear =
      dudi.teacher.assessmentConfig?.academicYear ?? "2025/2026";

    const ctx = {
      schoolName: dudi.teacher.schoolName,
      teacherName: dudi.teacher.name,
      teacherNip: dudi.teacher.nip,
      dudiName: dudi.name,
      dudiAddress: dudi.address,
      instructorName: dudi.instructorName,
      programKeahlian,
      concentration,
      jobTitles,
      classSemester: d.classSemester || "XII / 1–2",
      duration,
      academicYear,
      kkm,
      customTitle: d.customTitle,
      focusTopic: d.focusTopic,
      objectives: selectedObjectives.map((o) => ({
        id: o.id,
        title: o.title,
        description: o.description,
        assessorRole: (o.assessorRole === "TEACHER"
          ? "TEACHER"
          : "INSTRUCTOR") as "INSTRUCTOR" | "TEACHER",
        weight: o.weight,
        defaultFollowUp: o.defaultFollowUp,
        concentration: o.concentration,
        indicators: o.indicators.map((ind) => ({
          category: ind.category,
          description: ind.description,
        })),
      })),
    };

    let title: string;
    let content;
    let actualSourceMode: "TEMPLATE" | "AI_GEMINI" = "TEMPLATE";
    let aiModelUsed: string | null = null;
    let warning: string | null = null;

    if (d.mode === "AI_GEMINI") {
      const aiRes = await generateTeachingModuleWithGemini(ctx);
      title = aiRes.title;
      content = aiRes.content;
      if (aiRes.ok) {
        actualSourceMode = "AI_GEMINI";
        aiModelUsed = aiRes.modelUsed;
      } else {
        actualSourceMode = "TEMPLATE";
        aiModelUsed = null;
        warning = aiRes.warning ?? "AI tidak tersedia; menggunakan draf lokal.";
      }
    } else {
      const tpl = buildTemplateTeachingModule(ctx);
      title = tpl.title;
      content = tpl.content;
    }

    const draft = {
      dudiId: dudi.id,
      title,
      programKeahlian,
      concentration,
      phase: "F",
      classSemester: ctx.classSemester,
      duration,
      sourceMode: actualSourceMode,
      aiModelUsed,
      objectiveIds: selectedObjectives.map((o) => o.id),
      content,
    };

    let savedId: string | null = null;
    if (d.saveImmediately) {
      const created = await prisma.teachingModule.create({
        data: {
          teacherId: dudi.teacherId,
          dudiId: dudi.id,
          title: draft.title,
          programKeahlian: draft.programKeahlian,
          concentration: draft.concentration,
          phase: draft.phase,
          classSemester: draft.classSemester,
          duration: draft.duration,
          sourceMode: draft.sourceMode,
          aiModelUsed: draft.aiModelUsed,
          objectiveIdsJson: JSON.stringify(draft.objectiveIds),
          contentJson: JSON.stringify(draft.content),
        },
        select: { id: true },
      });
      savedId = created.id;
    }

    return NextResponse.json(
      {
        draft,
        savedId,
        warning,
        zeroObjectivesNotice:
          selectedObjectives.length === 0
            ? "DUDI ini belum memiliki TP di database; modul dibuat berdasarkan profil jurusan. Sebaiknya muat template TP dulu di Rubric Builder agar Lampiran Ceklis 0/1 terisi."
            : null,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("POST /api/modules/generate error:", err);
    return NextResponse.json(
      { error: "Gagal men-generate modul ajar." },
      { status: 500 }
    );
  }
}
