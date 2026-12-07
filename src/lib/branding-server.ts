import { prisma } from "./prisma";
import { DEFAULT_LETTERHEAD_URL, DEFAULT_LOGO_URL } from "./branding";

export interface ResolvedBranding {
  logoUrl: string;
  letterheadUrl: string;
}

/**
 * Resolusi branding efektif:
 * 1) Nilai milik guru pemilik (jika diisi, termasuk sentinel "NONE")
 * 2) Nilai milik Admin sekolah (jika guru belum mengatur sendiri)
 * 3) Default Google Drive resmi sekolah
 */
export async function resolveTeacherBranding(
  teacherConfig?: { logoUrl?: string | null; letterheadUrl?: string | null } | null
): Promise<ResolvedBranding> {
  const ownLogo = teacherConfig?.logoUrl?.trim();
  const ownKop = teacherConfig?.letterheadUrl?.trim();

  if (ownLogo && ownKop) {
    return { logoUrl: ownLogo, letterheadUrl: ownKop };
  }

  const adminConfig = await prisma.assessmentConfig.findFirst({
    where: {
      teacher: { role: "ADMIN", isActive: true },
      OR: [{ logoUrl: { not: null } }, { letterheadUrl: { not: null } }],
    },
    orderBy: { updatedAt: "desc" },
    select: { logoUrl: true, letterheadUrl: true },
  });

  return {
    logoUrl: ownLogo || adminConfig?.logoUrl?.trim() || DEFAULT_LOGO_URL,
    letterheadUrl:
      ownKop || adminConfig?.letterheadUrl?.trim() || DEFAULT_LETTERHEAD_URL,
  };
}

/** Branding global untuk halaman publik (Beranda & Login). */
export async function getGlobalSchoolBranding(): Promise<ResolvedBranding> {
  return resolveTeacherBranding(null);
}
