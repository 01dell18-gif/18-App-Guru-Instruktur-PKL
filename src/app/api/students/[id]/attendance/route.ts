import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { attendanceUpdateSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(req: Request, context: RouteContext) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const isAdmin = teacher.role === "ADMIN";
  const student = await prisma.student.findFirst({
    where: isAdmin ? { id } : { id, teacherId: teacher.id },
    include: { attendanceAndFinalNote: true },
  });
  if (!student) {
    return NextResponse.json(
      { error: "Murid tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = attendanceUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Input tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const isCurrentlyFinalized = Boolean(
      student.attendanceAndFinalNote?.finalizedAt
    );

    // Block metadata edits while finalized unless explicitly unlocking (finalize: false)
    if (isCurrentlyFinalized && d.finalize !== false) {
      return NextResponse.json(
        {
          error:
            "Rapor murid ini sudah difinalisasi dan terkunci. Buka kembali finalisasi terlebih dahulu untuk mengubah absensi, catatan, atau deskripsi.",
        },
        { status: 423 }
      );
    }

    const cleanedDescriptions: Record<string, string> = {};
    if (d.customDescriptions) {
      for (const [k, v] of Object.entries(d.customDescriptions)) {
        if (v.trim().length > 0) {
          cleanedDescriptions[k] = v.trim();
        }
      }
    }

    const customDescriptionsJson =
      d.customDescriptions !== undefined
        ? JSON.stringify(cleanedDescriptions)
        : student.attendanceAndFinalNote?.customDescriptionsJson ?? null;

    const finalizedAt =
      d.finalize === true
        ? new Date()
        : d.finalize === false
          ? null
          : student.attendanceAndFinalNote?.finalizedAt ?? null;

    const overrideInstructorNote =
      d.instructorFinalNote !== undefined
        ? d.instructorFinalNote?.trim() || null
        : undefined;

    const record = await prisma.attendanceAndFinalNote.upsert({
      where: { studentId: student.id },
      create: {
        studentId: student.id,
        sickDays: d.sickDays,
        permitDays: d.permitDays,
        absentDays: d.absentDays,
        teacherFinalNote: d.teacherFinalNote ?? "",
        instructorFinalNote: overrideInstructorNote ?? null,
        customDescriptionsJson,
        finalizedAt,
      },
      update: {
        sickDays: d.sickDays,
        permitDays: d.permitDays,
        absentDays: d.absentDays,
        ...(d.teacherFinalNote !== undefined
          ? { teacherFinalNote: d.teacherFinalNote ?? "" }
          : {}),
        ...(overrideInstructorNote !== undefined
          ? { instructorFinalNote: overrideInstructorNote }
          : {}),
        customDescriptionsJson,
        finalizedAt,
      },
    });

    await recordAuditLog({
      teacherId: student.teacherId,
      studentId: student.id,
      actorRole: isAdmin ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action:
        d.finalize === true
          ? "FINALIZE_REPORT"
          : d.finalize === false
            ? "UNFINALIZE_REPORT"
            : "UPDATE_ATTENDANCE_DESC",
      entityType: "AttendanceAndFinalNote",
      entityId: record.id,
      summary:
        d.finalize === true
          ? `Rapor ${student.name} difinalisasi dan dikunci (S:${d.sickDays} I:${d.permitDays} A:${d.absentDays}).`
          : d.finalize === false
            ? `Kunci finalisasi rapor ${student.name} dibuka kembali oleh Guru.`
            : `Absensi/catatan/deskripsi ${student.name} disimpan (S:${d.sickDays} I:${d.permitDays} A:${d.absentDays}).`,
    });

    return NextResponse.json({ attendance: record });
  } catch (err) {
    console.error("PUT /api/students/[id]/attendance error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan absensi dan catatan akhir." },
      { status: 500 }
    );
  }
}
