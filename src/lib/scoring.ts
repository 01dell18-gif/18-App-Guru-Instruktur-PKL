export type PredicateMode = "KOMPETEN_BK" | "PREDIKAT_4_LEVEL";
export type AggregationMode = "AVERAGE" | "WEIGHTED";
export type RoundingMode = "ONE_DECIMAL" | "INTEGER";
export type AssessorRole = "INSTRUCTOR" | "TEACHER";

export interface ScoringConfig {
  minPassingScore: number;
  followUpThreshold: number | null; // Optional separate threshold (e.g. 75 per PDF Hal. 192)
  predicateMode: PredicateMode;
  aggregationMode: AggregationMode;
  roundingMode: RoundingMode;
}

export const DEFAULT_SCORING_CONFIG: ScoringConfig = {
  minPassingScore: 70,
  followUpThreshold: null,
  predicateMode: "KOMPETEN_BK",
  aggregationMode: "AVERAGE",
  roundingMode: "ONE_DECIMAL",
};

export function getEffectiveFollowUpThreshold(
  config: Pick<ScoringConfig, "minPassingScore" | "followUpThreshold">
): number {
  if (
    typeof config.followUpThreshold === "number" &&
    Number.isFinite(config.followUpThreshold) &&
    config.followUpThreshold >= 1 &&
    config.followUpThreshold <= 100
  ) {
    return config.followUpThreshold;
  }
  return config.minPassingScore;
}

export function normalizeScoringConfig(
  raw?: {
    minPassingScore: number;
    followUpThreshold?: number | null;
    predicateMode: string;
    aggregationMode: string;
    roundingMode?: string;
  } | null
): ScoringConfig {
  if (!raw) return DEFAULT_SCORING_CONFIG;
  const kkm =
    Number.isFinite(raw.minPassingScore) &&
    raw.minPassingScore >= 1 &&
    raw.minPassingScore <= 100
      ? raw.minPassingScore
      : 70;
  const rawFollowUp =
    typeof raw.followUpThreshold === "number" &&
    Number.isFinite(raw.followUpThreshold) &&
    raw.followUpThreshold >= 1 &&
    raw.followUpThreshold <= 100
      ? raw.followUpThreshold
      : null;

  return {
    minPassingScore: kkm,
    followUpThreshold: rawFollowUp,
    predicateMode:
      raw.predicateMode === "PREDIKAT_4_LEVEL"
        ? "PREDIKAT_4_LEVEL"
        : "KOMPETEN_BK",
    aggregationMode:
      raw.aggregationMode === "WEIGHTED" ? "WEIGHTED" : "AVERAGE",
    roundingMode: raw.roundingMode === "INTEGER" ? "INTEGER" : "ONE_DECIMAL",
  };
}

export function roundScore(
  value: number,
  roundingMode: RoundingMode = "ONE_DECIMAL"
): number {
  if (!Number.isFinite(value)) return 0;
  const clamped = Math.max(0, Math.min(100, value));
  if (roundingMode === "INTEGER") {
    return Math.round(clamped);
  }
  return Math.round(clamped * 10) / 10;
}

export function formatScoreDisplay(
  score: number | null | undefined,
  roundingMode: RoundingMode = "ONE_DECIMAL"
): string {
  if (score === null || score === undefined || !Number.isFinite(score)) {
    return "—";
  }
  const rounded = roundScore(score, roundingMode);
  if (roundingMode === "INTEGER" || Number.isInteger(rounded)) {
    return String(Math.round(rounded));
  }
  return rounded.toFixed(1).replace(".", ",");
}

/** Exact unrounded score in [0..100] to avoid double-rounding drift */
export function calculateTaskScoreRaw(values: number[]): number {
  if (values.length === 0) return 0;
  const passed = values.reduce((acc, v) => acc + (v === 1 ? 1 : 0), 0);
  return (passed / values.length) * 100;
}

export function calculateTaskScore(
  values: number[],
  roundingMode: RoundingMode = "ONE_DECIMAL"
): number {
  return roundScore(calculateTaskScoreRaw(values), roundingMode);
}

export function calculateAverageRaw(scores: number[]): number | null {
  if (scores.length === 0) return null;
  return scores.reduce((acc, s) => acc + s, 0) / scores.length;
}

export function calculateAverage(
  scores: number[],
  roundingMode: RoundingMode = "ONE_DECIMAL"
): number | null {
  const raw = calculateAverageRaw(scores);
  return raw === null ? null : roundScore(raw, roundingMode);
}

export function calculateFinalAggregate(
  items: Array<{ score: number; weight: number }>,
  config: ScoringConfig
): number | null {
  if (items.length === 0) return null;
  if (config.aggregationMode === "WEIGHTED") {
    const totalWeight = items.reduce(
      (acc, item) => acc + (item.weight > 0 ? item.weight : 0),
      0
    );
    if (totalWeight <= 0) {
      return calculateAverage(
        items.map((i) => i.score),
        config.roundingMode
      );
    }
    const weightedSum = items.reduce(
      (acc, item) => acc + item.score * (item.weight > 0 ? item.weight : 0),
      0
    );
    return roundScore(weightedSum / totalWeight, config.roundingMode);
  }
  return calculateAverage(
    items.map((i) => i.score),
    config.roundingMode
  );
}

export interface PredicateEvaluation {
  predicate: string;
  isCompetent: boolean;
  needsFollowUp: boolean;
  followUpThreshold: number;
  bandLabel: string;
  bandDescription: string;
  severity: "emerald" | "teal" | "amber" | "red";
}

export function evaluatePredicate(
  score: number,
  config: Pick<
    ScoringConfig,
    "minPassingScore" | "followUpThreshold" | "predicateMode"
  >
): PredicateEvaluation {
  const kkm = config.minPassingScore;
  const followUpLimit = getEffectiveFollowUpThreshold(config);
  const isCompetent = score >= kkm;
  const needsFollowUp = score < followUpLimit;

  if (!isCompetent) {
    return {
      predicate:
        config.predicateMode === "PREDIKAT_4_LEVEL"
          ? "Perlu Bimbingan"
          : "Belum Kompeten",
      isCompetent: false,
      needsFollowUp: true,
      followUpThreshold: followUpLimit,
      bandLabel: `< ${kkm}`,
      bandDescription:
        "Belum mencapai batas ketuntasan minimal indikator unjuk kerja",
      severity: "red",
    };
  }

  if (score >= 91) {
    return {
      predicate:
        config.predicateMode === "PREDIKAT_4_LEVEL"
          ? "Sangat Baik"
          : "Kompeten",
      isCompetent: true,
      needsFollowUp,
      followUpThreshold: followUpLimit,
      bandLabel: `${Math.max(91, kkm)} – 100`,
      bandDescription:
        "Memenuhi kriteria unjuk kerja sangat tinggi dengan mutu hasil kerja optimal",
      severity: needsFollowUp ? "amber" : "emerald",
    };
  }

  if (score >= 81) {
    return {
      predicate:
        config.predicateMode === "PREDIKAT_4_LEVEL" ? "Baik" : "Kompeten",
      isCompetent: true,
      needsFollowUp,
      followUpThreshold: followUpLimit,
      bandLabel: `${Math.max(81, kkm)} – 90`,
      bandDescription:
        "Memenuhi mayoritas tinggi indikator unjuk kerja tanpa pengulangan berarti",
      severity: needsFollowUp ? "amber" : "teal",
    };
  }

  return {
    predicate:
      config.predicateMode === "PREDIKAT_4_LEVEL" ? "Cukup" : "Kompeten",
    isCompetent: true,
    needsFollowUp,
    followUpThreshold: followUpLimit,
    bandLabel: `${kkm} – 80`,
    bandDescription:
      "Mencapai batas minimal ketuntasan; sebagian indikator masih memerlukan pengulangan/pemantapan",
    severity: "amber",
  };
}

export function generateDefaultFollowUp(
  score: number,
  config: Pick<ScoringConfig, "minPassingScore" | "followUpThreshold">,
  tpDefaultFollowUp?: string | null,
  assessorRole: AssessorRole = "INSTRUCTOR"
): string {
  const followUpLimit = getEffectiveFollowUpThreshold(config);
  if (score < followUpLimit) {
    if (tpDefaultFollowUp && tpDefaultFollowUp.trim().length > 0) {
      return tpDefaultFollowUp.trim();
    }
    if (assessorRole === "TEACHER") {
      return "Perlu tindak lanjut: diberikan penguatan karakter, pembimbingan penyusunan logbook/laporan, atau pengulangan presentasi hingga memenuhi standar ketuntasan.";
    }
    return "Perlu tindak lanjut: mendapat pendampingan intensif dari guru pembimbing PKL dan instruktur dunia kerja, serta wajib mengulang praktik pada indikator yang belum dikuasai.";
  }

  if (score >= 91) {
    return "Diberikan penguatan dan penugasan yang lebih kompleks secara lebih mandiri dengan supervisi.";
  }

  if (score >= 81) {
    return "Kompetensi tercapai dengan baik; pertahankan ketelitian dan konsistensi standar kerja.";
  }

  return "Mendapatkan pendampingan ringan untuk memantapkan indikator yang masih memerlukan pengulangan.";
}

const PRESERVED_PREFIXES = [
  "APD",
  "K3",
  "SOP",
  "FEFO",
  "FIFO",
  "5R",
  "PKB",
  "B3",
];

function formatCategoryName(raw: string): string {
  const cleaned = raw.trim();
  const isAcronym = PRESERVED_PREFIXES.some((p) => cleaned.startsWith(p));
  return isAcronym ? cleaned : cleaned.charAt(0).toLowerCase() + cleaned.slice(1);
}

export function cleanIndicatorPhrase(raw: string): string {
  let text = raw.trim().replace(/\.+$/, "").replace(/\s+/g, " ");
  text = text.replace(/^([^:]{3,30}):\s*/i, (match, label: string) => {
    if (label.split(" ").length <= 3) return "";
    return match;
  });
  text = text.replace(/^(murid\s+dapat|murid\s+mampu|murid|mampu)\s+/i, "");
  text = text.trim();
  if (!text) return raw.trim();

  const startsWithAcronym = PRESERVED_PREFIXES.some(
    (prefix) =>
      text.startsWith(prefix + " ") ||
      text.startsWith(prefix + "/") ||
      text === prefix
  );
  if (!startsWithAcronym) {
    text = text.charAt(0).toLowerCase() + text.slice(1);
  }
  return text;
}

function joinIndonesianList(parts: string[]): string {
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} serta ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, serta ${parts[parts.length - 1]}`;
}

function summarizeExplicitItems(
  items: Array<{ description: string }>,
  maxExplicit: number
): string {
  if (items.length === 0) return "";
  if (items.length <= maxExplicit) {
    return joinIndonesianList(items.map((i) => cleanIndicatorPhrase(i.description)));
  }
  const head = items
    .slice(0, maxExplicit)
    .map((i) => cleanIndicatorPhrase(i.description));
  const remaining = items.length - maxExplicit;
  return `${head.join(", ")}, serta ${remaining} indikator lainnya`;
}

/**
 * Generates non-contradictory auto-description following Panduan 2026 Hal. 98.
 * Only summarizes a category as mastered when ALL indicators in that category scored 1;
 * partially-mastered categories are explicitly labeled "sebagian aspek [kategori]" so the
 * sentence never contradicts failed indicators listed right after it.
 */
export function generateAutoDescription(
  latestDetails: Array<{
    value: number;
    description: string;
    category?: string | null;
  }>
): string {
  if (latestDetails.length === 0) {
    return "Belum dilakukan penilaian.";
  }

  const passed = latestDetails.filter((d) => d.value === 1);
  const failed = latestDetails.filter((d) => d.value === 0);

  if (failed.length === 0) {
    const categories = Array.from(
      new Set(
        passed
          .map((p) => p.category?.trim())
          .filter((c): c is string => Boolean(c && c.length > 0))
      )
    );
    const summary =
      passed.length > 4 && categories.length >= 2 && categories.length <= 8
        ? joinIndonesianList(categories.map(formatCategoryName))
        : summarizeExplicitItems(passed, 4);
    return `Murid telah menguasai seluruh kompetensi sesuai harapan secara penuh, mencakup ${summary}.`;
  }

  if (passed.length === 0) {
    const summary = summarizeExplicitItems(failed, 5);
    return `Murid belum menguasai kriteria ketercapaian pada penugasan terakhir dan perlu pendampingan intensif dalam hal ${summary}.`;
  }

  // Group by category to detect fully vs partially mastered categories
  let passedSummary: string;
  if (passed.length <= 4) {
    passedSummary = summarizeExplicitItems(passed, 4);
  } else {
    const catStats = new Map<
      string,
      { passed: number; total: number; items: typeof passed }
    >();
    for (const d of latestDetails) {
      const cat = d.category?.trim();
      if (!cat) continue;
      const cur = catStats.get(cat) ?? { passed: 0, total: 0, items: [] };
      cur.total++;
      if (d.value === 1) {
        cur.passed++;
        cur.items.push(d);
      }
      catStats.set(cat, cur);
    }

    const fullCats: string[] = [];
    const partialCats: string[] = [];
    for (const [cat, st] of catStats.entries()) {
      if (st.passed === st.total && st.total > 0) {
        fullCats.push(formatCategoryName(cat));
      } else if (st.passed > 0) {
        partialCats.push(`sebagian aspek ${formatCategoryName(cat)}`);
      }
    }

    const combined = [...fullCats, ...partialCats];
    if (combined.length >= 2 && combined.length <= 8) {
      passedSummary = joinIndonesianList(combined);
    } else {
      passedSummary = summarizeExplicitItems(passed, 4);
    }
  }

  const failedSummary = summarizeExplicitItems(failed, 5);
  return `Murid sudah menguasai kompetensi sesuai harapan dalam ${passedSummary}, namun masih perlu ditingkatkan dalam hal ${failedSummary}.`;
}
