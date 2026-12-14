import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTeacherApi } from "@/lib/auth";
import { profileUpdateSchema } from "@/lib/validation";
import { isValidBrandingUrlInput } from "@/lib/branding";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  return NextResponse.json({
    profile: {
      id: teacher.id,
      name: teacher.name,
      nip: teacher.nip,
      email: teacher.email,
      username: teacher.username ?? "",
      phone: teacher.phone ?? "",
      avatarUrl: teacher.avatarUrl ?? "",
      signatureUrl: teacher.signatureUrl ?? "",
      role: teacher.role,
    },
  });
}

export async function PUT(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data profil tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const normalizedEmail = d.email ? d.email.trim().toLowerCase() : teacher.email;
    const normalizedUsername =
      d.username !== undefined
        ? d.username && d.username.trim().length > 0
          ? d.username.trim().toLowerCase()
          : null
        : teacher.username;

    if (d.avatarUrl && !isValidBrandingUrlInput(d.avatarUrl)) {
      return NextResponse.json(
        { error: "Format foto profil harus gambar PNG/JPG/WEBP atau URL HTTPS valid." },
        { status: 400 }
      );
    }
    if (d.signatureUrl && !isValidBrandingUrlInput(d.signatureUrl)) {
      return NextResponse.json(
        { error: "Format tanda tangan digital tidak valid." },
        { status: 400 }
      );
    }

    if (normalizedEmail !== teacher.email) {
      const emailConflict = await prisma.teacher.findFirst({
        where: {
          id: { not: teacher.id },
          OR: [{ email: normalizedEmail }, { username: normalizedEmail }],
        },
        select: { id: true },
      });
      if (emailConflict) {
        return NextResponse.json(
          { error: "Email tersebut sudah digunakan oleh akun lain." },
          { status: 409 }
        );
      }
    }

    if (normalizedUsername) {
      const userConflict = await prisma.teacher.findFirst({
        where: {
          id: { not: teacher.id },
          OR: [{ username: normalizedUsername }, { email: normalizedUsername }],
        },
        select: { id: true },
      });
      if (userConflict) {
        return NextResponse.json(
          { error: "Username tersebut sudah digunakan oleh akun lain." },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.teacher.update({
      where: { id: teacher.id },
      data: {
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.nip !== undefined ? { nip: d.nip } : {}),
        ...(d.email !== undefined ? { email: normalizedEmail } : {}),
        ...(d.username !== undefined ? { username: normalizedUsername } : {}),
        ...(d.phone !== undefined ? { phone: d.phone?.trim() ?? "" } : {}),
        ...(d.avatarUrl !== undefined
          ? { avatarUrl: d.avatarUrl?.trim() || null }
          : {}),
        ...(d.signatureUrl !== undefined
          ? { signatureUrl: d.signatureUrl?.trim() || null }
          : {}),
      },
      select: {
        id: true,
        name: true,
        nip: true,
        email: true,
        username: true,
        phone: true,
        avatarUrl: true,
        signatureUrl: true,
        role: true,
      },
    });

    await recordAuditLog({
      teacherId: teacher.id,
      actorLabel: updated.name,
      actorRole: teacher.role,
      action: "UPDATE_PROFILE",
      entityType: "Teacher",
      entityId: teacher.id,
      summary: `${updated.name} memperbarui profil/identitas & tanda tangan digital.`,
    });

    return NextResponse.json({
      profile: {
        ...updated,
        username: updated.username ?? "",
        phone: updated.phone ?? "",
        avatarUrl: updated.avatarUrl ?? "",
        signatureUrl: updated.signatureUrl ?? "",
      },
    });
  } catch (err) {
    console.error("[PUT /api/profile]", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pembaruan profil." },
      { status: 500 }
    );
  }
}
