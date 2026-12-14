import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStudentApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const logbookSchema = z.object({
  activityDate: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Tanggal tidak valid."),
  title: z
    .string()
    .trim()
    .min(3, "Judul kegiatan minimal 3 karakter.")
    .max(160, "Judul kegiatan maksimal 160 karakter."),
  description: z
    .string()
    .trim()
    .min(10, "Uraian kegiatan minimal 10 karakter.")
    .max(2000, "Uraian kegiatan maksimal 2000 karakter."),
  reflection: z
    .string()
    .trim()
    .max(1000, "Refleksi maksimal 1000 karakter.")
    .optional()
    .nullable(),
});

export async function POST(req: Request) {
  const { student, errorResponse } = await requireStudentApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = logbookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Isian jurnal tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = await prisma.studentLogbook.create({
      data: {
        studentId: student.id,
        entryDate: new Date(d.activityDate),
        activityTitle: d.title,
        activityDetail: d.description,
        reflection: d.reflection?.trim() ?? "",
      },
    });

    await recordAuditLog({
      teacherId: student.teacherId,
      studentId: student.id,
      actorRole: "TEACHER",
      actorLabel: `Murid: ${student.name}`,
      action: "CREATE_STUDENT_LOGBOOK",
      entityType: "StudentLogbook",
      entityId: created.id,
      summary: `${student.name} (NIS ${student.nis}) mengisi jurnal kegiatan harian: "${created.activityTitle}".`,
    });

    return NextResponse.json(
      {
        logbook: {
          id: created.id,
          activityDate: created.entryDate.toISOString(),
          title: created.activityTitle,
          description: created.activityDetail,
          reflection: created.reflection,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/student-portal/logbook]", err);
    return NextResponse.json(
      { error: "Gagal menyimpan jurnal kegiatan." },
      { status: 500 }
    );
  }
}
