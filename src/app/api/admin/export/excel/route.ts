import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { getAllStudentConsolidations } from "@/lib/consolidation";
import { formatDateShortId, getPlacementDateRange } from "@/lib/format";

function safeCellText(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

export async function GET() {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const accounts = await prisma.teacher.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true },
  });

  const rowsByTeacher = await Promise.all(
    accounts.map(async (acc) => {
      const students = await getAllStudentConsolidations(acc.id);
      return students.map((c) => ({ teacherName: acc.name, c }));
    })
  );
  const allEntries = rowsByTeacher.flat();

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SIM-Nilai PKL SMK (Admin)";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Rekap PKL Sekolah", {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  sheet.mergeCells("A1:Q1");
  sheet.getCell("A1").value =
    `REKAP NILAI AKHIR PKL LINTAS GURU — ${admin.schoolName}`;
  sheet.getCell("A1").font = {
    bold: true,
    size: 13,
    color: { argb: "FF0F3D3E" },
  };
  sheet.getCell("A2").value =
    `Diekspor oleh Admin Sekolah: ${admin.name} · Total ${allEntries.length} murid`;
  sheet.getCell("A2").font = {
    italic: true,
    size: 10,
    color: { argb: "FF475569" },
  };

  const headerRow = sheet.getRow(4);
  headerRow.values = [
    "No",
    "Guru Pembimbing",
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
    "S",
    "I",
    "A",
    "Deskripsi",
  ];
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

  allEntries.forEach(({ teacherName, c }, idx) => {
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

    const row = sheet.addRow([
      idx + 1,
      safeCellText(teacherName),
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
    ]);

    row.eachCell((cell, colNumber) => {
      cell.alignment = {
        vertical: "top",
        horizontal: [1, 9, 10, 11, 12, 13, 14, 15, 16, 17].includes(colNumber)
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
      if (colNumber === 14 && c.hasBelowPassingTp) {
        cell.font = { bold: true, color: { argb: "FFB91C1C" } };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFFEE2E2" },
        };
      }
    });
  });

  sheet.columns = [
    { width: 5 },
    { width: 24 },
    { width: 13 },
    { width: 24 },
    { width: 14 },
    { width: 26 },
    { width: 30 },
    { width: 22 },
    { width: 12 },
    { width: 12 },
    { width: 18 },
    { width: 11 },
    { width: 17 },
    { width: 20 },
    { width: 7 },
    { width: 7 },
    { width: 7 },
    { width: 48 },
  ];

  const buffer = await workbook.xlsx.writeBuffer();
  const dateStamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Rekap-PKL-Sekolah-${dateStamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
