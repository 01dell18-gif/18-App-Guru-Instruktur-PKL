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
  const className = (url.searchParams.get("className") ?? "").trim();
  const concentration = (url.searchParams.get("concentration") ?? "").trim();
  const assignedTeacherId = (url.searchParams.get("assignedTeacherId") ?? "ALL").trim();

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SIM-Nilai PKL SMK (Admin Database)";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Database Murid Master", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const headers = [
    "NIS",
    "Nama Lengkap Murid",
    "Kelas",
    "Program Keahlian",
    "Konsentrasi Keahlian",
    "No HP / WA",
    "Email Murid",
    "Email Guru Pembimbing (Opsional)",
    "Catatan",
  ];
  const headerRow = sheet.addRow(headers);
  styleMasterSheetHeader(headerRow);

  [14, 30, 14, 34, 42, 18, 26, 30, 28].forEach((w, idx) => {
    sheet.getColumn(idx + 1).width = w;
  });
  sheet.getColumn(1).numFmt = "@";
  sheet.getColumn(6).numFmt = "@";

  const teachers = await prisma.teacher.findMany({
    where: { role: "TEACHER" },
    orderBy: { name: "asc" },
    select: { name: true, email: true, role: true, isActive: true },
  });

  if (isTemplate) {
    const sampleTeacherEmail =
      teachers.find((t) => t.role === "TEACHER" && t.isActive)?.email ??
      teachers[0]?.email ??
      "guru@smk.sch.id";
    const samples = [
      [
        "14001",
        "Contoh: Ni Luh Putu Amanda",
        "XII DKV 1",
        "Desain Komunikasi Visual",
        "Desain Komunikasi Visual",
        "081234567890",
        "amanda@siswa.smk.sch.id",
        sampleTeacherEmail,
        "Siap PKL",
      ],
      [
        "14002",
        "Contoh: I Putu Bagus Pratama",
        "XII TKJ 1",
        "Teknik Jaringan Komputer dan Telekomunikasi",
        "Teknik Komputer dan Jaringan",
        "081298765432",
        "",
        "",
        "Belum diplot guru",
      ],
    ];
    for (const r of samples) {
      const row = sheet.addRow(r);
      styleMasterSheetDataRow(row, true);
    }
  } else {
    const students = await prisma.masterStudent.findMany({
      where: {
        ...(className ? { className } : {}),
        ...(concentration ? { concentration } : {}),
        ...(assignedTeacherId === "UNASSIGNED"
          ? { assignedTeacherId: null }
          : assignedTeacherId !== "ALL"
            ? { assignedTeacherId }
            : {}),
      },
      orderBy: [{ className: "asc" }, { name: "asc" }],
      include: { assignedTeacher: { select: { email: true } } },
    });

    for (const s of students) {
      const row = sheet.addRow([
        safeExcelCell(s.nis),
        safeExcelCell(s.name),
        safeExcelCell(s.className),
        safeExcelCell(s.programKeahlian),
        safeExcelCell(s.concentration),
        safeExcelCell(s.phone),
        safeExcelCell(s.email),
        safeExcelCell(s.assignedTeacher?.email ?? ""),
        safeExcelCell(s.notes),
      ]);
      styleMasterSheetDataRow(row);
    }
  }

  const guide = workbook.addWorksheet("Panduan & Referensi");
  guide.getColumn(1).width = 44;
  guide.getColumn(2).width = 44;
  const h1 = guide.addRow(["PANDUAN DATABASE MURID MASTER (ADMIN)", ""]);
  h1.getCell(1).font = { bold: true, size: 12, color: { argb: "FF075985" } };
  guide.addRow(["1. Kolom wajib: NIS, Nama Lengkap Murid, Kelas, Konsentrasi Keahlian.", "Program Keahlian terisi otomatis bila Konsentrasi sesuai daftar."]);
  guide.addRow(["2. Email Guru Pembimbing bersifat opsional.", "Jika diisi, harus sama dengan email akun Guru pada sistem."]);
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
    ? "Template_Database_Murid_Master.xlsx"
    : `Database_Murid_Master_${dateTag}.xlsx`;

  return buildWorkbookResponse(buffer, filename);
}
