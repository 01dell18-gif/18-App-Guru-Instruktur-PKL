import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_GEMINI_MODEL,
  FALLBACK_GEMINI_MODELS,
  SETTING_KEYS,
  deleteSetting,
  encryptAiSecret,
  fetchCompatibleGeminiModels,
  getEffectiveAiConfig,
  isAiGateUnlockedForAdmin,
  maskApiKey,
  setAiMenuPassword,
  upsertSetting,
  verifyAiMenuPassword,
} from "@/lib/ai-config";
import { recordAuditLog } from "@/lib/audit";

const updateAiSettingsSchema = z.object({
  apiKey: z.string().trim().max(512).optional(),
  clearKey: z.boolean().optional(),
  model: z.string().trim().min(3).max(120).optional(),
  currentMenuPassword: z.string().max(128).optional(),
  newMenuPassword: z.string().trim().min(6, "Password baru minimal 6 karakter").max(128).optional(),
});

export async function GET(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const unlocked = await isAiGateUnlockedForAdmin(admin);
  if (!unlocked) {
    const hasHash = Boolean(
      await prisma.systemSetting.findUnique({
        where: { key: SETTING_KEYS.MENU_PW_HASH },
        select: { key: true },
      })
    );
    const hasEnvPw = Boolean(process.env.AI_MENU_PASSWORD?.trim());
    return NextResponse.json(
      {
        unlocked: false,
        passwordConfigured: hasHash || hasEnvPw,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const url = new URL(req.url);
  const reveal = url.searchParams.get("reveal") === "1";
  const discover = url.searchParams.get("discover") === "1";

  const cfg = await getEffectiveAiConfig();

  let models: Array<{ id: string; displayName: string; description?: string }> =
    FALLBACK_GEMINI_MODELS;
  let modelsDiscovered = false;
  let discoverError: string | null = null;

  if (discover && cfg.apiKey) {
    const list = await fetchCompatibleGeminiModels(cfg.apiKey);
    if (list.ok && list.models.length > 0) {
      models = list.models;
      modelsDiscovered = true;
    } else if (list.error) {
      discoverError = list.error;
    }
  }

  return NextResponse.json(
    {
      unlocked: true,
      hasKey: Boolean(cfg.apiKey),
      source: cfg.source,
      maskedKey: maskApiKey(cfg.apiKey),
      ...(reveal ? { rawKey: cfg.apiKey } : {}),
      model: cfg.model || DEFAULT_GEMINI_MODEL,
      lastTestedAt: cfg.lastTestedAt,
      lastStatus: cfg.lastStatus,
      lastMessage: cfg.lastMessage,
      lastLatencyMs: cfg.lastLatencyMs,
      models,
      modelsDiscovered,
      discoverError,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PUT(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const unlocked = await isAiGateUnlockedForAdmin(admin);
  if (!unlocked) {
    return NextResponse.json(
      { error: "Menu API Key AI masih terkunci. Masukkan password kunci terlebih dahulu." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateAiSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pengaturan AI tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const notes: string[] = [];

    // Ganti password kunci menu bila diminta
    if (d.newMenuPassword !== undefined) {
      if (!d.currentMenuPassword) {
        return NextResponse.json(
          { error: "Masukkan password kunci menu saat ini untuk menggantinya." },
          { status: 400 }
        );
      }
      const check = await verifyAiMenuPassword(d.currentMenuPassword);
      if (check.configured && !check.ok) {
        return NextResponse.json(
          { error: "Password kunci menu saat ini tidak sesuai." },
          { status: 401 }
        );
      }
      await setAiMenuPassword(d.newMenuPassword);
      notes.push("password kunci menu diperbarui");
    }

    if (d.clearKey) {
      await deleteSetting(SETTING_KEYS.API_KEY_ENC);
      await upsertSetting(SETTING_KEYS.LAST_STATUS, "UNTESTED");
      await upsertSetting(
        SETTING_KEYS.LAST_MESSAGE,
        "API key database dihapus."
      );
      notes.push("API key DB dihapus");
    } else if (d.apiKey !== undefined && d.apiKey.length > 0) {
      // Hindari menimpa key asli jika client mengirim string bertitik mask (••••)
      if (!d.apiKey.includes("•")) {
        if (d.apiKey.length < 16 || /\s/.test(d.apiKey)) {
          return NextResponse.json(
            {
              error:
                "Format API Key tidak valid (minimal 16 karakter tanpa spasi).",
            },
            { status: 400 }
          );
        }
        await upsertSetting(SETTING_KEYS.API_KEY_ENC, encryptAiSecret(d.apiKey));
        await upsertSetting(SETTING_KEYS.LAST_STATUS, "UNTESTED");
        await upsertSetting(
          SETTING_KEYS.LAST_MESSAGE,
          "API key baru disimpan — klik Test Koneksi AI."
        );
        notes.push("API key diperbarui (terenkripsi AES-256-GCM)");
      }
    }

    if (d.model !== undefined) {
      if (!/^[A-Za-z0-9._-]+$/.test(d.model)) {
        return NextResponse.json(
          { error: "Nama model Gemini mengandung karakter tidak valid." },
          { status: 400 }
        );
      }
      await upsertSetting(SETTING_KEYS.MODEL, d.model);
      notes.push(`model=${d.model}`);
    }

    if (notes.length > 0) {
      await recordAuditLog({
        teacherId: admin.id,
        actorRole: "ADMIN",
        actorLabel: admin.name,
        action: "UPDATE_AI_SETTINGS",
        entityType: "SystemSetting",
        summary: `Pengaturan API Key AI diperbarui: ${notes.join(", ")}.`,
      });
    }

    const updated = await getEffectiveAiConfig();
    return NextResponse.json(
      {
        message:
          notes.length > 0
            ? `Pengaturan AI berhasil disimpan (${notes.join(", ")}).`
            : "Tidak ada perubahan yang disimpan.",
        hasKey: Boolean(updated.apiKey),
        source: updated.source,
        maskedKey: maskApiKey(updated.apiKey),
        model: updated.model,
        lastTestedAt: updated.lastTestedAt,
        lastStatus: updated.lastStatus,
        lastMessage: updated.lastMessage,
        lastLatencyMs: updated.lastLatencyMs,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("PUT /api/admin/ai-settings error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan API Key AI." },
      { status: 500 }
    );
  }
}
