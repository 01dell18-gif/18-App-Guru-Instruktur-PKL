import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
import { CONCENTRATION_OPTIONS } from "@/lib/concentrations";
import { buildWorkbookResponse, safeExcelCell } from "@/lib/spreadsheet";
import {
  styleMasterSheetDataRow,
  styleMasterSheetHeader,
} from "@/lib/master-database";
import { toIsoDateInput } from "@/lib/format";

export async function GET(req: Request) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const url = new URL(req.url);
  const isTemplate = url.searchParams.get("template") === "1";
  const concentration = (url.searchParams.get("concentration") ?? "").trim();
  const assignedTeacherId = (url.searchParams.get("assignedTeacherId") ?? "ALL").trim();

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SIM-Nilai PKL SMK (Admin Database)";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Database DUDI Master", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const headers = [
    "Nama DUDI",
    "Alamat Lengkap",
    "Nama Instruktur DUDI",
    "No WA Instruktur",
    "Bidang / Konsentrasi Keahlian",
    "Email Guru Pembimbing (Pisahkan Koma)",
    "Catatan",
  ];
  const headerRow = sheet.addRow(headers);
  styleMasterSheetHeader(headerRow);

  [30, 34, 26, 18, 36, 42, 28].forEach((w, idx) => {
    sheet.getColumn(idx + 1).width = w;
  });
  sheet.getColumn(4).numFmt = "@";

  const teachers = await prisma.teacher.findMany({
    where: { role: "TEACHER" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  if (isTemplate) {
    const sampleTeacherEmail =
      teachers.find((t) => t.role === "TEACHER" && t.isActive)?.email ??
      teachers[0]?.email ??
      "guru@smk.sch.id";
    const samples = [
      [
        "Contoh: Studio Kreatif Nusantara",
        "Jl. Merdeka No. 12, Kota",
        "Bapak Made Agus",
        "081234567890",
        "Desain Komunikasi Visual",
        sampleTeacherEmail,
        "Mitra tetap DKV",
      ],
      [
        "Contoh: PT Jaringan Digital Sejahtera",
        "Jl. Raya Ahmad Yani No. 88",
        "Ibu Siti Rahayu",
        "081398765432",
        "Teknik Komputer dan Jaringan",
        "",
        "Terbuka untuk semua guru TKJ",
      ],
    ];
    for (const r of samples) {
      const row = sheet.addRow(r);
      styleMasterSheetDataRow(row, true);
    }
  } else {
    const dudis = await prisma.masterDudi.findMany({
      where: {
        ...(concentration ? { concentration } : {}),
        ...(assignedTeacherId === "UNASSIGNED"
          ? { assignments: { none: {} } }
          : assignedTeacherId !== "ALL"
            ? { assignments: { some: { teacherId: assignedTeacherId } } }
            : {}),
      },
      orderBy: { name: "asc" },
      include: {
        assignments: {
          include: { teacher: { select: { email: true } } },
        },
      },
    });

    for (const d of dudis) {
      const emails = d.assignments.map((a) => a.teacher.email).join(", ");
      const row = sheet.addRow([
        safeExcelCell(d.name),
        safeExcelCell(d.address),
        safeExcelCell(d.instructorName),
        safeExcelCell(d.instructorContact),
        safeExcelCell(d.concentration),
        safeExcelCell(emails),
        safeExcelCell(d.notes),
      ]);
      styleMasterSheetDataRow(row);
    }
  }

  const guide = workbook.addWorksheet("Panduan & Referensi");
  guide.getColumn(1).width = 44;
  guide.getColumn(2).width = 44;
  const h1 = guide.addRow(["PANDUAN DATABASE DUDI MASTER (ADMIN)", ""]);
  h1.getCell(1).font = { bold: true, size: 12, color: { argb: "FF075985" } };
  guide.addRow(["1. Kolom wajib: Nama DUDI, Nama Instruktur DUDI.", "Bidang/Konsentrasi disarankan sama dengan daftar resmi di bawah."]);
  guide.addRow(["2. Email Guru Pembimbing dapat diisi lebih dari 1 dipisahkan koma.", "Jika dikosongkan, DUDI terbuka untuk dipilih semua guru."]);
  guide.addRow(["3. Hapus baris Contoh sebelum impor data asli.", "Simpan dalam format .xlsx atau .csv."]);
  guide.addRow([]);

  const tHeader = guide.addRow(["Nama Guru Pembimbing", "Email Guru (Salin untuk Kolom Plotting)"]);
  styleMasterSheetHeader(tHeader);
  for (const t of teachers) {
    const r = guide.addRow([`${t.name}${t.isActive ? "" : " (Nonaktif)"}`, t.email]);
    styleMasterSheetDataRow(r);
  }
  guide.addRow([]);

  const cHeader = guide.addRow(["Konsentrasi Keahlian Resmi", "Program Keahlian"]);
  styleMasterSheetHeader(cHeader);
  for (const item of CONCENTRATION_OPTIONS) {
    const r = guide.addRow([item.concentration, item.program]);
    styleMasterSheetDataRow(r);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const dateTag = toIsoDateInput(new Date());
  const filename = isTemplate
    ? "Template_Database_DUDI_Master.xlsx"
    : `Database_DUDI_Master_${dateTag}.xlsx`;

  return buildWorkbookResponse(buffer, filename);
}
