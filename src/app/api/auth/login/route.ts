import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  attachTeacherSessionCookie,
  LOGIN_LOCKOUT_MINUTES,
  MAX_LOGIN_ATTEMPTS,
  verifyPassword,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordFailure,
} from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Input tidak valid" },
        { status: 400 }
      );
    }

    const identifier = parsed.data.email.toLowerCase();
    const ip = getClientIp(req);
    const rateKey = `teacher-login:${ip}:${identifier}`;
    const gate = checkRateLimit(rateKey);
    if (!gate.allowed) {
      const mins = Math.max(1, Math.ceil(gate.retryAfterSeconds / 60));
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${mins} menit.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(gate.retryAfterSeconds) },
        }
      );
    }

    const teacher = await prisma.teacher.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    });

    const valid = teacher
      ? await verifyPassword(parsed.data.password, teacher.passwordHash)
      : false;

    if (!teacher || !valid) {
      const fail = recordFailure(
        rateKey,
        MAX_LOGIN_ATTEMPTS,
        LOGIN_LOCKOUT_MINUTES * 60 * 1000,
        LOGIN_LOCKOUT_MINUTES * 60 * 1000
      );
      if (fail.locked) {
        return NextResponse.json(
          {
            error: `Login gagal ${MAX_LOGIN_ATTEMPTS} kali. Akses dari perangkat ini dikunci sementara selama ${LOGIN_LOCKOUT_MINUTES} menit.`,
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          error: `Email atau password salah. (Sisa ${fail.remaining} percobaan sebelum terkunci sementara)`,
        },
        { status: 401 }
      );
    }

    clearRateLimit(rateKey);

    if (!teacher.isActive) {
      return NextResponse.json(
        {
          error:
            "Akun Anda sedang dinonaktifkan oleh Admin Sekolah. Hubungi Koordinator PKL.",
        },
        { status: 403 }
      );
    }

    const res = NextResponse.json({
      teacher: {
        id: teacher.id,
        name: teacher.name,
        nip: teacher.nip,
        email: teacher.email,
        role: teacher.role === "ADMIN" ? "ADMIN" : "TEACHER",
        schoolName: teacher.schoolName,
      },
    });
    attachTeacherSessionCookie(
      res,
      {
        id: teacher.id,
        email: teacher.email,
        sessionVersion: teacher.sessionVersion,
      },
      req
    );
    return res;
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses login." },
      { status: 500 }
    );
  }
}
