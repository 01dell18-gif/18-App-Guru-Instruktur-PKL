import ExcelJS from "exceljs";

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMPORT_ROWS = 1000;

export class SpreadsheetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpreadsheetError";
  }
}

/** Prevent Excel Formula Injection (=, +, -, @, tab, CR) on exported cells */
export function safeExcelCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

/** Strip a single formula-guard apostrophe when re-importing an exported file */
function unguardImportedText(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length >= 2 && trimmed[0] === "'" && /^[=+\-@]/.test(trimmed[1])) {
    return trimmed.slice(1).trim();
  }
  return trimmed;
}

export function normalizeHeaderKey(raw: string): string {
  return raw
    .replace(/^\uFEFF/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n) : "";
    });
}

function formatUtcDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function extractExcelCellString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return unguardImportedText(val);
  if (typeof val === "number") {
    if (!Number.isFinite(val)) return "";
    if (Number.isInteger(val)) return String(val);
    return String(val);
  }
  if (typeof val === "boolean") return val ? "TRUE" : "FALSE";
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return "";
    return formatUtcDate(val);
  }
  if (typeof val === "object") {
    if ("richText" in val && Array.isArray(val.richText)) {
      return unguardImportedText(val.richText.map((r) => r.text ?? "").join(""));
    }
    if ("text" in val && typeof val.text === "string") {
      return unguardImportedText(val.text);
    }
    if ("result" in val && val.result !== undefined) {
      return extractExcelCellString(val.result as ExcelJS.CellValue);
    }
    if ("formula" in val && !("result" in val)) {
      return "";
    }
  }
  return unguardImportedText(String(val));
}

function parseDelimitedText(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const firstLine = clean.split("\n").find((l) => l.trim().length > 0) ?? "";

  // Auto-detect delimiter (Indonesian Windows Excel typically exports CSV with ';')
  const semiCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const delimiter =
    tabCount > semiCount && tabCount > commaCount
      ? "\t"
      : semiCount > commaCount
        ? ";"
        : ",";

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(unguardImportedText(field));
      field = "";
    } else if (ch === "\n") {
      row.push(unguardImportedText(field));
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(unguardImportedText(field));
    rows.push(row);
  }
  return rows;
}

function parseHtmlTableXls(html: string): string[][] {
  const rows: string[][] = [];
  const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRegex = /<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi;
  let trMatch: RegExpExecArray | null;
  while ((trMatch = trRegex.exec(html)) !== null) {
    const cells: string[] = [];
    let cellMatch: RegExpExecArray | null;
    cellRegex.lastIndex = 0;
    while ((cellMatch = cellRegex.exec(trMatch[1])) !== null) {
      const stripped = cellMatch[1]
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<[^>]+>/g, "");
      cells.push(unguardImportedText(decodeHtmlEntities(stripped).replace(/\s+/g, " ")));
    }
    if (cells.some((c) => c.length > 0)) {
      rows.push(cells);
    }
    if (rows.length > MAX_IMPORT_ROWS + 20) break;
  }
  return rows;
}

function parseSpreadsheetMlXml(xml: string): string[][] {
  const rows: string[][] = [];
  const rowRegex = /<Row\b[^>]*>([\s\S]*?)<\/Row>/gi;
  const cellRegex = /<Cell\b([^>]*)>([\s\S]*?)<\/Cell>/gi;
  const dataRegex = /<Data\b[^>]*>([\s\S]*?)<\/Data>/i;
  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowRegex.exec(xml)) !== null) {
    const cells: string[] = [];
    let cellMatch: RegExpExecArray | null;
    cellRegex.lastIndex = 0;
    while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
      const attrs = cellMatch[1];
      const idxMatch = /ss:Index\s*=\s*["'](\d+)["']/i.exec(attrs);
      if (idxMatch) {
        const targetIdx = Math.max(1, Number(idxMatch[1])) - 1;
        while (cells.length < targetIdx) cells.push("");
      }
      const dataMatch = dataRegex.exec(cellMatch[2]);
      const val = dataMatch
        ? unguardImportedText(decodeHtmlEntities(dataMatch[1]))
        : "";
      cells.push(val);
    }
    if (cells.some((c) => c.length > 0)) {
      rows.push(cells);
    }
    if (rows.length > MAX_IMPORT_ROWS + 20) break;
  }
  return rows;
}

export interface ParsedSpreadsheetRow {
  rowNumber: number; // 1-based sheet row number for accurate error messages
  values: Map<string, string>; // normalized header -> cell string
}

export interface ParsedSpreadsheetResult {
  format: "xlsx" | "xls-html" | "xls-xml" | "csv";
  headers: string[];
  rows: ParsedSpreadsheetRow[];
}

export async function parseSpreadsheetFile(
  file: File,
  expectedHeaderHints: string[]
): Promise<ParsedSpreadsheetResult> {
  if (!file || file.size === 0) {
    throw new SpreadsheetError("File kosong. Pilih file Excel (.xlsx) atau CSV terlebih dahulu.");
  }
  if (file.size > MAX_IMPORT_BYTES) {
    throw new SpreadsheetError("Ukuran file maksimal 5 MB.");
  }

  const arrayBuf = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuf);

  // Check legacy binary BIFF8 .xls magic bytes: D0 CF 11 E0 A1 B1 1A E1
  const isLegacyBiff =
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0;
  if (isLegacyBiff) {
    throw new SpreadsheetError(
      "File .xls format biner lama (Excel 97–2003) tidak dapat dibaca langsung demi keamanan. Buka file di Microsoft Excel / WPS / LibreOffice → Simpan Sebagai (Save As) → pilih Excel Workbook (.xlsx) atau CSV, lalu unggah ulang."
    );
  }

  // Check ZIP / XLSX magic bytes: PK\x03\x04
  const isZip =
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04;

  let matrix: string[][] = [];
  let format: ParsedSpreadsheetResult["format"] = "csv";

  if (isZip) {
    format = "xlsx";
    try {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(arrayBuf);
      const ws = wb.worksheets[0];
      if (!ws) {
        throw new SpreadsheetError("Workbook Excel tidak memiliki worksheet.");
      }
      const colCount = Math.min(Math.max(ws.columnCount, 1), 60);
      const maxRow = Math.min(ws.rowCount, MAX_IMPORT_ROWS + 30);
      for (let r = 1; r <= maxRow; r++) {
        const excelRow = ws.getRow(r);
        const vals: string[] = [];
        for (let c = 1; c <= colCount; c++) {
          vals.push(extractExcelCellString(excelRow.getCell(c).value));
        }
        matrix.push(vals);
      }
    } catch (err) {
      if (err instanceof SpreadsheetError) throw err;
      throw new SpreadsheetError(
        "File .xlsx rusak atau tidak valid. Pastikan file dapat dibuka di Excel dan tidak diproteksi password."
      );
    }
  } else {
    const text = new TextDecoder("utf-8").decode(bytes);
    const sample = text.slice(0, 2000).toLowerCase();
    if (sample.includes("<workbook") && sample.includes("<row")) {
      format = "xls-xml";
      matrix = parseSpreadsheetMlXml(text);
    } else if (sample.includes("<table") && sample.includes("<tr")) {
      format = "xls-html";
      matrix = parseHtmlTableXls(text);
    } else {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext && !["csv", "txt", "xls", "tsv"].includes(ext)) {
        throw new SpreadsheetError(
          `Format file .${ext} tidak didukung. Gunakan Template .xlsx, .xls (HTML/XML), atau .csv.`
        );
      }
      format = "csv";
      matrix = parseDelimitedText(text);
    }
  }

  // Locate header row within the first 8 rows (allows optional title banner on row 1-2)
  const hintSet = expectedHeaderHints.map((h) => normalizeHeaderKey(h));
  let headerRowIdx = -1;
  let bestScore = 0;

  for (let i = 0; i < Math.min(matrix.length, 8); i++) {
    const row = matrix[i];
    if (!row || row.every((c) => c.trim() === "")) continue;
    const normalized = row.map(normalizeHeaderKey);
    const score = normalized.filter(
      (cell) =>
        cell.length > 0 &&
        hintSet.some((hint) => cell === hint || cell.startsWith(`${hint} `))
    ).length;
    if (score > bestScore) {
      bestScore = score;
      headerRowIdx = i;
    }
  }

  if (headerRowIdx === -1) {
    headerRowIdx = matrix.findIndex((r) => r.some((c) => c.trim().length > 0));
  }
  if (headerRowIdx === -1) {
    throw new SpreadsheetError("Tidak ditemukan baris data di dalam file.");
  }

  const rawHeaders = matrix[headerRowIdx].map((h) => h.trim());
  const normHeaders = rawHeaders.map(normalizeHeaderKey);
  const rows: ParsedSpreadsheetRow[] = [];

  for (let i = headerRowIdx + 1; i < matrix.length; i++) {
    const cells = matrix[i];
    if (!cells || cells.every((c) => c.trim() === "")) continue;
    const values = new Map<string, string>();
    for (let c = 0; c < normHeaders.length; c++) {
      const key = normHeaders[c];
      if (!key) continue;
      const val = (cells[c] ?? "").trim();
      if (!values.has(key) || (val && !values.get(key))) {
        values.set(key, val);
      }
    }
    rows.push({ rowNumber: i + 1, values });
    if (rows.length > MAX_IMPORT_ROWS) {
      throw new SpreadsheetError(
        `Jumlah baris melebihi batas maksimal ${MAX_IMPORT_ROWS} baris per impor. Pecah file menjadi beberapa bagian.`
      );
    }
  }

  if (rows.length === 0) {
    throw new SpreadsheetError(
      "Header kolom ditemukan, tetapi tidak ada baris data di bawahnya."
    );
  }

  return { format, headers: rawHeaders, rows };
}

export function pickCell(
  values: Map<string, string>,
  aliases: string[]
): string {
  for (const alias of aliases) {
    const key = normalizeHeaderKey(alias);
    const exact = values.get(key);
    if (exact !== undefined && exact !== "") return exact;
  }
  // Secondary match: header starts with alias (e.g. "tanggal mulai yyyy mm dd")
  for (const alias of aliases) {
    const key = normalizeHeaderKey(alias);
    for (const [k, v] of values.entries()) {
      if (v && (k === key || k.startsWith(`${key} `))) {
        return v;
      }
    }
  }
  return "";
}

/** Restore Indonesian leading '0' when Excel stores "0812..." as number 812... */
export function normalizePhoneInput(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-().]/g, "");
  if (!cleaned) return "";
  if (/^8\d{8,12}$/.test(cleaned)) {
    return `0${cleaned}`;
  }
  return raw.trim();
}

/** Parse YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, or Excel serial date strictly */
export function parseFlexibleDate(raw: string): Date | null {
  const s = raw.trim();
  if (!s) return null;

  // YYYY-MM-DD
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === mo - 1 &&
      dt.getUTCDate() === d
    ) {
      return dt;
    }
    return null;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  m = /^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/.exec(s);
  if (m) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    const y = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === mo - 1 &&
      dt.getUTCDate() === d
    ) {
      return dt;
    }
    return null;
  }

  // Excel serial number (e.g. 40000..65000)
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    const serial = Math.floor(Number(s));
    if (serial >= 25569 && serial <= 73050) {
      const utcMs = (serial - 25569) * 86400 * 1000;
      const dt = new Date(utcMs);
      if (!Number.isNaN(dt.getTime())) return dt;
    }
  }

  return null;
}

export function buildWorkbookResponse(
  buffer: ExcelJS.Buffer,
  filename: string
): Response {
  const u8 = new Uint8Array(buffer as ArrayBuffer);
  return new Response(u8, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
