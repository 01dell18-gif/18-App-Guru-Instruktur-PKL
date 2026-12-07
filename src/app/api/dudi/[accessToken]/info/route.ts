import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDudiSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { resolveTeacherBranding } from "@/lib/branding-server";

interface RouteContext {
  params: Promise<{ accessToken: string }>;
}

export async function GET(req: Request, context: RouteContext) {
  const { accessToken } = await context.params;

  const dudi = await prisma.dudiPartner.findUnique({
    where: { accessToken },
    select: {
      id: true,
      name: true,
      address: true,
      instructorName: true,
      concentration: true,
      pinLockedUntil: true,
      teacher: {
        select: {
          name: true,
          isActive: true,
          schoolName: true,
          assessmentConfig: {
            select: { logoUrl: true, letterheadUrl: true },
          },
        },
      },
    },
  });

  if (!dudi) {
    return NextResponse.json(
      { error: "Tautan DUDI tidak ditemukan atau sudah tidak berlaku." },
      { status: 404 }
    );
  }
  if (!dudi.teacher.isActive) {
    return NextResponse.json(
      {
        error:
          "Portal DUDI ini dinonaktifkan sementara karena akun Guru Pembimbing sedang tidak aktif. Hubungi Admin Sekolah.",
      },
      { status: 403 }
    );
  }

  const session = await getDudiSession(accessToken);
  const ip = getClientIp(req);
  const ipGate = checkRateLimit(`dudi-pin:${dudi.id}:${ip}`);
  const dbLocked =
    Boolean(dudi.pinLockedUntil) &&
    dudi.pinLockedUntil!.getTime() > Date.now();
  const isLocked = !ipGate.allowed || dbLocked;

  const branding = await resolveTeacherBranding(dudi.teacher.assessmentConfig);

  return NextResponse.json({
    dudi: {
      name: dudi.name,
      address: dudi.address,
      instructorName: dudi.instructorName,
      concentration: dudi.concentration,
      schoolName: dudi.teacher.schoolName,
      teacherName: dudi.teacher.name,
      logoUrl: branding.logoUrl,
    },
    authenticated: Boolean(session),
    isLocked,
    lockedUntil: !ipGate.allowed
      ? ipGate.lockedUntil?.toISOString() ?? null
      : dbLocked
        ? dudi.pinLockedUntil?.toISOString() ?? null
        : null,
  });
}
