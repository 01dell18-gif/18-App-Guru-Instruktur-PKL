import { NextResponse } from "next/server";
import { requireTeacherApi } from "@/lib/auth";
import { getAllStudentConsolidations } from "@/lib/consolidation";
import { formatDateShortId, getPlacementDateRange } from "@/lib/format";

function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '""';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const isAdmin = teacher.role === "ADMIN";
  const requestedTeacherId = new URL(req.url).searchParams.get("teacherId")?.trim();
  const scopeTeacherId = isAdmin
    ? requestedTeacherId && requestedTeacherId !== "ALL"
      ? requestedTeacherId
      : null
    : teacher.id;

  const consolidations = await getAllStudentConsolidations(scopeTeacherId);

  const header = [
    "No",
    "NIS",
    "Nama Murid",
    "Kelas",
    "Program Keahlian",
    "Konsentrasi Keahlian",
    "Lokasi DUDI (TRS)",
    "Periode PKL",
    "Mode Agregasi",
    "KKM",
    "Batas Tindak Lanjut",
    "Progres DUDI (%)",
    "Progres Guru (%)",
    "Status Kelengkapan",
    "Nilai Akhir",
    "Predikat",
    "Perlu Tindak Lanjut",
    "Sakit (S)",
    "Izin (I)",
    "Alpa (A)",
    "Deskripsi Capaian Kompetensi (e-Rapor)",
    "Catatan Guru Pembimbing",
    "Catatan Instruktur DUDI",
  ];

  const rows = consolidations.map((c, idx) => {
    const dudiNames = c.placements
      .map((p) =>
        c.isTrsRotation ? `[R${p.rotationOrder}] ${p.dudiName}` : p.dudiName
      )
      .join("; ");
    const range = getPlacementDateRange(c.placements);
    const periodText =
      range.startDate && range.endDate
        ? `${formatDateShortId(range.startDate)} s.d. ${formatDateShortId(
            range.endDate
          )}`
        : "-";
    const completionLabel = c.isFinalized
      ? "FINAL"
      : c.isComplete
        ? "LENGKAP_DRAF"
        : `SEMENTARA (${c.progress.overallAssessed}/${c.progress.overallTotal} TP)`;
    const combinedDesc = c.allRows
      .filter((r) => r.averageScore !== null)
      .map((r, i) => `${i + 1}) ${r.title}: ${r.finalDescription}`)
      .join(" | ");

    return [
      idx + 1,
      c.student.nis,
      c.student.name,
      c.student.className,
      c.student.programKeahlian,
      c.student.concentration,
      dudiNames || "-",
      periodText,
      c.config.aggregationMode,
      c.config.minPassingScore,
      c.config.followUpThreshold ?? c.config.minPassingScore,
      c.progress.instructorPercent,
      c.progress.teacherPercent,
      completionLabel,
      c.finalScore ?? "",
      c.finalEvaluation?.predicate ?? "Belum Dinilai",
      c.hasBelowPassingTp ? "YA" : "TIDAK",
      c.attendance.sickDays,
      c.attendance.permitDays,
      c.attendance.absentDays,
      combinedDesc,
      c.attendance.teacherFinalNote,
      c.attendance.instructorFinalNote,
    ]
      .map(csvCell)
      .join(",");
  });

  const csvContent =
    "\uFEFF" + [header.map(csvCell).join(","), ...rows].join("\r\n");
  const dateStamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="Rekap-Nilai-PKL-eRapor-${dateStamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
