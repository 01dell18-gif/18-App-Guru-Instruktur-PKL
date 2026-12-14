import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/auth";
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
  const department = (url.searchParams.get("department") ?? "").trim();

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SIM-Nilai PKL SMK (Admin Database)";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Database Guru Master", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const headers = [
    "Nama Lengkap + Gelar",
    "NIP",
    "Email Sekolah",
    "No HP / WA",
    "Jurusan / Mapel / Jabatan",
    "Catatan",
  ];
  const headerRow = sheet.addRow(headers);
  styleMasterSheetHeader(headerRow);

  [32, 22, 30, 18, 28, 30].forEach((w, idx) => {
    sheet.getColumn(idx + 1).width = w;
  });
  sheet.getColumn(2).numFmt = "@";
  sheet.getColumn(4).numFmt = "@";

  if (isTemplate) {
    const samples = [
      [
        "Contoh: Kade Ferry Apriyana, S.Pd.",
        "199001012019031005",
        "ferry.dkv@smk.sch.id",
        "081234567890",
        "Desain Komunikasi Visual",
        "Pembimbing DKV",
      ],
      [
        "Contoh: Ni Made Sri, S.Kom.",
        "199205122020122008",
        "sri.tkj@smk.sch.id",
        "081298765432",
        "Teknik Komputer dan Jaringan",
        "Pembimbing TKJ",
      ],
    ];
    for (const r of samples) {
      const row = sheet.addRow(r);
      styleMasterSheetDataRow(row, true);
    }
  } else {
    const teachers = await prisma.masterTeacher.findMany({
      where: department ? { department } : undefined,
      orderBy: { name: "asc" },
    });

    for (const t of teachers) {
      const row = sheet.addRow([
        safeExcelCell(t.name),
        safeExcelCell(t.nip),
        safeExcelCell(t.email),
        safeExcelCell(t.phone),
        safeExcelCell(t.department),
        safeExcelCell(t.notes),
      ]);
      styleMasterSheetDataRow(row);
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const dateTag = toIsoDateInput(new Date());
  const filename = isTemplate
    ? "Template_Database_Guru_Master.xlsx"
    : `Database_Guru_Master_${dateTag}.xlsx`;

  return buildWorkbookResponse(buffer, filename);
}
