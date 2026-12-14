import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdminApi } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { getGlobalSystemSettings } from "@/lib/system-settings";
import { masterTeacherProvisionSchema } from "@/lib/master-database";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const master = await prisma.masterTeacher.findUnique({ where: { id } });
  if (!master) {
    return NextResponse.json(
      { error: "Data guru master tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = masterTeacherProvisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Password/peran akun tidak valid." },
        { status: 400 }
      );
    }

    const emailLower = master.email.trim().toLowerCase();
    const alreadyExists = await prisma.teacher.findUnique({
      where: { email: emailLower },
      select: { id: true, name: true },
    });
    if (alreadyExists) {
      if (!master.linkedTeacherId) {
        await prisma.masterTeacher.update({
          where: { id: master.id },
          data: { linkedTeacherId: alreadyExists.id },
        });
      }
      return NextResponse.json(
        { error: `Email ${emailLower} sudah memiliki akun login (${alreadyExists.name}).` },
        { status: 409 }
      );
    }

    const { password, role } = parsed.data;
    const passwordHash = await hashPassword(password);
    const sys = await getGlobalSystemSettings();

    const account = await prisma.$transaction(async (tx) => {
      const created = await tx.teacher.create({
        data: {
          name: master.name,
          nip: master.nip,
          phone: master.phone,
          email: emailLower,
          passwordHash,
          role,
          isActive: true,
          sessionVersion: 1,
          schoolName: sys.schoolName || admin.schoolName,
          schoolAddress: sys.schoolAddress || admin.schoolAddress,
          assessmentConfig: {
            create: {
              minPassingScore: sys.defaultKkm.minPassingScore,
              followUpThreshold: sys.defaultKkm.followUpThreshold,
              predicateMode: sys.defaultKkm.predicateMode,
              aggregationMode: sys.defaultKkm.aggregationMode,
              roundingMode: sys.defaultKkm.roundingMode,
              academicYear: sys.academicYear,
              cityName: sys.cityName,
              logoUrl: sys.logoUrl,
              letterheadUrl: sys.letterheadUrl,
            },
          },
        },
        select: {
          id: true,
          name: true,
          nip: true,
          email: true,
          role: true,
          isActive: true,
        },
      });
      await tx.masterTeacher.update({
        where: { id: master.id },
        data: { linkedTeacherId: created.id },
      });
      return created;
    });

    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "PROVISION_TEACHER_FROM_MASTER",
      entityType: "Teacher",
      entityId: account.id,
      summary: `Akun ${account.role} dibuat langsung dari Database Guru: ${account.name} (${account.email}).`,
    });

    return NextResponse.json(
      {
        ok: true,
        account,
        credentials: {
          name: account.name,
          email: account.email,
          password,
          role: account.role,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Email guru sudah memiliki akun login." },
        { status: 409 }
      );
    }
    console.error("[POST /api/admin/database/teachers/[id]/create-account]", err);
    return NextResponse.json(
      { error: "Gagal membuat akun guru pembimbing dari Database Master." },
      { status: 500 }
    );
  }
}
