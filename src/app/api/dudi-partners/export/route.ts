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

  const sheet = workbook.addWorksheet("Data Mitra DUDI", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const headers = [
    "Nama DUDI",
    "Alamat",
    "Nama Instruktur",
    "No. WhatsApp Instruktur",
    "Bidang / Konsentrasi",
    "PIN 6-Digit (Opsional)",
    ...(isTemplate ? [] : ["Magic Link (Read-Only)"]),
    ...(isAdmin ? ["Email Guru Pembimbing (Opsional)"] : []),
  ];

  const headerRow = sheet.addRow(headers);
  styleHeaderRow(headerRow);

  const widths = [
    28,
    36,
    24,
    20,
    36,
    18,
    ...(isTemplate ? [] : [36]),
    ...(isAdmin ? [28] : []),
  ];
  widths.forEach((w, idx) => {
    sheet.getColumn(idx + 1).width = w;
  });

  // Preserve leading zero for phone numbers & 6-digit PINs
  sheet.getColumn(4).numFmt = "@";
  sheet.getColumn(6).numFmt = "@";

  if (isTemplate) {
    const samples = [
      [
        "Contoh: Studio Cahaya Bali",
        "Jl. Puputan No. 12, Klungkung",
        "I Wayan Dharma",
        "081234567890",
        "Desain Komunikasi Visual",
        "",
        ...(isAdmin ? [teacher.email] : []),
      ],
      [
        "Contoh: Percetakan Karya Grafika",
        "Jl. Untung Surapati No. 5, Klungkung",
        "Ni Ketut Ayu",
        "081987654321",
        "Desain Komunikasi Visual",
        "246810",
        ...(isAdmin ? [teacher.email] : []),
      ],
    ];
    for (const r of samples) {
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
    const partners = await prisma.dudiPartner.findMany({
      where: scopeTeacherId ? { teacherId: scopeTeacherId } : undefined,
      orderBy: [{ name: "asc" }],
      include: { teacher: { select: { email: true } } },
    });

    for (const p of partners) {
      const added = sheet.addRow([
        safeExcelCell(p.name),
        safeExcelCell(p.address),
        safeExcelCell(p.instructorName),
        safeExcelCell(p.instructorContact),
        safeExcelCell(p.concentration),
        decryptPin(p.pinCode),
        `/dudi/${p.accessToken}`,
        ...(isAdmin ? [safeExcelCell(p.teacher.email)] : []),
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

  // Sheet 2: Panduan
  const guide = workbook.addWorksheet("Panduan & Daftar Jurusan");
  guide.getColumn(1).width = 48;
  guide.getColumn(2).width = 48;
  const titleRow = guide.addRow(["PANDUAN IMPOR DATA MITRA DUDI & PIN", ""]);
  titleRow.getCell(1).font = { bold: true, size: 12, color: { argb: "FF075985" } };
  guide.addRow(["1. Kolom wajib: Nama DUDI dan Nama Instruktur.", "Alamat, No. WA, Bidang, dan PIN bersifat opsional."]);
  guide.addRow(["2. Format sel No. WhatsApp & PIN sebagai Text (@).", "Jika PIN dikosongkan, sistem otomatis mengacak PIN 6-digit unik."]);
  guide.addRow(["3. Jika PIN diisi manual, wajib tepat 6 digit angka.", "Jaga kerahasiaan file ekspor karena memuat PIN akses Instruktur DUDI."]);
  guide.addRow(["4. Hapus baris contoh sebelum mengimpor data asli.", "Magic Link dibuat otomatis & tidak berubah saat mode Perbarui (Upsert)."]);
  guide.addRow(["5. Simpan file sebagai Excel (.xlsx) atau CSV.", "Maksimal ukuran 5 MB / 1.000 baris per impor."]);
  guide.addRow([]);

  const refHeader = guide.addRow(["Konsentrasi / Bidang Keahlian", "Program Keahlian"]);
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
    ? "Template_Impor_Mitra_DUDI.xlsx"
    : `Data_Mitra_DUDI_${dateTag}.xlsx`;

  return buildWorkbookResponse(buffer, filename);
}
