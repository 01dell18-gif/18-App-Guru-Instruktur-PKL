import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";

export const TEACHER_COOKIE_NAME = "sim_pkl_teacher_session";
export const DUDI_COOKIE_NAME = "sim_pkl_dudi_session";
export const STUDENT_COOKIE_NAME = "sim_pkl_student_session";

const TEACHER_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const DUDI_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const STUDENT_TTL_SECONDS = 60 * 60 * 12; // 12 hours
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCKOUT_MINUTES = 5;
export const MAX_LOGIN_ATTEMPTS = 8;
export const LOGIN_LOCKOUT_MINUTES = 5;

const PIN_ENC_PREFIX = "enc:v1:";

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret && secret.length >= 32) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "FATAL: SESSION_SECRET wajib diset minimal 32 karakter pada lingkungan produksi."
    );
  }
  // Development-only deterministic fallback warning
  if (!secret || secret.length < 16) {
    console.warn(
      "[SIM-Nilai PKL] Peringatan: SESSION_SECRET belum diset di .env (hanya diizinkan saat dev)."
    );
    return "dev-only-local-secret-please-set-env-min-32-chars";
  }
  return secret;
}

function getPinEncryptionKey(): Buffer {
  return crypto
    .createHash("sha256")
    .update(`${getSessionSecret()}:sim-pkl-pin-key-v1`)
    .digest();
}

export function encryptPin(plainPin: string): string {
  const trimmed = plainPin.trim();
  if (trimmed.startsWith(PIN_ENC_PREFIX)) return trimmed;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getPinEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(trimmed, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${PIN_ENC_PREFIX}${iv.toString("base64url")}:${tag.toString(
    "base64url"
  )}:${encrypted.toString("base64url")}`;
}

export function decryptPin(storedPin: string): string {
  if (!storedPin.startsWith(PIN_ENC_PREFIX)) {
    // Backward compatibility for legacy unencrypted 6-digit values
    return storedPin.trim();
  }
  try {
    const rest = storedPin.slice(PIN_ENC_PREFIX.length);
    const [ivB64, tagB64, ctB64] = rest.split(":");
    if (!ivB64 || !tagB64 || !ctB64) return "";
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const ct = Buffer.from(ctB64, "base64url");
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      getPinEncryptionKey(),
      iv
    );
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ct), decipher.final()]).toString(
      "utf8"
    );
  } catch {
    return "";
  }
}

export function isRequestHttps(req?: Request): boolean {
  if (!req) return false;
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto === "https") return true;
  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return false;
  }
}

function shouldUseSecureCookie(req?: Request): boolean {
  const envVal = process.env.COOKIE_SECURE?.trim().toLowerCase();
  if (envVal === "true") return true;
  if (envVal === "false") return false;
  // "auto" or unset: enable Secure automatically on HTTPS requests
  if (req) return isRequestHttps(req);
  return process.env.NODE_ENV === "production";
}

interface TeacherTokenPayload {
  sub: string;
  role: "TEACHER";
  email: string;
  ver: number;
  exp: number;
}

interface DudiTokenPayload {
  dudiId: string;
  accessToken: string;
  role: "INSTRUCTOR";
  pv: number;
  exp: number;
}

interface StudentTokenPayload {
  studentId: string;
  nis: string;
  role: "STUDENT";
  pv: number;
  exp: number;
}

function signPayload(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken<T extends { exp: number }>(token: string): T | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, providedSig] = parts;
    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(encoded)
      .digest("base64url");

    const a = Buffer.from(providedSig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
    if (!decoded || typeof decoded.exp !== "number") return null;
    if (Date.now() / 1000 > decoded.exp) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function safeComparePin(input: string, storedPin: string): boolean {
  const expected = decryptPin(storedPin);
  if (!expected) return false;
  const a = Buffer.from(input.trim(), "utf8");
  const b = Buffer.from(expected.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function generateAccessToken(prefix?: string): string {
  const random = crypto.randomBytes(14).toString("base64url");
  if (!prefix) return random;
  const slug = prefix
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 18);
  return slug ? `${slug}-${random.slice(0, 12)}` : random;
}

export function generatePinCode(): string {
  const num = crypto.randomInt(100000, 1000000);
  return String(num);
}

export function attachTeacherSessionCookie(
  res: NextResponse,
  teacher: { id: string; email: string; sessionVersion: number },
  req?: Request
): void {
  const token = signPayload({
    sub: teacher.id,
    role: "TEACHER",
    email: teacher.email,
    ver: teacher.sessionVersion,
    exp: Math.floor(Date.now() / 1000) + TEACHER_TTL_SECONDS,
  } satisfies TeacherTokenPayload);

  res.cookies.set(TEACHER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: TEACHER_TTL_SECONDS,
  });
}

export function clearTeacherSessionCookie(res: NextResponse, req?: Request): void {
  res.cookies.set(TEACHER_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: 0,
  });
}

export function attachDudiSessionCookie(
  res: NextResponse,
  dudi: { id: string; accessToken: string; pinVersion: number },
  req?: Request
): void {
  const token = signPayload({
    dudiId: dudi.id,
    accessToken: dudi.accessToken,
    role: "INSTRUCTOR",
    pv: dudi.pinVersion,
    exp: Math.floor(Date.now() / 1000) + DUDI_TTL_SECONDS,
  } satisfies DudiTokenPayload);

  res.cookies.set(DUDI_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: DUDI_TTL_SECONDS,
  });
}

export function clearDudiSessionCookie(res: NextResponse, req?: Request): void {
  res.cookies.set(DUDI_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: 0,
  });
}

export function attachStudentSessionCookie(
  res: NextResponse,
  student: { id: string; nis: string; portalPinVersion: number },
  req?: Request
): void {
  const token = signPayload({
    studentId: student.id,
    nis: student.nis,
    role: "STUDENT",
    pv: student.portalPinVersion,
    exp: Math.floor(Date.now() / 1000) + STUDENT_TTL_SECONDS,
  } satisfies StudentTokenPayload);

  res.cookies.set(STUDENT_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: STUDENT_TTL_SECONDS,
  });
}

export function clearStudentSessionCookie(
  res: NextResponse,
  req?: Request
): void {
  res.cookies.set(STUDENT_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: 0,
  });
}

export async function getTeacherSession() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(TEACHER_COOKIE_NAME)?.value;
  if (!raw) return null;
  const payload = verifyToken<TeacherTokenPayload>(raw);
  if (!payload || payload.role !== "TEACHER") return null;

  const teacher = await prisma.teacher.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      nip: true,
      email: true,
      username: true,
      phone: true,
      avatarUrl: true,
      signatureUrl: true,
      role: true,
      isActive: true,
      sessionVersion: true,
      schoolName: true,
      schoolAddress: true,
    },
  });
  if (!teacher || !teacher.isActive || teacher.sessionVersion !== payload.ver) {
    return null;
  }
  return {
    ...teacher,
    role: (teacher.role === "ADMIN" ? "ADMIN" : "TEACHER") as
      | "ADMIN"
      | "TEACHER",
  };
}

export async function requireTeacherApi() {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return {
      teacher: null,
      errorResponse: NextResponse.json(
        { error: "Sesi tidak valid atau telah berakhir. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }
  return { teacher, errorResponse: null };
}

export async function requireAdminApi() {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return { admin: null, errorResponse };
  if (teacher.role !== "ADMIN") {
    return {
      admin: null,
      errorResponse: NextResponse.json(
        { error: "Akses ditolak: menu ini khusus untuk Admin Sekolah." },
        { status: 403 }
      ),
    };
  }
  return { admin: teacher, errorResponse: null };
}

export async function getDudiSession(expectedAccessToken: string) {
  const cookieStore = await cookies();
  const raw = cookieStore.get(DUDI_COOKIE_NAME)?.value;
  if (!raw) return null;
  const payload = verifyToken<DudiTokenPayload>(raw);
  if (!payload || payload.role !== "INSTRUCTOR") return null;
  if (payload.accessToken !== expectedAccessToken) return null;

  const dudi = await prisma.dudiPartner.findFirst({
    where: {
      id: payload.dudiId,
      accessToken: expectedAccessToken,
    },
    select: {
      id: true,
      teacherId: true,
      name: true,
      address: true,
      instructorName: true,
      instructorContact: true,
      concentration: true,
      accessToken: true,
      pinVersion: true,
      teacher: {
        select: {
          name: true,
          isActive: true,
          schoolName: true,
          assessmentConfig: true,
        },
      },
    },
  });
  // Verify pinVersion & active teacher account so disabling a teacher or changing PIN revokes DUDI sessions immediately
  if (!dudi || !dudi.teacher.isActive || dudi.pinVersion !== payload.pv) return null;
  return dudi;
}

export async function requireDudiApi(expectedAccessToken: string) {
  const dudi = await getDudiSession(expectedAccessToken);
  if (!dudi) {
    return {
      dudi: null,
      errorResponse: NextResponse.json(
        { error: "Verifikasi PIN Instruktur DUDI diperlukan atau sesi telah dicabut." },
        { status: 401 }
      ),
    };
  }
  return { dudi, errorResponse: null };
}

export async function getStudentSession() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(STUDENT_COOKIE_NAME)?.value;
  if (!raw) return null;
  const payload = verifyToken<StudentTokenPayload>(raw);
  if (!payload || payload.role !== "STUDENT") return null;

  const portalFlag = await prisma.systemSetting.findUnique({
    where: { key: "student_portal_enabled" },
    select: { value: true },
  });
  if (portalFlag?.value === "false") return null;

  const student = await prisma.student.findUnique({
    where: { id: payload.studentId },
    select: {
      id: true,
      teacherId: true,
      nis: true,
      name: true,
      className: true,
      programKeahlian: true,
      concentration: true,
      phone: true,
      email: true,
      avatarUrl: true,
      signatureUrl: true,
      portalPinVersion: true,
      teacher: {
        select: {
          id: true,
          name: true,
          nip: true,
          isActive: true,
          schoolName: true,
          schoolAddress: true,
          assessmentConfig: true,
        },
      },
    },
  });
  if (
    !student ||
    !student.teacher.isActive ||
    student.nis !== payload.nis ||
    student.portalPinVersion !== payload.pv
  ) {
    return null;
  }
  return student;
}

export async function requireStudentApi() {
  const student = await getStudentSession();
  if (!student) {
    return {
      student: null,
      errorResponse: NextResponse.json(
        { error: "Sesi Portal Murid tidak valid atau telah berakhir. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }
  return { student, errorResponse: null };
}
