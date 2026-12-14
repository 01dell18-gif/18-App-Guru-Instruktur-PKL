import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { loadPresetSchema } from "@/lib/validation";
import { RUBRIC_PRESETS } from "@/lib/presets";
import { normalizeConcentrationKey } from "@/lib/consolidation";

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = loadPresetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Permintaan tidak valid" },
        { status: 400 }
      );
    }

    const {
      presetId,
      dudiId,
      teacherId: requestedTeacherId,
      includeInstructorTps,
      includeTeacherTps,
      selectedCodes,
    } = parsed.data;
    const preset = RUBRIC_PRESETS[presetId];
    const isAdmin = teacher.role === "ADMIN";

    if (includeInstructorTps && !dudiId) {
      return NextResponse.json(
        { error: "Pilih DUDI mitra tujuan untuk memuat TP Instruktur DUDI." },
        { status: 400 }
      );
    }

    let ownerTeacherId = teacher.id;
    let targetDudiName = "";
    if (dudiId) {
      const dudi = await prisma.dudiPartner.findFirst({
        where: isAdmin ? { id: dudiId } : { id: dudiId, teacherId: teacher.id },
      });
      if (!dudi) {
        return NextResponse.json(
          { error: "DUDI mitra tidak ditemukan." },
          { status: 404 }
        );
      }
      // Always attach loaded TPs (both INSTRUCTOR and paired TEACHER TPs) to the DUDI's owning teacher
      ownerTeacherId = dudi.teacherId;
      targetDudiName = dudi.name;
    } else if (isAdmin) {
      if (!requestedTeacherId) {
        return NextResponse.json(
          {
            error:
              "Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih Guru Pembimbing pemilik TP terlebih dahulu.",
          },
          { status: 400 }
        );
      }
      const targetTeacher = await prisma.teacher.findUnique({
        where: { id: requestedTeacherId },
        select: { id: true, role: true },
      });
      if (!targetTeacher) {
        return NextResponse.json(
          { error: "Guru pembimbing tujuan tidak ditemukan." },
          { status: 404 }
        );
      }
      if (targetTeacher.role !== "TEACHER") {
        return NextResponse.json(
          {
            error:
              "Akun Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih akun Guru Pembimbing.",
          },
          { status: 400 }
        );
      }
      ownerTeacherId = targetTeacher.id;
    }

    const candidates = preset.objectives.filter((obj) => {
      if (obj.assessorRole === "INSTRUCTOR" && !includeInstructorTps) return false;
      if (obj.assessorRole === "TEACHER" && !includeTeacherTps) return false;
      if (selectedCodes && selectedCodes.length > 0) {
        return selectedCodes.includes(obj.code);
      }
      return true;
    });

    if (candidates.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada Tujuan Pembelajaran yang dipilih untuk dimuat." },
        { status: 400 }
      );
    }

    const existingObjectives = await prisma.learningObjective.findMany({
      where: { teacherId: ownerTeacherId },
      select: { title: true, assessorRole: true, dudiId: true, concentration: true },
    });

    let createdCount = 0;
    let skippedCount = 0;
    let skippedTeacherCount = 0;

    const presetConcentrationKey = normalizeConcentrationKey(preset.concentration);

    await prisma.$transaction(async (tx) => {
      let baseOrder = existingObjectives.length;
      for (const obj of candidates) {
        const targetDudiId = obj.assessorRole === "INSTRUCTOR" ? dudiId! : null;
        const alreadyExists = existingObjectives.some((ex) => {
          if (
            ex.title.trim().toLowerCase() !== obj.title.trim().toLowerCase() ||
            ex.assessorRole !== obj.assessorRole ||
            ex.dudiId !== targetDudiId
          ) {
            return false;
          }
          // CRITICAL: Untuk TP Guru (dudiId = null), bandingkan juga konsentrasi keahlian!
          // Beberapa jurusan (DKV, AK, BD, MP, TKJ) memakai judul verbatim GURU1 identik;
          // tanpa pengecekan konsentrasi, guru lintas jurusan akan kehilangan GURU1 jurusan kedua.
          if (targetDudiId === null) {
            return normalizeConcentrationKey(ex.concentration) === presetConcentrationKey;
          }
          return true;
        });
        if (alreadyExists) {
          skippedCount++;
          if (obj.assessorRole === "TEACHER") skippedTeacherCount++;
          continue;
        }

        baseOrder++;
        await tx.learningObjective.create({
          data: {
            teacherId: ownerTeacherId,
            dudiId: targetDudiId,
            templateGroup: preset.id,
            concentration: preset.concentration,
            title: obj.title,
            description: obj.description,
            assessorRole: obj.assessorRole,
            defaultFollowUp: obj.defaultFollowUp,
            weight: obj.weight,
            orderIndex: baseOrder,
            indicators: {
              create: obj.indicators.map((ind, idx) => ({
                category: ind.category ?? null,
                description: ind.description,
                orderIndex: idx + 1,
              })),
            },
          },
        });
        existingObjectives.push({
          title: obj.title,
          assessorRole: obj.assessorRole,
          dudiId: targetDudiId,
          concentration: preset.concentration,
        });
        createdCount++;
      }
    });

    return NextResponse.json({
      createdCount,
      skippedCount,
      message:
        createdCount > 0
          ? `Berhasil memuat ${createdCount} TP dari template ${preset.id}${
              targetDudiName ? ` untuk ${targetDudiName}` : ""
            }${
              skippedTeacherCount > 0 && skippedTeacherCount === skippedCount
                ? ` (${skippedTeacherCount} TP Guru Pembimbing ${preset.concentration} sudah ada & otomatis terhubung ke ${targetDudiName || "DUDI ini"})`
                : skippedCount > 0
                  ? ` (${skippedCount} TP sudah ada & dilewati)`
                  : ""
            }.`
          : `Semua TP terpilih (${skippedCount}) sudah ada dan terhubung sebelumnya.`,
    });
  } catch (err) {
    console.error("POST /api/rubrics/load-preset error:", err);
    return NextResponse.json(
      { error: "Gagal memuat template rubrik." },
      { status: 500 }
    );
  }
}
