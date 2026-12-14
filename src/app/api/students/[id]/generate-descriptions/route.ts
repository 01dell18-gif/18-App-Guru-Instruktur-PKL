import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTeacherApi } from "@/lib/auth";
import { getStudentConsolidation } from "@/lib/consolidation";
import {
  buildLocalConsolidatedDescription,
  buildLocalTeacherFinalNote,
  generateDescriptionsWithGemini,
} from "@/lib/description-generator";
import { checkRateLimit, recordFailure } from "@/lib/rate-limit";

const requestSchema = z.object({
  mode: z.enum(["LOCAL", "AI"]),
  targetRowKey: z.string().trim().max(120).optional(),
  includeFinalNote: z.boolean().optional(),
  onlyFinalNote: z.boolean().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const consolidation = await getStudentConsolidation(
    id,
    isAdmin ? null : teacher.id
  );
  if (!consolidation) {
    return NextResponse.json(
      { error: "Data murid tidak ditemukan." },
      { status: 404 }
    );
  }
  if (consolidation.isFinalized) {
    return NextResponse.json(
      {
        error:
          "Rapor murid sudah difinalisasi dan terkunci. Buka kunci finalisasi sebelum men-generate ulang deskripsi.",
      },
      { status: 423 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Body JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Permintaan tidak valid." },
      { status: 400 }
    );
  }

  const { mode, targetRowKey, includeFinalNote, onlyFinalNote } = parsed.data;
  const targetRows = onlyFinalNote
    ? []
    : targetRowKey
      ? consolidation.allRows.filter((r) => r.rowKey === targetRowKey)
      : consolidation.allRows;

  if (targetRowKey && !onlyFinalNote && targetRows.length === 0) {
    return NextResponse.json(
      { error: "TP target tidak ditemukan pada konsolidasi murid ini." },
      { status: 404 }
    );
  }

  if (mode === "LOCAL") {
    const descriptions: Record<string, string> = {};
    for (const row of targetRows) {
      descriptions[row.rowKey] = buildLocalConsolidatedDescription(
        row,
        consolidation.student.name,
        consolidation.config
      );
    }
    const teacherFinalNote = includeFinalNote
      ? buildLocalTeacherFinalNote(consolidation)
      : undefined;

    return NextResponse.json({
      mode: "LOCAL",
      descriptions,
      teacherFinalNote,
    });
  }

  // AI Mode (rate-limited per teacher)
  const rateKey = `ai-desc:${teacher.id}`;
  const gate = checkRateLimit(rateKey);
  if (!gate.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu sering memanggil Generator AI. Tunggu ${gate.retryAfterSeconds} detik.`,
      },
      { status: 429 }
    );
  }
  recordFailure(rateKey, 20, 60_000, 60_000);

  const aiResult = await generateDescriptionsWithGemini({
    consolidation,
    targetRowKeys: targetRowKey ? [targetRowKey] : undefined,
    includeFinalNote,
  });

  if (!aiResult.ok) {
    return NextResponse.json(
      {
        error: aiResult.error ?? "Gagal menghasilkan deskripsi dengan AI.",
      },
      { status: 400 }
    );
  }

  return NextResponse.json({
    mode: "AI",
    modelUsed: aiResult.modelUsed,
    descriptions: aiResult.descriptions,
    teacherFinalNote: aiResult.teacherFinalNote,
  });
}
