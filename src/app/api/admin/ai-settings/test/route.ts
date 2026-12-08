import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import {
  DEFAULT_GEMINI_MODEL,
  FALLBACK_GEMINI_MODELS,
  SETTING_KEYS,
  getEffectiveAiConfig,
  isAiGateUnlockedForAdmin,
  testGeminiConnection,
  upsertSetting,
} from "@/lib/ai-config";
import { checkRateLimit, recordFailure } from "@/lib/rate-limit";

const testSchema = z.object({
  apiKey: z.string().trim().max(512).optional(),
  model: z.string().trim().max(120).optional(),
});

export async function POST(req: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const unlocked = await isAiGateUnlockedForAdmin(admin);
  if (!unlocked) {
    return NextResponse.json(
      { error: "Menu API Key AI terkunci. Masukkan password kunci terlebih dahulu." },
      { status: 403 }
    );
  }

  const rlKey = `ai-test:${admin.id}`;
  const rl = checkRateLimit(rlKey);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Terlalu banyak pengujian koneksi beruntun. Tunggu ${rl.retryAfterSeconds} detik.`,
      },
      { status: 429 }
    );
  }
  recordFailure(rlKey, 20, 5 * 60_000, 60_000);

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = testSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parameter uji koneksi tidak valid." },
        { status: 400 }
      );
    }

    const saved = await getEffectiveAiConfig();
    const candidateKey =
      parsed.data.apiKey &&
      parsed.data.apiKey.length > 0 &&
      !parsed.data.apiKey.includes("•")
        ? parsed.data.apiKey
        : saved.apiKey;
    const isUsingCandidate = Boolean(
      parsed.data.apiKey &&
        parsed.data.apiKey.length > 0 &&
        !parsed.data.apiKey.includes("•") &&
        parsed.data.apiKey !== saved.apiKey
    );

    if (!candidateKey) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "API Key Gemini belum diisi. Masukkan API key terlebih dahulu atau set GEMINI_API_KEY di .env.",
        },
        { status: 400 }
      );
    }

    const modelToTest =
      parsed.data.model?.trim() || saved.model || DEFAULT_GEMINI_MODEL;

    if (!/^[A-Za-z0-9._-]+$/.test(modelToTest)) {
      return NextResponse.json(
        { ok: false, error: "Nama model Gemini mengandung karakter tidak valid." },
        { status: 400 }
      );
    }

    const result = await testGeminiConnection(candidateKey, modelToTest, {
      autoSelectForKey: isUsingCandidate,
    });
    const testedAt = new Date().toISOString();
    let modelPersisted = false;

    if (!isUsingCandidate) {
      const updates: Array<Promise<void>> = [
        upsertSetting(SETTING_KEYS.LAST_TESTED_AT, testedAt),
        upsertSetting(SETTING_KEYS.LAST_STATUS, result.ok ? "OK" : "ERROR"),
        upsertSetting(
          SETTING_KEYS.LAST_MESSAGE,
          result.ok
            ? `Terhubung ke ${result.model} (${result.latencyMs} ms)`
            : (result.error ?? "Uji koneksi gagal").slice(0, 260)
        ),
        upsertSetting(SETTING_KEYS.LAST_LATENCY_MS, String(result.latencyMs)),
      ];
      // Bila model teruji berhasil & berbeda dari model lama (baik auto-select maupun pilihan manual), sinkronkan ke DB
      if (result.ok && result.model && result.model !== saved.model) {
        updates.push(upsertSetting(SETTING_KEYS.MODEL, result.model));
        modelPersisted = true;
      }
      await Promise.all(updates);
    }

    return NextResponse.json(
      {
        ...result,
        testedAt,
        modelPersisted,
        testedSource: isUsingCandidate ? "INPUT_BELUM_DISIMPAN" : saved.source,
        models:
          result.models.length > 0 ? result.models : FALLBACK_GEMINI_MODELS,
        modelsDiscovered: result.models.length > 0,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("POST /api/admin/ai-settings/test error:", err);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan saat menguji koneksi AI." },
      { status: 500 }
    );
  }
}
