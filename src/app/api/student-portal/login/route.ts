import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  attachStudentSessionCookie,
  decryptPin,
  MAX_PIN_ATTEMPTS,
  PIN_LOCKOUT_MINUTES,
} from "@/lib/auth";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordFailure,
} from "@/lib/rate-limit";
import { getGlobalSystemSettings } from "@/lib/system-settings";

const loginSchema = z.object({
  nis: z.string().trim().min(2, "NIS wajib diisi.").max(40),
  pin: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "PIN Portal Murid harus 6 digit angka."),
});

export async function POST(req: Request) {
  try {
    const sys = await getGlobalSystemSettings();
    if (!sys.studentPortalEnabled) {
      return NextResponse.json(
        {
          error:
            "Portal Murid sedang dinonaktifkan oleh Admin Sekolah. Hubungi Guru Pembimbing PKL Anda.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "NIS atau PIN tidak valid." },
        { status: 400 }
      );
    }

    const { nis, pin } = parsed.data;
    const ip = getClientIp(req);
    const rateKey = `student-login:${ip}:${nis}`;
    const gate = checkRateLimit(rateKey);
    if (!gate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan salah. Coba lagi dalam ${Math.max(
            1,
            Math.ceil(gate.retryAfterSeconds / 60)
          )} menit.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(gate.retryAfterSeconds) },
        }
      );
    }

    const candidateStudents = await prisma.student.findMany({
      where: { nis },
      include: {
        teacher: { select: { id: true, isActive: true, name: true } },
      },
    });

    if (candidateStudents.length === 0) {
      recordFailure(rateKey, MAX_PIN_ATTEMPTS, 5 * 60_000, 5 * 60_000);
      return NextResponse.json(
        { error: "NIS tidak terdaftar atau akun pembimbing sedang nonaktif." },
        { status: 401 }
      );
    }

    // Support NIS lookup across teachers: prefer exact PIN match among active teachers
    let student = candidateStudents.find((m) => {
      if (!m.teacher.isActive || !m.portalPin) return false;
      const expected = decryptPin(m.portalPin);
      const a = Buffer.from(pin);
      const b = Buffer.from(expected);
      return expected.length === 6 && a.length === b.length && crypto.timingSafeEqual(a, b);
    });

    if (!student) {
      const firstActive = candidateStudents.find((m) => m.teacher.isActive);
      if (!firstActive) {
        return NextResponse.json(
          { error: "Akun guru pembimbing saat ini sedang dinonaktifkan." },
          { status: 401 }
        );
      }
      student = firstActive;
    }

    if (
      student.portalPinLockedUntil &&
      student.portalPinLockedUntil.getTime() > Date.now()
    ) {
      const mins = Math.max(
        1,
        Math.ceil(
          (student.portalPinLockedUntil.getTime() - Date.now()) / 60_000
        )
      );
      return NextResponse.json(
        {
          error: `Akses Portal Murid terkunci sementara karena 5x salah PIN. Coba lagi dalam ${mins} menit atau minta reset PIN ke Guru Pembimbing.`,
        },
        { status: 423 }
      );
    }

    const expectedPin = student.portalPin ? decryptPin(student.portalPin) : "";
    const pinBufA = Buffer.from(pin);
    const pinBufB = Buffer.from(expectedPin);
    const matches =
      expectedPin.length === 6 &&
      pinBufA.length === pinBufB.length &&
      crypto.timingSafeEqual(pinBufA, pinBufB);

    if (!matches) {
      const nextAttempts = student.failedPortalPinAttempts + 1;
      const shouldLock = nextAttempts >= MAX_PIN_ATTEMPTS;
      await prisma.student.update({
        where: { id: student.id },
        data: {
          failedPortalPinAttempts: shouldLock ? 0 : nextAttempts,
          portalPinLockedUntil: shouldLock
            ? new Date(Date.now() + PIN_LOCKOUT_MINUTES * 60_000)
            : null,
        },
      });
      recordFailure(rateKey, MAX_PIN_ATTEMPTS, 5 * 60_000, 5 * 60_000);
      return NextResponse.json(
        {
          error: !student.portalPin
            ? "PIN Portal Murid belum diaktifkan oleh Guru Pembimbing Anda."
            : shouldLock
              ? `Salah PIN ${MAX_PIN_ATTEMPTS}x. Portal dikunci ${PIN_LOCKOUT_MINUTES} menit.`
              : `PIN 6-digit tidak cocok (sisa ${MAX_PIN_ATTEMPTS - nextAttempts} percobaan).`,
        },
        { status: 401 }
      );
    }

    await prisma.student.update({
      where: { id: student.id },
      data: {
        failedPortalPinAttempts: 0,
        portalPinLockedUntil: null,
      },
    });
    clearRateLimit(rateKey);

    const res = NextResponse.json({
      ok: true,
      student: {
        id: student.id,
        nis: student.nis,
        name: student.name,
        className: student.className,
        concentration: student.concentration,
      },
    });
    attachStudentSessionCookie(res, student, req);
    return res;
  } catch (err) {
    console.error("[POST /api/student-portal/login]", err);
    return NextResponse.json(
      { error: "Gagal memverifikasi akses Portal Murid." },
      { status: 500 }
    );
  }
}
