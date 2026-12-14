import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  attachStudentSessionCookie,
  decryptPin,
  encryptPin,
  requireStudentApi,
} from "@/lib/auth";
import { isValidBrandingUrlInput } from "@/lib/branding";
import { recordAuditLog } from "@/lib/audit";
import { studentProfileUpdateSchema } from "@/lib/student-deliverables";

export async function GET() {
  const { student, errorResponse } = await requireStudentApi();
  if (errorResponse) return errorResponse;

  return NextResponse.json({
    profile: {
      id: student.id,
      nis: student.nis,
      name: student.name,
      className: student.className,
      programKeahlian: student.programKeahlian,
      concentration: student.concentration,
      phone: student.phone,
      email: student.email,
      avatarUrl: student.avatarUrl ?? "",
      signatureUrl: student.signatureUrl ?? "",
    },
  });
}

export async function PUT(req: Request) {
  const { student, errorResponse } = await requireStudentApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = studentProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data profil murid tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.avatarUrl && !isValidBrandingUrlInput(d.avatarUrl)) {
      return NextResponse.json(
        { error: "Format foto profil tidak valid (gunakan PNG/JPG/WebP atau URL HTTPS)." },
        { status: 400 }
      );
    }
    if (d.signatureUrl && !isValidBrandingUrlInput(d.signatureUrl)) {
      return NextResponse.json(
        { error: "Format tanda tangan elektronik tidak valid." },
        { status: 400 }
      );
    }

    const existing = await prisma.student.findUnique({
      where: { id: student.id },
      select: {
        id: true,
        nis: true,
        name: true,
        teacherId: true,
        portalPin: true,
        portalPinVersion: true,
      },
    });
    if (!existing) {
      return NextResponse.json({ error: "Murid tidak ditemukan." }, { status: 404 });
    }

    let pinUpdate: { portalPin?: string; portalPinVersion?: number } = {};
    if (d.newPin && d.newPin.trim().length === 6) {
      const currentPlain = existing.portalPin ? decryptPin(existing.portalPin) : "";
      if (!d.currentPin || d.currentPin.trim() !== currentPlain) {
        return NextResponse.json(
          { error: "PIN saat ini tidak sesuai." },
          { status: 400 }
        );
      }
      pinUpdate = {
        portalPin: encryptPin(d.newPin.trim()),
        portalPinVersion: existing.portalPinVersion + 1,
      };
    }

    const updated = await prisma.student.update({
      where: { id: existing.id },
      data: {
        phone: d.phone ?? "",
        email: d.email ?? "",
        ...(d.avatarUrl !== undefined ? { avatarUrl: d.avatarUrl || null } : {}),
        ...(d.signatureUrl !== undefined
          ? { signatureUrl: d.signatureUrl || null }
          : {}),
        ...pinUpdate,
      },
      select: {
        id: true,
        nis: true,
        name: true,
        className: true,
        programKeahlian: true,
        concentration: true,
        phone: true,
        email: true,
        avatarUrl: true,
        signatureUrl: true,
        portalPinVersion: true,
      },
    });

    await recordAuditLog({
      teacherId: existing.teacherId,
      studentId: existing.id,
      actorRole: "TEACHER",
      actorLabel: `Murid: ${existing.name}`,
      action: "UPDATE_STUDENT_PROFILE",
      entityType: "Student",
      entityId: existing.id,
      summary: `${existing.name} memperbarui profil/TTD elektronik Portal Murid${
        pinUpdate.portalPin ? " & PIN akses" : ""
      }.`,
    });

    const res = NextResponse.json({
      profile: {
        ...updated,
        avatarUrl: updated.avatarUrl ?? "",
        signatureUrl: updated.signatureUrl ?? "",
      },
      message: pinUpdate.portalPin
        ? "Profil, TTD elektronik & PIN baru murid berhasil disimpan."
        : "Profil & TTD elektronik murid berhasil disimpan.",
    });

    if (pinUpdate.portalPinVersion) {
      attachStudentSessionCookie(
        res,
        {
          id: updated.id,
          nis: updated.nis,
          portalPinVersion: updated.portalPinVersion,
        },
        req
      );
    }
    return res;
  } catch (err) {
    console.error("[PUT /api/student-portal/profile]", err);
    return NextResponse.json(
      { error: "Gagal menyimpan profil murid." },
      { status: 500 }
    );
  }
}
