import { CONCENTRATION_OPTIONS } from "./concentrations";

/**
 * Normalisasi kunci konsentrasi keahlian (identik dengan consolidation.ts).
 */
export function normalizeConcKey(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(
      /^layanan penunjang farmasi klinis dan komunitas$/,
      "layanan penunjang kefarmasian klinis dan komunitas"
    );
}

const CANONICAL_CONC_MAP = new Map<string, string>(
  CONCENTRATION_OPTIONS.map((c) => [normalizeConcKey(c.concentration), c.concentration])
);

/**
 * Pemetaan sektor/bidang usaha DUDI ke nama Konsentrasi Keahlian resmi.
 * Berguna ketika guru mengisi kolom "Konsentrasi/Bidang DUDI" dengan nama bidang usaha
 * seperti "Fotografi dan Videografi" atau "Percetakan" alih-alih "Desain Komunikasi Visual".
 */
export function inferCanonicalConcentrationFromText(
  raw: string | null | undefined
): string | null {
  const norm = normalizeConcKey(raw);
  if (!norm) return null;

  const exact = CANONICAL_CONC_MAP.get(norm);
  if (exact) return exact;

  if (
    /\b(dkv|fotografi|videografi|foto|video|percetakan|printing|grafis|desain komunikasi|branding|animasi|multimedia|studio kreatif)\b/.test(
      norm
    )
  ) {
    return "Desain Komunikasi Visual";
  }
  if (
    /\b(tkj|jaringan|networking|isp|fiber|ftth|mikrotik|cisco|it support|server|komputer dan jaringan)\b/.test(
      norm
    )
  ) {
    return "Teknik Komputer dan Jaringan";
  }
  if (
    /\b(tsm|sepeda motor|bengkel motor|otomotif motor|ahass|yamaha|honda motor)\b/.test(
      norm
    )
  ) {
    return "Teknik Sepeda Motor";
  }
  if (
    /\b(farmasi|kefarmasian|apotek|klinik farmasi|ifrs|obat|puskesmas|pbf)\b/.test(
      norm
    )
  ) {
    return "Layanan Penunjang Kefarmasian Klinis dan Komunitas";
  }
  if (/\b(perbankan|bank|bpr|bprs|lkm|koperasi simpan|lpd)\b/.test(norm)) {
    return "Layanan Perbankan";
  }
  if (/\b(akuntansi|akuntan|kap|kja|kkp|pembukuan|perpajakan|audit)\b/.test(norm)) {
    return "Akuntansi";
  }
  if (
    /\b(bisnis digital|digital marketing|e-commerce|ecommerce|marketplace|omnichannel|sosial media marketing)\b/.test(
      norm
    )
  ) {
    return "Bisnis Digital";
  }
  if (
    /\b(manajemen perkantoran|perkantoran|administrasi kantor|kesekretariatan|tata usaha|kearsipan)\b/.test(
      norm
    )
  ) {
    return "Manajemen Perkantoran";
  }

  return null;
}

export interface DudiMatchInput {
  id: string;
  teacherId: string;
  name: string;
  concentration: string | null | undefined;
}

export interface ObjectiveMatchInput {
  id: string;
  teacherId: string;
  dudiId: string | null;
  assessorRole: "INSTRUCTOR" | "TEACHER" | string;
  concentration: string | null | undefined;
}

/**
 * Mengumpulkan seluruh sinyal konsentrasi milik sebuah DUDI secara menyeluruh:
 * 1) kolom `dudi.concentration` + hasil pemetaan bidang usaha -> konsentrasi resmi,
 * 2) konsentrasi pada TP Instruktur DUDI yang terpasang di DUDI tersebut,
 * 3) konsentrasi murid yang ditempatkan di DUDI tersebut.
 */
export function collectDudiConcentrationKeys(
  dudi: DudiMatchInput,
  dudiInstructorObjectives: Array<{ concentration?: string | null }>,
  placedStudentConcentrations: Array<string | null | undefined> = []
): Set<string> {
  const keys = new Set<string>();
  const addSignal = (val: string | null | undefined) => {
    const k = normalizeConcKey(val);
    if (!k) return;
    keys.add(k);
    const canonical = inferCanonicalConcentrationFromText(val);
    if (canonical) keys.add(normalizeConcKey(canonical));
  };

  addSignal(dudi.concentration);
  for (const lo of dudiInstructorObjectives) addSignal(lo.concentration);
  for (const sc of placedStudentConcentrations) addSignal(sc);
  return keys;
}

/**
 * Menentukan nama Konsentrasi Keahlian resmi (untuk judul modul, cetak TP, & badge)
 * serta catatan bidang usaha bila `dudi.concentration` diisi bidang spesifik (mis. Fotografi).
 */
export function resolveDudiDisplayConcentration(
  dudi: DudiMatchInput,
  dudiInstructorObjectives: Array<{ concentration?: string | null }>,
  placedStudentConcentrations: Array<string | null | undefined> = []
): { concentration: string; sectorLabel: string } {
  const rawDudiConc = (dudi.concentration ?? "").trim();

  // Prioritas 1: Nama konsentrasi resmi dari murid yang ditempatkan atau TP Instruktur
  for (const sc of placedStudentConcentrations) {
    const canon = inferCanonicalConcentrationFromText(sc);
    if (canon) {
      return {
        concentration: canon,
        sectorLabel:
          rawDudiConc && normalizeConcKey(rawDudiConc) !== normalizeConcKey(canon)
            ? rawDudiConc
            : "",
      };
    }
  }
  for (const lo of dudiInstructorObjectives) {
    const canon = inferCanonicalConcentrationFromText(lo.concentration);
    if (canon) {
      return {
        concentration: canon,
        sectorLabel:
          rawDudiConc && normalizeConcKey(rawDudiConc) !== normalizeConcKey(canon)
            ? rawDudiConc
            : "",
      };
    }
  }

  // Prioritas 2: Pemetaan dari dudi.concentration itu sendiri
  const canonFromDudi = inferCanonicalConcentrationFromText(rawDudiConc);
  if (canonFromDudi) {
    return {
      concentration: canonFromDudi,
      sectorLabel:
        rawDudiConc &&
        normalizeConcKey(rawDudiConc) !== normalizeConcKey(canonFromDudi)
          ? rawDudiConc
          : "",
    };
  }

  // Prioritas 3: Nilai mentah (untuk jurusan kustom di luar 8 jurusan preset)
  const fallback =
    rawDudiConc ||
    dudiInstructorObjectives.find((lo) => lo.concentration?.trim())?.concentration?.trim() ||
    placedStudentConcentrations.find((s) => s?.trim())?.trim() ||
    "";
  return { concentration: fallback, sectorLabel: "" };
}

/**
 * Mengembalikan daftar TP Guru Pembimbing milik guru pemilik DUDI yang berlaku pada DUDI ini.
 */
export function matchTeacherObjectivesForDudi<T extends ObjectiveMatchInput>(
  dudi: DudiMatchInput,
  dudiInstructorObjectives: Array<{ concentration?: string | null }>,
  placedStudentConcentrations: Array<string | null | undefined>,
  allObjectivesPool: T[]
): T[] {
  const ownerTeacherTps = allObjectivesPool.filter(
    (o) =>
      o.teacherId === dudi.teacherId &&
      o.assessorRole === "TEACHER" &&
      (o.dudiId === dudi.id || o.dudiId === null)
  );

  const targetKeys = collectDudiConcentrationKeys(
    dudi,
    dudiInstructorObjectives,
    placedStudentConcentrations
  );

  const distinctTeacherConcs = new Set(
    ownerTeacherTps
      .map((x) => normalizeConcKey(x.concentration))
      .filter(Boolean)
  );

  return ownerTeacherTps.filter((lo) => {
    if (lo.dudiId === dudi.id) return true;
    const loKey = normalizeConcKey(lo.concentration);
    if (!loKey) return true;
    if (targetKeys.size === 0) {
      // Tidak ada sinyal jurusan di DUDI: cocokkan hanya bila semua TP guru tsb seragam 1 jurusan
      return distinctTeacherConcs.size <= 1;
    }
    if (targetKeys.has(loKey)) return true;
    const loCanonical = inferCanonicalConcentrationFromText(lo.concentration);
    if (loCanonical && targetKeys.has(normalizeConcKey(loCanonical))) {
      return true;
    }
    return false;
  });
}

/**
 * Mengembalikan semua DUDI milik guru yang memakai sebuah TP Guru Pembimbing.
 */
export function findMatchingDudisForTeacherObjective<D extends DudiMatchInput>(
  teacherObj: ObjectiveMatchInput,
  allDudis: D[],
  allObjectives: ObjectiveMatchInput[],
  dudiStudentConcsMap?: Map<string, string[]>
): D[] {
  if (teacherObj.assessorRole !== "TEACHER") return [];
  const ownerDudis = allDudis.filter((d) => d.teacherId === teacherObj.teacherId);
  if (teacherObj.dudiId) {
    return ownerDudis.filter((d) => d.id === teacherObj.dudiId);
  }
  return ownerDudis.filter((d) => {
    const instObjs = allObjectives.filter(
      (o) => o.dudiId === d.id && o.assessorRole === "INSTRUCTOR"
    );
    const stuConcs = dudiStudentConcsMap?.get(d.id) ?? [];
    const matched = matchTeacherObjectivesForDudi(
      d,
      instObjs,
      stuConcs,
      [teacherObj]
    );
    return matched.length > 0;
  });
}
