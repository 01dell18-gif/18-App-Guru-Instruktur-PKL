import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { placementCreateSchema } from "@/lib/validation";

import { recordAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = placementCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data penempatan tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const isAdmin = teacher.role === "ADMIN";
    const [student, dudi] = await Promise.all([
      prisma.student.findFirst({
        where: isAdmin ? { id: d.studentId } : { id: d.studentId, teacherId: teacher.id },
        include: { attendanceAndFinalNote: { select: { finalizedAt: true } } },
      }),
      prisma.dudiPartner.findFirst({
        where: isAdmin ? { id: d.dudiId } : { id: d.dudiId, teacherId: teacher.id },
      }),
    ]);

    if (!student) {
      return NextResponse.json({ error: "Murid tidak ditemukan." }, { status: 404 });
    }
    if (student.attendanceAndFinalNote?.finalizedAt) {
      return NextResponse.json(
        {
          error:
            "Rapor murid sudah difinalisasi dan terkunci. Buka kunci finalisasi terlebih dahulu sebelum menambah penempatan baru.",
        },
        { status: 423 }
      );
    }
    if (!dudi) {
      return NextResponse.json({ error: "DUDI mitra tidak ditemukan." }, { status: 404 });
    }
    if (dudi.teacherId !== student.teacherId) {
      return NextResponse.json(
        {
          error:
            "DUDI mitra harus berada di bawah Guru Pembimbing yang sama dengan murid.",
        },
        { status: 400 }
      );
    }

    const existingCount = await prisma.placement.count({
      where: { studentId: student.id },
    });

    const placement = await prisma.placement.create({
      data: {
        studentId: student.id,
        dudiId: dudi.id,
        jobTitle: d.jobTitle,
        startDate: new Date(d.startDate),
        endDate: new Date(d.endDate),
        status: d.status,
        rotationOrder: d.rotationOrder || existingCount + 1,
      },
      include: {
        dudi: { select: { name: true, instructorName: true } },
      },
    });

    await recordAuditLog({
      teacherId: student.teacherId,
      studentId: student.id,
      actorRole: isAdmin ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "CREATE_PLACEMENT",
      entityType: "Placement",
      entityId: placement.id,
      summary: `Penempatan R${placement.rotationOrder} murid "${student.name}" di "${dudi.name}" ditambahkan.`,
    });

    return NextResponse.json({ placement }, { status: 201 });
  } catch (err) {
    console.error("POST /api/placements error:", err);
    return NextResponse.json(
      { error: "Gagal menambahkan penempatan PKL." },
      { status: 500 }
    );
  }
}
