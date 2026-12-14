import { prisma } from "./prisma";
import {
  DEFAULT_LETTERHEAD_URL,
  DEFAULT_LOGO_URL,
  sanitizeStoredBrandingUrl,
} from "./branding";
import { normalizePortalBaseUrl } from "./portal-url";

export const SYSTEM_SETTING_KEYS = {
  SCHOOL_NAME: "school_name",
  SCHOOL_ADDRESS: "school_address",
  SCHOOL_CITY: "school_city",
  ACADEMIC_YEAR: "school_academic_year",
  LOGO_URL: "school_logo_url",
  LETTERHEAD_URL: "school_letterhead_url",
  HEADMASTER_NAME: "school_headmaster_name",
  HEADMASTER_NIP: "school_headmaster_nip",
  AUDIT_MAX_COUNT: "audit_log_max_count",
  STUDENT_PORTAL_ENABLED: "student_portal_enabled",
  STUDENT_PORTAL_SHOW_INTERIM: "student_portal_show_interim_score",
  PORTAL_BASE_URL: "portal_base_url",
  DEFAULT_KKM: "school_kkm_min_passing",
  DEFAULT_FOLLOWUP: "school_kkm_followup_threshold",
  DEFAULT_PREDICATE_MODE: "school_kkm_predicate_mode",
  DEFAULT_AGGREGATION_MODE: "school_kkm_aggregation_mode",
  DEFAULT_ROUNDING_MODE: "school_kkm_rounding_mode",
} as const;

export interface GlobalSystemSettings {
  schoolName: string;
  schoolAddress: string;
  cityName: string;
  academicYear: string;
  logoUrl: string;
  letterheadUrl: string;
  headmasterName: string;
  headmasterNip: string;
  auditLogMaxCount: number;
  studentPortalEnabled: boolean;
  studentPortalShowInterimScore: boolean;
  portalBaseUrl: string;
  defaultKkm: {
    minPassingScore: number;
    followUpThreshold: number | null;
    predicateMode: "KOMPETEN_BK" | "PREDIKAT_4_LEVEL";
    aggregationMode: "AVERAGE" | "WEIGHTED";
    roundingMode: "ONE_DECIMAL" | "INTEGER";
  };
}

export async function getGlobalSystemSettings(): Promise<GlobalSystemSettings> {
  const [rows, adminUser] = await Promise.all([
    prisma.systemSetting.findMany({
      where: {
        key: { in: Object.values(SYSTEM_SETTING_KEYS) },
      },
    }),
    prisma.teacher.findFirst({
      where: { role: "ADMIN", isActive: true },
      orderBy: { createdAt: "asc" },
      include: { assessmentConfig: true },
    }),
  ]);

  const map = new Map(rows.map((r) => [r.key, r.value]));
  const adminCfg = adminUser?.assessmentConfig;

  const rawMaxAudit = Number(map.get(SYSTEM_SETTING_KEYS.AUDIT_MAX_COUNT));
  const auditLogMaxCount =
    Number.isFinite(rawMaxAudit) && rawMaxAudit >= 10 && rawMaxAudit <= 500
      ? Math.round(rawMaxAudit)
      : 50;

  const portalEnabledRaw = map.get(SYSTEM_SETTING_KEYS.STUDENT_PORTAL_ENABLED);
  const studentPortalEnabled =
    portalEnabledRaw === undefined ? true : portalEnabledRaw === "true";

  const showInterimRaw = map.get(
    SYSTEM_SETTING_KEYS.STUDENT_PORTAL_SHOW_INTERIM
  );
  const studentPortalShowInterimScore = showInterimRaw === "true";

  const rawLogo =
    map.get(SYSTEM_SETTING_KEYS.LOGO_URL)?.trim() ||
    adminCfg?.logoUrl?.trim() ||
    DEFAULT_LOGO_URL;
  const rawKop =
    map.get(SYSTEM_SETTING_KEYS.LETTERHEAD_URL)?.trim() ||
    adminCfg?.letterheadUrl?.trim() ||
    DEFAULT_LETTERHEAD_URL;

  const kkmRaw = Number(map.get(SYSTEM_SETTING_KEYS.DEFAULT_KKM));
  const minPassingScore =
    Number.isFinite(kkmRaw) && kkmRaw >= 1 && kkmRaw <= 100
      ? kkmRaw
      : adminCfg?.minPassingScore ?? 70;

  const tlStr = map.get(SYSTEM_SETTING_KEYS.DEFAULT_FOLLOWUP);
  const tlRaw = tlStr !== undefined && tlStr !== "" ? Number(tlStr) : NaN;
  const followUpThreshold = Number.isFinite(tlRaw)
    ? tlRaw
    : adminCfg?.followUpThreshold ?? null;

  const rawPred = map.get(SYSTEM_SETTING_KEYS.DEFAULT_PREDICATE_MODE);
  const predicateMode =
    rawPred === "PREDIKAT_4_LEVEL" ||
    (!rawPred && adminCfg?.predicateMode === "PREDIKAT_4_LEVEL")
      ? "PREDIKAT_4_LEVEL"
      : "KOMPETEN_BK";

  const rawAgg = map.get(SYSTEM_SETTING_KEYS.DEFAULT_AGGREGATION_MODE);
  const aggregationMode =
    rawAgg === "WEIGHTED" || (!rawAgg && adminCfg?.aggregationMode === "WEIGHTED")
      ? "WEIGHTED"
      : "AVERAGE";

  const rawRound = map.get(SYSTEM_SETTING_KEYS.DEFAULT_ROUNDING_MODE);
  const roundingMode =
    rawRound === "INTEGER" || (!rawRound && adminCfg?.roundingMode === "INTEGER")
      ? "INTEGER"
      : "ONE_DECIMAL";

  return {
    schoolName:
      map.get(SYSTEM_SETTING_KEYS.SCHOOL_NAME)?.trim() ||
      adminUser?.schoolName ||
      "SMK Negeri 1 Klungkung",
    schoolAddress:
      map.get(SYSTEM_SETTING_KEYS.SCHOOL_ADDRESS) ??
      adminUser?.schoolAddress ??
      "",
    cityName:
      map.get(SYSTEM_SETTING_KEYS.SCHOOL_CITY)?.trim() ||
      adminCfg?.cityName ||
      "Klungkung",
    academicYear:
      map.get(SYSTEM_SETTING_KEYS.ACADEMIC_YEAR)?.trim() ||
      adminCfg?.academicYear ||
      "2026/2027",
    logoUrl: rawLogo,
    letterheadUrl: rawKop,
    headmasterName: map.get(SYSTEM_SETTING_KEYS.HEADMASTER_NAME)?.trim() || "",
    headmasterNip: map.get(SYSTEM_SETTING_KEYS.HEADMASTER_NIP)?.trim() || "",
    auditLogMaxCount,
    studentPortalEnabled,
    studentPortalShowInterimScore,
    portalBaseUrl: normalizePortalBaseUrl(
      map.get(SYSTEM_SETTING_KEYS.PORTAL_BASE_URL)
    ),
    defaultKkm: {
      minPassingScore,
      followUpThreshold,
      predicateMode,
      aggregationMode,
      roundingMode,
    },
  };
}

export async function updateGlobalSystemSettings(input: {
  schoolName?: string;
  schoolAddress?: string;
  cityName?: string;
  academicYear?: string;
  logoUrl?: string | null;
  letterheadUrl?: string | null;
  headmasterName?: string;
  headmasterNip?: string;
  auditLogMaxCount?: number;
  studentPortalEnabled?: boolean;
  studentPortalShowInterimScore?: boolean;
  portalBaseUrl?: string;
}): Promise<GlobalSystemSettings> {
  const pairs: Array<[string, string]> = [];
  if (input.schoolName !== undefined) {
    pairs.push([SYSTEM_SETTING_KEYS.SCHOOL_NAME, input.schoolName.trim()]);
  }
  if (input.schoolAddress !== undefined) {
    pairs.push([SYSTEM_SETTING_KEYS.SCHOOL_ADDRESS, input.schoolAddress.trim()]);
  }
  if (input.cityName !== undefined) {
    pairs.push([SYSTEM_SETTING_KEYS.SCHOOL_CITY, input.cityName.trim()]);
  }
  if (input.academicYear !== undefined) {
    pairs.push([SYSTEM_SETTING_KEYS.ACADEMIC_YEAR, input.academicYear.trim()]);
  }
  if (input.logoUrl !== undefined) {
    const cleanLogo = sanitizeStoredBrandingUrl(input.logoUrl);
    pairs.push([
      SYSTEM_SETTING_KEYS.LOGO_URL,
      cleanLogo === null || cleanLogo === undefined ? DEFAULT_LOGO_URL : cleanLogo,
    ]);
  }
  if (input.letterheadUrl !== undefined) {
    const cleanKop = sanitizeStoredBrandingUrl(input.letterheadUrl);
    pairs.push([
      SYSTEM_SETTING_KEYS.LETTERHEAD_URL,
      cleanKop === null || cleanKop === undefined
        ? DEFAULT_LETTERHEAD_URL
        : cleanKop,
    ]);
  }
  if (input.headmasterName !== undefined) {
    pairs.push([
      SYSTEM_SETTING_KEYS.HEADMASTER_NAME,
      input.headmasterName.trim(),
    ]);
  }
  if (input.headmasterNip !== undefined) {
    pairs.push([SYSTEM_SETTING_KEYS.HEADMASTER_NIP, input.headmasterNip.trim()]);
  }
  if (input.auditLogMaxCount !== undefined) {
    const clamped = Math.max(
      10,
      Math.min(500, Math.round(input.auditLogMaxCount))
    );
    pairs.push([SYSTEM_SETTING_KEYS.AUDIT_MAX_COUNT, String(clamped)]);
  }
  if (input.studentPortalEnabled !== undefined) {
    pairs.push([
      SYSTEM_SETTING_KEYS.STUDENT_PORTAL_ENABLED,
      input.studentPortalEnabled ? "true" : "false",
    ]);
  }
  if (input.studentPortalShowInterimScore !== undefined) {
    pairs.push([
      SYSTEM_SETTING_KEYS.STUDENT_PORTAL_SHOW_INTERIM,
      input.studentPortalShowInterimScore ? "true" : "false",
    ]);
  }
  if (input.portalBaseUrl !== undefined) {
    pairs.push([
      SYSTEM_SETTING_KEYS.PORTAL_BASE_URL,
      normalizePortalBaseUrl(input.portalBaseUrl),
    ]);
  }

  await prisma.$transaction(async (tx) => {
    for (const [key, value] of pairs) {
      await tx.systemSetting.upsert({
        where: { key },
        create: { key, value },
        update: { value },
      });
    }

    // Sinkronkan identitas sekolah global ke semua akun Teacher agar PDF, Word & Konsolidasi selalu seragam
    if (
      input.schoolName !== undefined ||
      input.schoolAddress !== undefined
    ) {
      await tx.teacher.updateMany({
        data: {
          ...(input.schoolName !== undefined
            ? { schoolName: input.schoolName.trim() }
            : {}),
          ...(input.schoolAddress !== undefined
            ? { schoolAddress: input.schoolAddress.trim() }
            : {}),
        },
      });
    }

    // Sinkronkan Kota, Tahun Ajaran, Logo & Kop Surat ke seluruh AssessmentConfig yang sudah ada
    const cfgUpdate: Record<string, unknown> = {};
    if (input.cityName !== undefined) cfgUpdate.cityName = input.cityName.trim();
    if (input.academicYear !== undefined) {
      cfgUpdate.academicYear = input.academicYear.trim();
    }
    if (input.logoUrl !== undefined) {
      cfgUpdate.logoUrl = sanitizeStoredBrandingUrl(input.logoUrl) ?? null;
    }
    if (input.letterheadUrl !== undefined) {
      cfgUpdate.letterheadUrl =
        sanitizeStoredBrandingUrl(input.letterheadUrl) ?? null;
    }

    if (Object.keys(cfgUpdate).length > 0) {
      await tx.assessmentConfig.updateMany({
        data: cfgUpdate,
      });
    }
  });

  // Bila batas auditLogMaxCount diturunkan, langsung pangkas log lama yang berlebih
  if (input.auditLogMaxCount !== undefined) {
    await pruneAuditLogs(
      Math.max(10, Math.min(500, Math.round(input.auditLogMaxCount)))
    );
  }

  return getGlobalSystemSettings();
}

export async function getAuditLogMaxCount(): Promise<number> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: SYSTEM_SETTING_KEYS.AUDIT_MAX_COUNT },
    select: { value: true },
  });
  const n = Number(row?.value);
  if (Number.isFinite(n) && n >= 10 && n <= 500) return Math.round(n);
  return 50;
}

export async function pruneAuditLogs(explicitMax?: number): Promise<number> {
  const maxLogs = explicitMax ?? (await getAuditLogMaxCount());
  const total = await prisma.auditLog.count();
  if (total <= maxLogs) return 0;

  const overflow = await prisma.auditLog.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: maxLogs,
    select: { id: true },
  });
  if (overflow.length === 0) return 0;

  const deleted = await prisma.auditLog.deleteMany({
    where: { id: { in: overflow.map((x) => x.id) } },
  });
  return deleted.count;
}
