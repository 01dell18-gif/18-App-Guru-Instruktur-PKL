import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { encryptPin, generatePinCode, requireTeacherApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const bulkPinSchema = z
  .object({
    mode: z.enum(["CUSTOM", "RANDOM"]).default("CUSTOM"),
    pinCode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "PIN Portal Murid harus tepat 6 digit angka.")
      .optional(),
    teacherId: z.string().trim().optional(),
    studentIds: z.array(z.string().trim().min(1)).max(1000).optional(),
  })
  .refine((d) => d.mode !== "CUSTOM" || Boolean(d.pinCode), {
    message: "Masukkan 6 digit angka PIN untuk mode samakan PIN.",
    path: ["pinCode"],
  });

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = bulkPinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Permintaan atur PIN tidak valid." },
        { status: 400 }
      );
    }

    const isAdmin = teacher.role === "ADMIN";
    const { mode, pinCode, teacherId: requestedTeacherId, studentIds } = parsed.data;
    const scopeTeacherId = isAdmin
      ? requestedTeacherId && requestedTeacherId !== "ALL"
        ? requestedTeacherId
        : undefined
      : teacher.id;

    const targets = await prisma.student.findMany({
      where: {
        ...(scopeTeacherId ? { teacherId: scopeTeacherId } : {}),
        ...(studentIds && studentIds.length > 0 ? { id: { in: studentIds } } : {}),
      },
      select: { id: true, teacherId: true },
    });

    if (targets.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada data murid pada cakupan yang dipilih." },
        { status: 404 }
      );
    }

    await prisma.$transaction(
      targets.map((st) => {
        const plain = mode === "CUSTOM" ? pinCode! : generatePinCode();
        return prisma.student.update({
          where: { id: st.id },
          data: {
            portalPin: encryptPin(plain),
            portalPinVersion: { increment: 1 },
            failedPortalPinAttempts: 0,
            portalPinLockedUntil: null,
          },
        });
      })
    );

    const logTeacherId = scopeTeacherId ?? targets[0].teacherId;
    await recordAuditLog({
      teacherId: logTeacherId,
      actorRole: isAdmin ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "BULK_SET_STUDENT_PORTAL_PIN",
      entityType: "Student",
      summary:
        mode === "CUSTOM"
          ? `Menyamakan PIN Portal Murid untuk ${targets.length} murid (sesi lama dicabut; murid tetap dapat mengubah PIN sendiri).`
          : `Mengacak PIN Portal Murid baru untuk ${targets.length} murid.`,
    });

    return NextResponse.json({
      ok: true,
      updatedCount: targets.length,
      mode,
      message:
        mode === "CUSTOM"
          ? `PIN Portal berhasil disamakan untuk ${targets.length} murid. Murid dapat menggantinya sendiri di menu Profil & TTD Portal Murid.`
          : `PIN Portal baru acak berhasil dibuat untuk ${targets.length} murid.`,
    });
  } catch (err) {
    console.error("[POST /api/students/bulk-pin]", err);
    return NextResponse.json(
      { error: "Gagal memperbarui PIN Portal Murid secara massal." },
      { status: 500 }
    );
  }
}
