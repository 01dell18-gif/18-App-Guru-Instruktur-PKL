import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { decryptPin, requireTeacherApi } from "@/lib/auth";
import { CONCENTRATION_OPTIONS } from "@/lib/concentrations";
import { buildWorkbookResponse, safeExcelCell } from "@/lib/spreadsheet";
import { toIsoDateInput } from "@/lib/format";

function styleHeaderRow(row: ExcelJS.Row) {
  row.height = 28;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF075985" },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: "center",
      wrapText: true,
    };
    cell.border = {
      top: { style: "thin", color: { argb: "FF0C4A6E" } },
      bottom: { style: "thin", color: { argb: "FF0C4A6E" } },
      left: { style: "thin", color: { argb: "FF0C4A6E" } },
      right: { style: "thin", color: { argb: "FF0C4A6E" } },
    };
  });
}

export async function GET(req: Request) {
  const { teacher, errorResponse } = await requireTeacherApi();
  if (errorResponse) return errorResponse;

  const isAdmin = teacher.role === "ADMIN";
  const url = new URL(req.url);
  const isTemplate = url.searchParams.get("template") === "1";
  const requestedTeacherId = url.searchParams.get("teacherId")?.trim();
  const scopeTeacherId = isAdmin
    ? requestedTeacherId && requestedTeacherId !== "ALL"
      ? requestedTeacherId
      : null
    : teacher.id;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SIM-Nilai PKL SMK";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Data Murid PKL", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const headers = [
    "NIS",
    "Nama Lengkap Murid",
    "Kelas",
    "Program Keahlian",
    "Konsentrasi Keahlian",
    "PIN Portal (6-Digit Opsional)",
    "Nama DUDI (Opsional)",
    "Posisi / Bidang Kerja",
    "Tanggal Mulai (YYYY-MM-DD)",
    "Tanggal Selesai (YYYY-MM-DD)",
    "Urutan Rotasi",
    "Status (ACTIVE/ROTATED/COMPLETED)",
    ...(isAdmin ? ["Email Guru Pembimbing (Opsional)"] : []),
  ];

  const headerRow = sheet.addRow(headers);
  styleHeaderRow(headerRow);

  const widths = [14, 30, 14, 34, 42, 22, 28, 26, 18, 18, 13, 18, ...(isAdmin ? [28] : [])];
  widths.forEach((w, idx) => {
    sheet.getColumn(idx + 1).width = w;
  });

  // Format NIS, PIN & Date columns strictly as Text so Excel keeps leading zeros & ISO format
  sheet.getColumn(1).numFmt = "@";
  sheet.getColumn(6).numFmt = "@";
  sheet.getColumn(9).numFmt = "@";
  sheet.getColumn(10).numFmt = "@";

  if (isTemplate) {
    const sampleRows = [
      [
        "13770",
        "Contoh: I Made Arya Putra",
        "XII DKV 1",
        "Desain Komunikasi Visual",
        "Desain Komunikasi Visual",
        "123456",
        "",
        "Asisten Fotografer & Editor",
        "2026-11-01",
        "2027-04-30",
        "1",
        "ACTIVE",
        ...(isAdmin ? [teacher.email] : []),
      ],
      [
        "13771",
        "Contoh: Ni Luh Putu Sari",
        "XII TKJ 1",
        "Teknik Jaringan Komputer dan Telekomunikasi",
        "Teknik Komputer dan Jaringan",
        "",
        "",
        "Teknisi Jaringan",
        "2026-11-01",
        "2027-04-30",
        "1",
        "ACTIVE",
        ...(isAdmin ? [teacher.email] : []),
      ],
    ];
    for (const r of sampleRows) {
      const added = sheet.addRow(r);
      added.eachCell((cell) => {
        cell.font = { italic: true, color: { argb: "FF475569" }, size: 10 };
        cell.border = {
          top: { style: "thin", color: { argb: "FFCBD5E1" } },
          bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
          left: { style: "thin", color: { argb: "FFCBD5E1" } },
          right: { style: "thin", color: { argb: "FFCBD5E1" } },
        };
      });
    }
  } else {
    const students = await prisma.student.findMany({
      where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
      orderBy: [{ className: "asc" }, { name: "asc" }],
      include: {
        teacher: { select: { email: true } },
        placements: {
          orderBy: [{ rotationOrder: "asc" }, { startDate: "asc" }],
          include: { dudi: { select: { name: true } } },
        },
      },
    });

    for (const s of students) {
      const plainPin = s.portalPin ? decryptPin(s.portalPin) : "";
      if (s.placements.length === 0) {
        const added = sheet.addRow([
          safeExcelCell(s.nis),
          safeExcelCell(s.name),
          safeExcelCell(s.className),
          safeExcelCell(s.programKeahlian),
          safeExcelCell(s.concentration),
          safeExcelCell(plainPin),
          "",
          "",
          "",
          "",
          "",
          "",
          ...(isAdmin ? [safeExcelCell(s.teacher.email)] : []),
        ]);
        added.eachCell((cell) => {
          cell.font = { size: 10 };
          cell.border = {
            bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
            left: { style: "thin", color: { argb: "FFE2E8F0" } },
            right: { style: "thin", color: { argb: "FFE2E8F0" } },
          };
        });
      } else {
        for (const p of s.placements) {
          const added = sheet.addRow([
            safeExcelCell(s.nis),
            safeExcelCell(s.name),
            safeExcelCell(s.className),
            safeExcelCell(s.programKeahlian),
            safeExcelCell(s.concentration),
            safeExcelCell(plainPin),
            safeExcelCell(p.dudi.name),
            safeExcelCell(p.jobTitle),
            toIsoDateInput(p.startDate),
            toIsoDateInput(p.endDate),
            p.rotationOrder,
            p.status,
            ...(isAdmin ? [safeExcelCell(s.teacher.email)] : []),
          ]);
          added.eachCell((cell) => {
            cell.font = { size: 10 };
            cell.border = {
              bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
              left: { style: "thin", color: { argb: "FFE2E8F0" } },
              right: { style: "thin", color: { argb: "FFE2E8F0" } },
            };
          });
        }
      }
    }
  }

  // Sheet 2: Panduan & Daftar Jurusan Resmi
  const guide = workbook.addWorksheet("Panduan & Daftar Jurusan");
  guide.getColumn(1).width = 46;
  guide.getColumn(2).width = 48;

  const titleRow = guide.addRow(["PANDUAN IMPOR DATA MURID PKL", ""]);
  titleRow.getCell(1).font = { bold: true, size: 12, color: { argb: "FF075985" } };
  guide.addRow(["1. Kolom wajib: NIS, Nama Lengkap Murid, Kelas, Konsentrasi Keahlian.", "Program Keahlian terisi otomatis bila Konsentrasi sesuai daftar di bawah."]);
  guide.addRow(["2. Hapus baris contoh sebelum mengimpor data asli.", "Simpan file sebagai Excel (.xlsx) atau CSV (maks. 5 MB / 1.000 baris)."]);
  guide.addRow(["3. Kolom penempatan DUDI bersifat opsional.", "Jika Nama DUDI diisi, pastikan mitra DUDI tersebut sudah terdaftar dulu di menu Mitra DUDI & PIN."]);
  guide.addRow(["4. Format tanggal: YYYY-MM-DD (mis. 2026-11-01) atau DD/MM/YYYY.", "Status valid: ACTIVE, ROTATED, atau COMPLETED."]);
  guide.addRow(["5. Untuk murid rotasi TRS (lebih dari 1 DUDI):", "Cukup ulangi NIS yang sama di baris baru dengan Urutan Rotasi 2 dan Nama DUDI kedua."]);
  guide.addRow([]);

  const refHeader = guide.addRow(["Konsentrasi Keahlian (Salin Persis)", "Program Keahlian"]);
  styleHeaderRow(refHeader);
  for (const item of CONCENTRATION_OPTIONS) {
    const r = guide.addRow([item.concentration, item.program]);
    r.eachCell((c) => {
      c.font = { size: 10 };
      c.border = {
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const dateTag = toIsoDateInput(new Date());
  const filename = isTemplate
    ? "Template_Impor_Murid_PKL.xlsx"
    : `Data_Murid_PKL_${dateTag}.xlsx`;

  return buildWorkbookResponse(buffer, filename);
}
