import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { syncMasterStudentsToTeacher } from "@/lib/master-database";

const claimSchema = z.object({
  masterStudentIds: z
    .array(z.string().trim().min(1))
    .min(1, "Pilih minimal 1 murid dari Database Master.")
    .max(500),
  portalPin: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z
      .string()
      .trim()
      .regex(/^\d{6}$/, "PIN Portal awal harus tepat 6 digit angka.")
      .optional()
  ),
  teacherId: z.string().trim().optional(),
});

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = claimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Permintaan tidak valid." },
        { status: 400 }
      );
    }

    const { masterStudentIds, portalPin, teacherId: requestedOwnerId } = parsed.data;
    const isAdmin = teacher.role === "ADMIN";
    let targetTeacherId = teacher.id;

    if (isAdmin) {
      if (!requestedOwnerId) {
        return NextResponse.json(
          {
            error:
              "Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih Guru Pembimbing penerima terlebih dahulu.",
          },
          { status: 400 }
        );
      }
      const target = await prisma.teacher.findUnique({
        where: { id: requestedOwnerId },
        select: { id: true, role: true },
      });
      if (!target) {
        return NextResponse.json(
          { error: "Guru pembimbing tujuan tidak ditemukan." },
          { status: 404 }
        );
      }
      if (target.role !== "TEACHER") {
        return NextResponse.json(
          {
            error:
              "Akun Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih akun Guru Pembimbing.",
          },
          { status: 400 }
        );
      }
      targetTeacherId = target.id;
    }

    const requestedMasters = await prisma.masterStudent.findMany({
      where: { id: { in: masterStudentIds } },
      select: { id: true, assignedTeacherId: true },
    });
    if (requestedMasters.length === 0) {
      return NextResponse.json(
        { error: "Data murid master yang dipilih tidak ditemukan." },
        { status: 404 }
      );
    }

    if (!isAdmin) {
      const unauthorized = requestedMasters.some(
        (m) => m.assignedTeacherId !== null && m.assignedTeacherId !== teacher.id
      );
      if (unauthorized) {
        return NextResponse.json(
          {
            error:
              "Akses ditolak: sebagian murid yang dipilih sudah diplot khusus untuk Guru Pembimbing lain.",
          },
          { status: 403 }
        );
      }
    }

    const result = await syncMasterStudentsToTeacher(
      requestedMasters.map((m) => m.id),
      targetTeacherId,
      { role: isAdmin ? "ADMIN" : "TEACHER", label: teacher.name },
      portalPin
    );

    return NextResponse.json(
      {
        ok: true,
        ...result,
        message: `${result.createdCount} murid berhasil ditambahkan dari Database Master${
          result.skippedCount > 0 ? ` (${result.skippedCount} sudah terdaftar sebelumnya)` : ""
        }.`,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/master/students/claim]", err);
    return NextResponse.json(
      { error: "Gagal mengambil data murid dari Database Master." },
      { status: 500 }
    );
  }
}
