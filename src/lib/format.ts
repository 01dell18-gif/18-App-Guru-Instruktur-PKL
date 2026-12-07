const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTHS_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export function formatDateId(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "—";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateShortId(
  dateInput: Date | string | null | undefined
): string {
  if (!dateInput) return "—";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.getDate()} ${MONTHS_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateTimeShortId(
  dateInput: Date | string | null | undefined
): string {
  if (!dateInput) return "—";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "—";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${d.getDate()} ${MONTHS_SHORT_ID[d.getMonth()]} ${d.getFullYear()} ${hh}:${mm}`;
}

export function toIsoDateInput(
  dateInput: Date | string | null | undefined
): string {
  if (!dateInput) return "";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

/** Returns chronological min(startDate) and max(endDate) regardless of rotationOrder */
export function getPlacementDateRange(
  placements: Array<{ startDate: string | Date; endDate: string | Date }>
): { startDate: string | null; endDate: string | null } {
  if (placements.length === 0) return { startDate: null, endDate: null };
  let minStart = Infinity;
  let maxEnd = -Infinity;
  for (const p of placements) {
    const s = new Date(p.startDate).getTime();
    const e = new Date(p.endDate).getTime();
    if (!Number.isNaN(s) && s < minStart) minStart = s;
    if (!Number.isNaN(e) && e > maxEnd) maxEnd = e;
  }
  return {
    startDate: Number.isFinite(minStart) ? new Date(minStart).toISOString() : null,
    endDate: Number.isFinite(maxEnd) ? new Date(maxEnd).toISOString() : null,
  };
}

export function buildWhatsAppMessage(params: {
  instructorName: string;
  dudiName: string;
  schoolName: string;
  teacherName: string;
  magicUrl: string;
  pinCode: string;
}): string {
  return [
    `Yth. Bapak/Ibu ${params.instructorName}`,
    `Instruktur PKL — ${params.dudiName}`,
    ``,
    `Berikut tautan akses penilaian PKL murid binaan ${params.schoolName} pada aplikasi *SIM-Nilai PKL SMK* (tanpa perlu membuat akun):`,
    ``,
    `Link Penilaian: ${params.magicUrl}`,
    `PIN Akses (6 digit): *${params.pinCode}*`,
    ``,
    `Mohon jaga kerahasiaan PIN tersebut. Terima kasih atas kerja sama dan bimbingannya.`,
    ``,
    `Hormat kami,`,
    `${params.teacherName}`,
    `Guru Pembimbing PKL`,
  ].join("\n");
}

export function buildWhatsAppHref(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  let normalized = digits;
  if (normalized.startsWith("0")) {
    normalized = "62" + normalized.slice(1);
  }
  const encoded = encodeURIComponent(message);
  return normalized
    ? `https://wa.me/${normalized}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
