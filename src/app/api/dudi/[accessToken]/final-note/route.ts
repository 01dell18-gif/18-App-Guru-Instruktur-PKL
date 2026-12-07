import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDudiApi } from "@/lib/auth";
import { instructorFinalNoteSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";

interface RouteContext {
  params: Promise<{ accessToken: string }>;
}

export async function PUT(req: Request, context: RouteContext) {
  const { accessToken } = await context.params;
  const { dudi, errorResponse } = await requireDudiApi(accessToken);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = instructorFinalNoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Catatan tidak valid." },
        { status: 400 }
      );
    }

    const placement = await prisma.placement.findFirst({
      where: { id: parsed.data.placementId, dudiId: dudi.id },
      include: {
        student: {
          select: {
            id: true,
            attendanceAndFinalNote: { select: { finalizedAt: true } },
          },
        },
      },
    });
    if (!placement) {
      return NextResponse.json(
        { error: "Murid tidak terdaftar di DUDI ini." },
        { status: 403 }
      );
    }

    if (placement.student.attendanceAndFinalNote?.finalizedAt) {
      return NextResponse.json(
        {
          error:
            "Rapor murid sudah difinalisasi dan dikunci oleh Guru Pembimbing.",
        },
        { status: 423 }
      );
    }

    // Write ONLY to this DUDI's own Placement record (prevents TRS cross-DUDI overwrite/leak!)
    const updated = await prisma.placement.update({
      where: { id: placement.id },
      data: {
        instructorNote: parsed.data.instructorFinalNote.trim() || null,
      },
    });

    await recordAuditLog({
      teacherId: dudi.teacherId,
      studentId: placement.studentId,
      actorRole: "INSTRUCTOR",
      actorLabel: `${dudi.instructorName} (${dudi.name})`,
      action: "UPDATE_INSTRUCTOR_NOTE",
      entityType: "Placement",
      entityId: placement.id,
      summary: `Catatan akhir Instruktur pada ${dudi.name} (Rotasi ${placement.rotationOrder}) diperbarui.`,
    });

    return NextResponse.json({
      instructorFinalNote: updated.instructorNote ?? "",
    });
  } catch (err) {
    console.error("PUT /api/dudi/[accessToken]/final-note error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan catatan akhir instruktur." },
      { status: 500 }
    );
  }
}
