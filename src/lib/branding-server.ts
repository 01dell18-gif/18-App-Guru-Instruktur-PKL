import { prisma } from "./prisma";
import { DEFAULT_LETTERHEAD_URL, DEFAULT_LOGO_URL } from "./branding";
import { SYSTEM_SETTING_KEYS } from "./system-settings";

export interface ResolvedBranding {
  logoUrl: string;
  letterheadUrl: string;
}

/**
 * Resolusi branding efektif (terpusat pada Pengaturan Sistem Admin):
 * 1) `school_logo_url` & `school_letterhead_url` dari `SystemSetting` (diatur Admin)
 * 2) Nilai `teacherConfig` atau `AssessmentConfig` milik Admin aktif
 * 3) Default Google Drive resmi sekolah
 */
export async function resolveTeacherBranding(
  teacherConfig?: { logoUrl?: string | null; letterheadUrl?: string | null } | null
): Promise<ResolvedBranding> {
  const [sysRows, adminConfig] = await Promise.all([
    prisma.systemSetting.findMany({
      where: {
        key: {
          in: [
            SYSTEM_SETTING_KEYS.LOGO_URL,
            SYSTEM_SETTING_KEYS.LETTERHEAD_URL,
          ],
        },
      },
    }),
    prisma.assessmentConfig.findFirst({
      where: {
        teacher: { role: "ADMIN", isActive: true },
        OR: [{ logoUrl: { not: null } }, { letterheadUrl: { not: null } }],
      },
      orderBy: { updatedAt: "desc" },
      select: { logoUrl: true, letterheadUrl: true },
    }),
  ]);

  const sysMap = new Map(sysRows.map((r) => [r.key, r.value]));
  const sysLogo = sysMap.get(SYSTEM_SETTING_KEYS.LOGO_URL)?.trim();
  const sysKop = sysMap.get(SYSTEM_SETTING_KEYS.LETTERHEAD_URL)?.trim();

  return {
    logoUrl:
      sysLogo ||
      teacherConfig?.logoUrl?.trim() ||
      adminConfig?.logoUrl?.trim() ||
      DEFAULT_LOGO_URL,
    letterheadUrl:
      sysKop ||
      teacherConfig?.letterheadUrl?.trim() ||
      adminConfig?.letterheadUrl?.trim() ||
      DEFAULT_LETTERHEAD_URL,
  };
}

/** Branding global untuk halaman publik (Beranda, Login, Portal Murid). */
export async function getGlobalSchoolBranding(): Promise<ResolvedBranding> {
  return resolveTeacherBranding(null);
}
