import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  attachDudiSessionCookie,
  MAX_PIN_ATTEMPTS,
  PIN_LOCKOUT_MINUTES,
  safeComparePin,
} from "@/lib/auth";
import { pinVerifySchema } from "@/lib/validation";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordFailure,
} from "@/lib/rate-limit";

interface RouteContext {
  params: Promise<{ accessToken: string }>;
}

const GLOBAL_FAIL_THRESHOLD = 25; // Secondary high ceiling against distributed brute-force without easy single-IP DoS

export async function POST(req: Request, context: RouteContext) {
  const { accessToken } = await context.params;

  const dudi = await prisma.dudiPartner.findUnique({
    where: { accessToken },
    include: { teacher: { select: { isActive: true } } },
  });

  if (!dudi) {
    return NextResponse.json(
      { error: "Tautan DUDI tidak valid atau telah dicabut oleh Guru." },
      { status: 404 }
    );
  }
  if (!dudi.teacher.isActive) {
    return NextResponse.json(
      {
        error:
          "Akses portal DUDI dinonaktifkan sementara karena akun Guru Pembimbing tidak aktif. Hubungi Admin Sekolah.",
      },
      { status: 403 }
    );
  }

  const now = new Date();
  if (dudi.pinLockedUntil && dudi.pinLockedUntil > now) {
    const mins = Math.max(
      1,
      Math.ceil((dudi.pinLockedUntil.getTime() - now.getTime()) / 60000)
    );
    return NextResponse.json(
      {
        error: `Akses PIN sedang dikunci karena percobaan mencurigakan. Coba lagi dalam ${mins} menit atau hubungi Guru Pembimbing.`,
        lockedUntil: dudi.pinLockedUntil.toISOString(),
      },
      { status: 429 }
    );
  }

  // Primary per-IP lockout prevents one bad actor from blocking legitimate instructor on another network
  const ip = getClientIp(req);
  const ipKey = `dudi-pin:${dudi.id}:${ip}`;
  const ipGate = checkRateLimit(ipKey);
  if (!ipGate.allowed) {
    const mins = Math.max(1, Math.ceil(ipGate.retryAfterSeconds / 60));
    return NextResponse.json(
      {
        error: `Terlalu banyak percobaan PIN salah dari perangkat ini. Coba lagi dalam ${mins} menit atau hubungi Guru Pembimbing untuk membuka kunci.`,
        lockedUntil: ipGate.lockedUntil?.toISOString() ?? null,
      },
      {
        status: 429,
        headers: { "Retry-After": String(ipGate.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await req.json();
    const parsed = pinVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "PIN harus 6 digit angka." },
        { status: 400 }
      );
    }

    const valid = safeComparePin(parsed.data.pinCode, dudi.pinCode);
    if (!valid) {
      const fail = recordFailure(
        ipKey,
        MAX_PIN_ATTEMPTS,
        PIN_LOCKOUT_MINUTES * 60 * 1000,
        PIN_LOCKOUT_MINUTES * 60 * 1000
      );

      // Secondary global counter against distributed attacks
      const nextGlobal = dudi.failedPinAttempts + 1;
      const shouldLockGlobal = nextGlobal >= GLOBAL_FAIL_THRESHOLD;
      const globalLockUntil = shouldLockGlobal
        ? new Date(Date.now() + PIN_LOCKOUT_MINUTES * 60 * 1000)
        : null;

      await prisma.dudiPartner.update({
        where: { id: dudi.id },
        data: {
          failedPinAttempts: shouldLockGlobal ? 0 : nextGlobal,
          pinLockedUntil: globalLockUntil,
        },
      });

      if (fail.locked || shouldLockGlobal) {
        return NextResponse.json(
          {
            error: `PIN salah ${MAX_PIN_ATTEMPTS} kali. Akses dari perangkat ini dikunci selama ${PIN_LOCKOUT_MINUTES} menit.`,
            lockedUntil: (fail.lockedUntil ?? globalLockUntil)?.toISOString(),
          },
          { status: 429 }
        );
      }

      return NextResponse.json(
        {
          error: `PIN tidak cocok. Sisa ${fail.remaining} percobaan sebelum terkunci sementara.`,
        },
        { status: 401 }
      );
    }

    clearRateLimit(ipKey);
    await prisma.dudiPartner.update({
      where: { id: dudi.id },
      data: {
        failedPinAttempts: 0,
        pinLockedUntil: null,
      },
    });

    const res = NextResponse.json({
      ok: true,
      dudi: {
        id: dudi.id,
        name: dudi.name,
        instructorName: dudi.instructorName,
      },
    });
    attachDudiSessionCookie(
      res,
      {
        id: dudi.id,
        accessToken: dudi.accessToken,
        pinVersion: dudi.pinVersion,
      },
      req
    );
    return res;
  } catch (err) {
    console.error("POST /api/dudi/[accessToken]/verify-pin error:", err);
    return NextResponse.json(
      { error: "Gagal memverifikasi PIN." },
      { status: 500 }
    );
  }
}
