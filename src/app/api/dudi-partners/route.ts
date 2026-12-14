import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  decryptPin,
  encryptPin,
  generateAccessToken,
  generatePinCode,
  requireTeacherApi,
} from "@/lib/auth";
import { dudiCreateSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { getGlobalSystemSettings } from "@/lib/system-settings";

export async function GET(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const isAdmin = teacher.role === "ADMIN";
  const url = new URL(req.url);
  const requestedTeacherId = url.searchParams.get("teacherId")?.trim();
  const scopeTeacherId = isAdmin
    ? requestedTeacherId && requestedTeacherId !== "ALL"
      ? requestedTeacherId
      : null
    : teacher.id;

  const [partnersRaw, teacherOptions, sysSettings] = await Promise.all([
    prisma.dudiPartner.findMany({
      where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
      orderBy: [{ name: "asc" }],
      include: {
        teacher: { select: { id: true, name: true, schoolName: true } },
        placements: {
          include: {
            student: { select: { id: true, name: true, nis: true, className: true } },
          },
          orderBy: [{ rotationOrder: "asc" }],
        },
        _count: {
          select: {
            placements: true,
            learningObjectives: { where: { assessorRole: "INSTRUCTOR" } },
          },
        },
      },
    }),
    isAdmin
      ? prisma.teacher.findMany({
          where: { role: "TEACHER" },
          orderBy: [{ name: "asc" }],
          select: { id: true, name: true, role: true, isActive: true },
        })
      : Promise.resolve([]),
    getGlobalSystemSettings(),
  ]);

  const partners = partnersRaw.map((p) => ({
    ...p,
    pinCode: decryptPin(p.pinCode),
  }));

  return NextResponse.json({
    dudiPartners: partners,
    teacher,
    isAdminScope: isAdmin,
    teacherOptions,
    portalBaseUrl: sysSettings.portalBaseUrl,
  });
}

export async function POST(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = dudiCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data DUDI tidak valid" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let ownerTeacherId = teacher.id;
    if (teacher.role === "ADMIN") {
      if (!d.teacherId) {
        return NextResponse.json(
          {
            error:
              "Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih Guru Pembimbing pemilik terlebih dahulu.",
          },
          { status: 400 }
        );
      }
      const targetTeacher = await prisma.teacher.findUnique({
        where: { id: d.teacherId },
        select: { id: true, role: true },
      });
      if (!targetTeacher) {
        return NextResponse.json(
          { error: "Guru pembimbing tujuan tidak ditemukan." },
          { status: 404 }
        );
      }
      if (targetTeacher.role !== "TEACHER") {
        return NextResponse.json(
          {
            error:
              "Akun Admin adalah Administrator Sekolah, bukan Guru Pembimbing. Pilih akun Guru Pembimbing.",
          },
          { status: 400 }
        );
      }
      ownerTeacherId = targetTeacher.id;
    }

    const plainPin = d.pinCode ?? generatePinCode();
    const partner = await prisma.dudiPartner.create({
      data: {
        teacherId: ownerTeacherId,
        name: d.name,
        address: d.address ?? "",
        instructorName: d.instructorName,
        instructorContact: d.instructorContact ?? "",
        concentration: d.concentration ?? "",
        instructorSignatureUrl: d.instructorSignatureUrl ?? null,
        accessToken: generateAccessToken(d.name),
        pinCode: encryptPin(plainPin),
        pinVersion: 1,
      },
    });

    await recordAuditLog({
      teacherId: ownerTeacherId,
      actorRole: teacher.role === "ADMIN" ? "ADMIN" : "TEACHER",
      actorLabel: teacher.name,
      action: "CREATE_DUDI",
      entityType: "DudiPartner",
      entityId: partner.id,
      summary: `Mitra DUDI "${partner.name}" ditambahkan.`,
    });

    return NextResponse.json(
      { dudiPartner: { ...partner, pinCode: plainPin } },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/dudi-partners error:", err);
    return NextResponse.json(
      { error: "Gagal menambahkan mitra DUDI." },
      { status: 500 }
    );
  }
}
