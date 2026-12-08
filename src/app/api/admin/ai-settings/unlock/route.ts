import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import {
  attachAiGateCookie,
  clearAiGateCookie,
  setAiMenuPassword,
  verifyAiMenuPassword,
} from "@/lib/ai-config";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  recordFailure,
} from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";

const unlockSchema = z.object({
  password: z.string().min(1, "Password kunci menu wajib diisi").max(128),
  setupMode: z.boolean().optional(),
});

export async function POST(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const ip = getClientIp(req);
  const rlKey = `ai-gate:${admin.id}:${ip}`;
  const gate = checkRateLimit(rlKey);
  if (!gate.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak percobaan salah. Coba lagi dalam ${gate.retryAfterSeconds} detik.`,
        retryAfterSeconds: gate.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = unlockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Input tidak valid." },
        { status: 400 }
      );
    }

    const { password, setupMode } = parsed.data;
    const check = await verifyAiMenuPassword(password);

    // Instalasi baru (clone fresh): izinkan Admin menetapkan password menu pertama kali
    if (!check.configured) {
      if (!setupMode) {
        return NextResponse.json(
          {
            error:
              "Password menu API Key AI belum dikonfigurasi. Tetapkan password baru (minimal 6 karakter).",
            needsSetup: true,
          },
          { status: 400 }
        );
      }
      if (password.trim().length < 6) {
        return NextResponse.json(
          { error: "Password kunci menu minimal 6 karakter." },
          { status: 400 }
        );
      }
      await setAiMenuPassword(password.trim());
      clearRateLimit(rlKey);
      await recordAuditLog({
        teacherId: admin.id,
        actorRole: "ADMIN",
        actorLabel: admin.name,
        action: "SETUP_AI_GATE_PASSWORD",
        entityType: "SystemSetting",
        summary: "Admin menetapkan password kunci awal untuk menu API Key AI.",
      });
      const res = NextResponse.json({
        unlocked: true,
        message: "Password menu API Key AI berhasil ditetapkan & dibuka.",
      });
      attachAiGateCookie(res, admin, req);
      return res;
    }

    if (!check.ok) {
      const fail = recordFailure(rlKey, 6, 5 * 60_000, 5 * 60_000);
      return NextResponse.json(
        {
          error: fail.locked
            ? "Password salah. Menu dikunci sementara selama 5 menit."
            : `Password kunci menu salah. Sisa percobaan: ${fail.remaining}.`,
        },
        { status: fail.locked ? 429 : 401 }
      );
    }

    clearRateLimit(rlKey);
    await recordAuditLog({
      teacherId: admin.id,
      actorRole: "ADMIN",
      actorLabel: admin.name,
      action: "UNLOCK_AI_SETTINGS",
      entityType: "SystemSetting",
      summary: "Admin membuka akses menu pengaturan API Key AI.",
    });

    const res = NextResponse.json({
      unlocked: true,
      message: "Akses menu API Key AI terbuka (berlaku 2 jam).",
    });
    attachAiGateCookie(res, admin, req);
    return res;
  } catch (err) {
    console.error("POST /api/admin/ai-settings/unlock error:", err);
    return NextResponse.json(
      { error: "Gagal memverifikasi password menu." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const res = NextResponse.json({
    unlocked: false,
    message: "Menu API Key AI telah dikunci kembali.",
  });
  clearAiGateCookie(res, req);
  return res;
}
