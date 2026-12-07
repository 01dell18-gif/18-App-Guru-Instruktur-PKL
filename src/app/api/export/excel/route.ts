import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { requireTeacherApi } from "@/lib/auth";
import { getAllStudentConsolidations } from "@/lib/consolidation";
import { formatDateShortId, getPlacementDateRange } from "@/lib/format";

function safeCellText(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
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

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SIM-Nilai PKL SMK";
  workbook.created = new Date();

  const summarySheet = workbook.addWorksheet("Rekap e-Rapor PKL", {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  summarySheet.mergeCells("A1:S1");
  summarySheet.getCell("A1").value =
    `REKAP NILAI AKHIR PKL SMK — ${teacher.schoolName}`;
  summarySheet.getCell("A1").font = {
    bold: true,
    size: 13,
    color: { argb: "FF0F3D3E" },
  };
  summarySheet.getCell("A2").value = isAdmin && !scopeTeacherId
    ? `Cakupan: Seluruh Guru Pembimbing (Diekspor oleh Admin: ${teacher.name})`
    : `Guru Pembimbing: ${consolidations[0]?.teacher.name ?? teacher.name} (NIP: ${consolidations[0]?.teacher.nip || teacher.nip || "-"})`;
  summarySheet.getCell("A2").font = {
    italic: true,
    size: 10,
    color: { argb: "FF475569" },
  };

  const headers = [
    "No",
    "NIS",
    "Nama Murid",
    "Kelas",
    "Konsentrasi Keahlian",
    "Lokasi DUDI (TRS)",
    "Periode PKL",
    "Progres DUDI (%)",
    "Progres Guru (%)",
    "Status Kelengkapan",
    "Nilai Akhir",
    "Predikat",
    "Status Tindak Lanjut",
    "Sakit (S)",
    "Izin (I)",
    "Alpa (A)",
    "Ringkasan Deskripsi e-Rapor",
    "Catatan Guru",
    "Catatan Instruktur DUDI",
  ];

  const headerRow = summarySheet.getRow(4);
  headerRow.values = headers;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0F3D3E" },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: "center",
      wrapText: true,
    };
    cell.border = {
      top: { style: "thin" },
      bottom: { style: "thin" },
      left: { style: "thin" },
      right: { style: "thin" },
    };
  });
  headerRow.height = 28;

  consolidations.forEach((c, idx) => {
    const dudiNames = c.placements
      .map((p) =>
        c.isTrsRotation ? `[R${p.rotationOrder}] ${p.dudiName}` : p.dudiName
      )
      .join(" | ");
    const range = getPlacementDateRange(c.placements);
    const periodText =
      range.startDate && range.endDate
        ? `${formatDateShortId(range.startDate)} s.d. ${formatDateShortId(
            range.endDate
          )}`
        : "-";
    const completionLabel = c.isFinalized
      ? "Final (Terkunci)"
      : c.isComplete
        ? "Lengkap (Draf)"
        : `Sementara (${c.progress.overallAssessed}/${c.progress.overallTotal} TP)`;
    const combinedDesc = c.allRows
      .filter((r) => r.averageScore !== null)
      .map((r, rIdx) => `${rIdx + 1}. ${r.title}: ${r.finalDescription}`)
      .join("\n");

    const row = summarySheet.addRow([
      idx + 1,
      safeCellText(c.student.nis),
      safeCellText(c.student.name),
      safeCellText(c.student.className),
      safeCellText(c.student.concentration),
      safeCellText(dudiNames || "-"),
      safeCellText(periodText),
      c.progress.instructorPercent,
      c.progress.teacherPercent,
      completionLabel,
      c.finalScore ?? "-",
      c.finalEvaluation?.predicate ?? "Belum Dinilai",
      c.hasBelowPassingTp
        ? "PERLU TINDAK LANJUT"
        : c.isComplete
          ? "Tuntas"
          : "Belum Lengkap",
      c.attendance.sickDays,
      c.attendance.permitDays,
      c.attendance.absentDays,
      safeCellText(combinedDesc || "Belum ada deskripsi"),
      safeCellText(c.attendance.teacherFinalNote || "-"),
      safeCellText(c.attendance.instructorFinalNote || "-"),
    ]);

    row.eachCell((cell, colNumber) => {
      cell.alignment = {
        vertical: "top",
        horizontal: [1, 8, 9, 10, 11, 12, 13, 14, 15, 16].includes(colNumber)
          ? "center"
          : "left",
        wrapText: true,
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FFCBD5E1" } },
        bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
        left: { style: "thin", color: { argb: "FFCBD5E1" } },
        right: { style: "thin", color: { argb: "FFCBD5E1" } },
      };
      if (colNumber === 13 && c.hasBelowPassingTp) {
        cell.font = { bold: true, color: { argb: "FFB91C1C" } };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFFEE2E2" },
        };
      }
      if (colNumber === 10 && !c.isComplete) {
        cell.font = { italic: true, color: { argb: "FFB45309" } };
      }
    });
  });

  summarySheet.columns = [
    { width: 5 },
    { width: 13 },
    { width: 24 },
    { width: 15 },
    { width: 28 },
    { width: 32 },
    { width: 22 },
    { width: 12 },
    { width: 12 },
    { width: 19 },
    { width: 11 },
    { width: 17 },
    { width: 20 },
    { width: 9 },
    { width: 9 },
    { width: 9 },
    { width: 52 },
    { width: 30 },
    { width: 32 },
  ];

  const detailSheet = workbook.addWorksheet("Rincian Per TP", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const detailHeader = detailSheet.addRow([
    "NIS",
    "Nama Murid",
    "Kelas",
    "Penilai",
    "Lokasi DUDI / Rotasi",
    "Tujuan Pembelajaran",
    "Bobot",
    "Rincian Skor Tugas 1..n",
    "Rerata TP",
    "Predikat TP",
    "Deskripsi Final (Hal. 98)",
    "Saran Tindak Lanjut",
  ]);
  detailHeader.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF115E59" },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: "center",
      wrapText: true,
    };
  });
  detailHeader.height = 25;

  for (const c of consolidations) {
    for (const r of c.allRows) {
      const taskSummary =
        r.tasks.length > 0
          ? r.tasks
              .map(
                (t) =>
                  `T${t.taskNumber}: ${t.score} (${t.passedCount}/${t.totalIndicators})`
              )
              .join(" | ")
          : "-";
      const row = detailSheet.addRow([
        safeCellText(c.student.nis),
        safeCellText(c.student.name),
        safeCellText(c.student.className),
        r.assessorRole === "INSTRUCTOR" ? "Instruktur DUDI" : "Guru Pembimbing",
        safeCellText(
          r.dudiName
            ? c.isTrsRotation && r.rotationOrder
              ? `Rotasi ${r.rotationOrder} - ${r.dudiName}`
              : r.dudiName
            : "Sekolah (Monitoring/Presentasi)"
        ),
        safeCellText(r.title),
        r.weight,
        safeCellText(taskSummary),
        r.averageScore ?? "-",
        r.evaluation?.predicate ?? "Belum Dinilai",
        safeCellText(r.finalDescription),
        safeCellText(r.defaultFollowUp || "-"),
      ]);
      row.eachCell((cell, colNumber) => {
        cell.alignment = {
          vertical: "top",
          horizontal: [7, 9, 10].includes(colNumber) ? "center" : "left",
          wrapText: true,
        };
        if (colNumber === 10 && r.evaluation?.needsFollowUp) {
          cell.font = { bold: true, color: { argb: "FFB91C1C" } };
        }
      });
    }
  }

  detailSheet.columns = [
    { width: 13 },
    { width: 22 },
    { width: 14 },
    { width: 16 },
    { width: 28 },
    { width: 38 },
    { width: 8 },
    { width: 28 },
    { width: 11 },
    { width: 17 },
    { width: 48 },
    { width: 34 },
  ];

  const buffer = await workbook.xlsx.writeBuffer();
  const dateStamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Rekap-Nilai-PKL-SMK-${dateStamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
