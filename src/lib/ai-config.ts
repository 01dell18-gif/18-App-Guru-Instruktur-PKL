import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { isRequestHttps } from "./auth";

export const AI_GATE_COOKIE_NAME = "sim_pkl_ai_gate";
const AI_GATE_TTL_SECONDS = 60 * 60 * 2; // 2 jam, lalu terkunci kembali otomatis
const ENC_PREFIX = "enc:ai:v1:";

export const DEFAULT_GEMINI_MODEL = "gemini-3-flash-preview";

export const SETTING_KEYS = {
  API_KEY_ENC: "gemini_api_key_enc",
  MODEL: "gemini_model",
  LAST_TESTED_AT: "gemini_last_tested_at",
  LAST_STATUS: "gemini_last_status",
  LAST_MESSAGE: "gemini_last_message",
  LAST_LATENCY_MS: "gemini_last_latency_ms",
  MENU_PW_HASH: "ai_menu_password_hash",
} as const;

export const FALLBACK_GEMINI_MODELS: Array<{
  id: string;
  displayName: string;
  note?: string;
}> = [
  { id: "gemini-3-flash-preview", displayName: "Gemini 3 Flash Preview", note: "Cepat (~1–2 dtk) & seimbang · direkomendasikan" },
  { id: "gemini-3.5-flash-lite", displayName: "Gemini 3.5 Flash Lite", note: "Cepat (~2 dtk) & hemat kuota" },
  { id: "gemini-3.1-flash-lite", displayName: "Gemini 3.1 Flash Lite", note: "Ringan & cepat" },
  { id: "gemini-3.5-flash", displayName: "Gemini 3.5 Flash", note: "Deep thinking (respons lebih lambat ~25–35 dtk)" },
  { id: "gemini-3.1-pro-preview", displayName: "Gemini 3.1 Pro Preview", note: "Analisis mendalam" },
  { id: "gemini-pro-latest", displayName: "Gemini Pro Latest" },
];

function getBaseSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("FATAL: SESSION_SECRET wajib diset minimal 32 karakter.");
  }
  return secret && secret.length >= 16
    ? secret
    : "dev-only-local-secret-please-set-env-min-32-chars";
}

function getAiEncKey(): Buffer {
  return crypto
    .createHash("sha256")
    .update(`${getBaseSecret()}:sim-pkl-ai-key-v1`)
    .digest();
}

function getGateHmacKey(): Buffer {
  return crypto
    .createHash("sha256")
    .update(`${getBaseSecret()}:sim-pkl-ai-gate-v1`)
    .digest();
}

export function encryptAiSecret(plain: string): string {
  const trimmed = plain.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith(ENC_PREFIX)) return trimmed;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getAiEncKey(), iv);
  const ct = Buffer.concat([cipher.update(trimmed, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString("base64url")}:${tag.toString(
    "base64url"
  )}:${ct.toString("base64url")}`;
}

export function decryptAiSecret(stored: string | null | undefined): string {
  if (!stored) return "";
  const trimmed = stored.trim();
  if (!trimmed.startsWith(ENC_PREFIX)) return "";
  try {
    const [ivB64, tagB64, ctB64] = trimmed.slice(ENC_PREFIX.length).split(":");
    if (!ivB64 || !tagB64 || !ctB64) return "";
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      getAiEncKey(),
      Buffer.from(ivB64, "base64url")
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(ctB64, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return "";
  }
}

export function maskApiKey(raw: string): string {
  const t = raw.trim();
  if (!t) return "";
  if (t.length <= 10) return "•".repeat(t.length);
  return `${t.slice(0, 6)}${"•".repeat(Math.min(28, t.length - 10))}${t.slice(-4)}`;
}

/** Menghapus kemunculan API key dari pesan error/log agar tidak pernah bocor ke UI/audit. */
export function redactSecret(text: string, secret?: string | null): string {
  let out = text;
  if (secret && secret.trim().length >= 6) {
    out = out.split(secret.trim()).join("[REDACTED]");
  }
  out = out.replace(/([?&]key=)[^&\s]+/gi, "$1[REDACTED]");
  return out;
}

// ============================================================================
// Secondary Password Gate Cookie (bound to admin.id & admin.sessionVersion)
// ============================================================================

interface AiGatePayload {
  sub: string;
  ver: number;
  purpose: "AI_SETTINGS_GATE";
  exp: number;
}

function signGateToken(payload: AiGatePayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getGateHmacKey())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

function verifyGateToken(token: string | undefined): AiGatePayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getGateHmacKey())
    .update(data)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as AiGatePayload;
    if (
      parsed.purpose !== "AI_SETTINGS_GATE" ||
      !parsed.sub ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function isAiGateUnlockedForAdmin(admin: {
  id: string;
  sessionVersion: number;
}): Promise<boolean> {
  const store = await cookies();
  const token = store.get(AI_GATE_COOKIE_NAME)?.value;
  const payload = verifyGateToken(token);
  if (!payload) return false;
  return payload.sub === admin.id && payload.ver === admin.sessionVersion;
}

function shouldUseSecureCookie(req?: Request): boolean {
  const envVal = process.env.COOKIE_SECURE?.trim().toLowerCase();
  if (envVal === "true") return true;
  if (envVal === "false") return false;
  if (req) return isRequestHttps(req);
  return process.env.NODE_ENV === "production";
}

export function attachAiGateCookie(
  res: NextResponse,
  admin: { id: string; sessionVersion: number },
  req?: Request
): void {
  const token = signGateToken({
    sub: admin.id,
    ver: admin.sessionVersion,
    purpose: "AI_SETTINGS_GATE",
    exp: Math.floor(Date.now() / 1000) + AI_GATE_TTL_SECONDS,
  });
  res.cookies.set(AI_GATE_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: AI_GATE_TTL_SECONDS,
  });
}

export function clearAiGateCookie(res: NextResponse, req?: Request): void {
  res.cookies.set(AI_GATE_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: 0,
  });
}

// ============================================================================
// Database Read/Write Helpers
// ============================================================================

export async function verifyAiMenuPassword(candidate: string): Promise<{
  ok: boolean;
  configured: boolean;
}> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: SETTING_KEYS.MENU_PW_HASH },
  });
  if (row?.value) {
    const ok = await bcrypt.compare(candidate, row.value);
    return { ok, configured: true };
  }
  // Fallback instalasi baru (clone fresh): cek env AI_MENU_PASSWORD
  const envPw = process.env.AI_MENU_PASSWORD?.trim();
  if (envPw) {
    const a = Buffer.from(candidate);
    const b = Buffer.from(envPw);
    const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
    return { ok, configured: true };
  }
  return { ok: false, configured: false };
}

export async function setAiMenuPassword(newPlainPassword: string): Promise<void> {
  const hash = await bcrypt.hash(newPlainPassword, 10);
  await prisma.systemSetting.upsert({
    where: { key: SETTING_KEYS.MENU_PW_HASH },
    create: { key: SETTING_KEYS.MENU_PW_HASH, value: hash },
    update: { value: hash },
  });
}

export interface EffectiveAiConfig {
  apiKey: string;
  source: "DATABASE" | "ENV" | "NONE";
  model: string;
  lastTestedAt: string | null;
  lastStatus: "OK" | "ERROR" | "UNTESTED";
  lastMessage: string | null;
  lastLatencyMs: number | null;
}

export async function getEffectiveAiConfig(): Promise<EffectiveAiConfig> {
  const rows = await prisma.systemSetting.findMany({
    where: {
      key: {
        in: [
          SETTING_KEYS.API_KEY_ENC,
          SETTING_KEYS.MODEL,
          SETTING_KEYS.LAST_TESTED_AT,
          SETTING_KEYS.LAST_STATUS,
          SETTING_KEYS.LAST_MESSAGE,
          SETTING_KEYS.LAST_LATENCY_MS,
        ],
      },
    },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const dbKey = decryptAiSecret(map.get(SETTING_KEYS.API_KEY_ENC));
  const envKey = process.env.GEMINI_API_KEY?.trim() ?? "";

  let apiKey = "";
  let source: EffectiveAiConfig["source"] = "NONE";
  if (dbKey) {
    apiKey = dbKey;
    source = "DATABASE";
  } else if (envKey) {
    apiKey = envKey;
    source = "ENV";
  }

  const rawStatus = map.get(SETTING_KEYS.LAST_STATUS);
  const lastStatus: EffectiveAiConfig["lastStatus"] =
    rawStatus === "OK" || rawStatus === "ERROR" ? rawStatus : "UNTESTED";
  const latencyRaw = map.get(SETTING_KEYS.LAST_LATENCY_MS);
  const parsedLatency = latencyRaw ? Number(latencyRaw) : NaN;

  return {
    apiKey,
    source,
    model: map.get(SETTING_KEYS.MODEL)?.trim() || DEFAULT_GEMINI_MODEL,
    lastTestedAt: map.get(SETTING_KEYS.LAST_TESTED_AT) || null,
    lastStatus,
    lastMessage: map.get(SETTING_KEYS.LAST_MESSAGE) || null,
    lastLatencyMs: Number.isFinite(parsedLatency) ? parsedLatency : null,
  };
}

export async function upsertSetting(key: string, value: string): Promise<void> {
  await prisma.systemSetting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

export async function deleteSetting(key: string): Promise<void> {
  await prisma.systemSetting.deleteMany({ where: { key } });
}

export interface GeminiModelOption {
  id: string;
  displayName: string;
  description?: string;
}

/**
 * Mengambil daftar model Google Gemini teks yang mendukung `generateContent`.
 * Menyaring model khusus TTS / image-gen / transcribe / embedding agar cocok untuk modul ajar.
 */
export async function fetchCompatibleGeminiModels(
  apiKey: string
): Promise<{ ok: boolean; models: GeminiModelOption[]; error?: string }> {
  if (!apiKey.trim()) {
    return { ok: false, models: [], error: "API key kosong." };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
        apiKey.trim()
      )}`,
      { signal: controller.signal, cache: "no-store" }
    );
    const text = await res.text();
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const j = JSON.parse(text);
        if (j?.error?.message) msg = `HTTP ${res.status}: ${j.error.message}`;
      } catch {
        // ignore
      }
      return { ok: false, models: [], error: redactSecret(msg, apiKey) };
    }
    const json = JSON.parse(text) as {
      models?: Array<{
        name?: string;
        displayName?: string;
        description?: string;
        supportedGenerationMethods?: string[];
      }>;
    };
    const EXCLUDE_RE = /(tts|image|banana|transcribe|embedding|aqa|robotics|veo|imagen|audio)/i;
    const models: GeminiModelOption[] = (json.models ?? [])
      .filter(
        (m) =>
          m.name &&
          (m.supportedGenerationMethods ?? []).includes("generateContent") &&
          !EXCLUDE_RE.test(m.name)
      )
      .map((m) => ({
        id: m.name!.replace(/^models\//, ""),
        displayName: m.displayName?.trim() || m.name!.replace(/^models\//, ""),
        description: m.description?.slice(0, 140),
      }))
      .sort((a, b) => {
        const rank = (id: string) => {
          if (id === DEFAULT_GEMINI_MODEL) return 0;
          if (id === "gemini-3.5-flash-lite") return 1;
          if (id === "gemini-3.5-flash") return 2;
          if (id.startsWith("gemini-3")) return 3;
          if (id.startsWith("gemini-flash-latest")) return 4;
          if (id.startsWith("gemini-2.5")) return 5;
          if (id.startsWith("gemini-")) return 6;
          return 7;
        };
        const diff = rank(a.id) - rank(b.id);
        return diff !== 0 ? diff : a.id.localeCompare(b.id);
      });
    return { ok: true, models };
  } catch (err) {
    const rawMsg =
      err instanceof Error
        ? err.name === "AbortError"
          ? "Timeout saat menghubungi server Google Gemini (12 detik)."
          : err.message
        : "Gagal terhubung ke Google Gemini.";
    return { ok: false, models: [], error: redactSecret(rawMsg, apiKey) };
  } finally {
    clearTimeout(timer);
  }
}

export async function testGeminiConnection(
  apiKey: string,
  modelId: string
): Promise<{
  ok: boolean;
  statusCode: number | null;
  latencyMs: number;
  model: string;
  replyPreview: string;
  error?: string;
  models: GeminiModelOption[];
}> {
  const safeModel = modelId.trim() || DEFAULT_GEMINI_MODEL;
  const listPromise = fetchCompatibleGeminiModels(apiKey);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  const started = Date.now();
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      safeModel
    )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: "Balas singkat dalam 1 kalimat: Koneksi Gemini API aktif." }],
          },
        ],
        generationConfig: {
          maxOutputTokens: 256,
          temperature: 0.1,
        },
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    const latencyMs = Date.now() - started;
    const raw = await res.text();
    const listRes = await listPromise;
    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.error?.message) {
          errMsg = `HTTP ${res.status}: ${parsed.error.message}`;
        }
      } catch {
        errMsg = `HTTP ${res.status}: ${raw.slice(0, 200)}`;
      }
      return {
        ok: false,
        statusCode: res.status,
        latencyMs,
        model: safeModel,
        replyPreview: "",
        error: redactSecret(errMsg, apiKey),
        models: listRes.models,
      };
    }

    const parsed = JSON.parse(raw) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string; thought?: boolean }> };
      }>;
    };
    const reply =
      parsed.candidates?.[0]?.content?.parts
        ?.filter((p) => !p.thought)
        .map((p) => p.text ?? "")
        .join("")
        .trim() || "OK (tanpa teks respons)";

    return {
      ok: true,
      statusCode: res.status,
      latencyMs,
      model: safeModel,
      replyPreview: reply.slice(0, 200),
      models: listRes.models,
    };
  } catch (err) {
    const latencyMs = Date.now() - started;
    const listRes = await listPromise.catch(() => ({ ok: false, models: [] as GeminiModelOption[] }));
    const rawMsg =
      err instanceof Error
        ? err.name === "AbortError"
          ? "Timeout saat menguji generateContent (20 detik)."
          : err.message
        : "Gagal menguji koneksi Gemini.";
    return {
      ok: false,
      statusCode: null,
      latencyMs,
      model: safeModel,
      replyPreview: "",
      error: redactSecret(rawMsg, apiKey),
      models: listRes.models,
    };
  } finally {
    clearTimeout(timer);
  }
}
