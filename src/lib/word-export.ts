import fs from "fs";
import path from "path";
import type { StudentConsolidation } from "./consolidation";
import type { getStudentPortfolioBundle } from "./student-deliverables";
import type { AdminPortalDirectoryPayload } from "./admin-portals";
import { buildFullPortalUrl, resolveEffectiveOrigin } from "./portal-url";
import { generateQrDataUrl } from "./qr";
import { formatDateId, formatDateShortId } from "./format";
import { formatScoreDisplay, type ScoringConfig } from "./scoring";
import {
  DEFAULT_LETTERHEAD_DRIVE_ID,
  DEFAULT_LOGO_DRIVE_ID,
  LOCAL_DEFAULT_LETTERHEAD_PATH,
  LOCAL_DEFAULT_LOGO_PATH,
  extractGoogleDriveFileId,
  isBrandingDisabled,
} from "./branding";

export interface PrintableIndicatorWord {
  id: string;
  category: string | null;
  description: string;
}

export interface PrintableObjectiveWord {
  id: string;
  title: string;
  description: string | null;
  assessorRole: "INSTRUCTOR" | "TEACHER";
  concentration: string | null;
  templateGroup: string | null;
  weight: number;
  defaultFollowUp: string | null;
  indicators: PrintableIndicatorWord[];
}

export interface DudiRubricWordPayload {
  dudi: {
    id: string;
    name: string;
    address: string;
    instructorName: string;
    instructorContact: string;
    concentration: string;
    instructorSignatureUrl?: string | null;
  };
  teacher: {
    id: string;
    name: string;
    nip: string;
    schoolName: string;
    schoolAddress: string;
    signatureUrl?: string | null;
  };
  config: ScoringConfig & {
    academicYear: string;
    cityName: string;
    headmasterName?: string;
    headmasterNip?: string;
  };
  letterheadUrl: string;
  instructorObjectives: PrintableObjectiveWord[];
  teacherObjectives: PrintableObjectiveWord[];
  placements: Array<{
    id: string;
    jobTitle: string;
    startDate: string;
    endDate: string;
    status: string;
    rotationOrder: number;
    student: {
      id: string;
      nis: string;
      name: string;
      className: string;
      programKeahlian: string;
      concentration: string;
    };
  }>;
  printedDateIso: string;
}

export function escapeWordHtml(s: string | null | undefined): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Mengubah gambar lokal (`/branding/...`) atau data URI ke format yang aman disematkan
 * dalam dokumen Word (.doc MSO HTML) agar langsung terlihat saat dibuka offline di MS Word.
 */
export function resolveImageToWordDataUri(
  url: string | null | undefined
): string {
  if (!url || isBrandingDisabled(url)) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  if (
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
      trimmed
    )
  ) {
    return trimmed;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    const publicRoot = path.resolve(process.cwd(), "public");
    const rel = trimmed.replace(/^\/+/, "");
    const abs = path.resolve(publicRoot, rel);
    if (
      (abs === publicRoot || abs.startsWith(`${publicRoot}${path.sep}`)) &&
      fs.existsSync(abs) &&
      fs.statSync(abs).isFile()
    ) {
      const ext = path.extname(abs).toLowerCase();
      const mime =
        ext === ".png"
          ? "image/png"
          : ext === ".webp"
            ? "image/webp"
            : "image/jpeg";
      const b64 = fs.readFileSync(abs).toString("base64");
      return `data:${mime};base64,${b64}`;
    }
    return "";
  }

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    if (driveId === DEFAULT_LETTERHEAD_DRIVE_ID) {
      return resolveImageToWordDataUri(LOCAL_DEFAULT_LETTERHEAD_PATH);
    }
    if (driveId === DEFAULT_LOGO_DRIVE_ID) {
      return resolveImageToWordDataUri(LOCAL_DEFAULT_LOGO_PATH);
    }
    return `https://drive.google.com/thumbnail?id=${driveId}&sz=w1600`;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return "";
}

export function wrapWordHtmlDocument(params: {
  title: string;
  bodyHtml: string;
  landscape?: boolean;
}): string {
  const orient = params.landscape ? "A4 landscape" : "A4 portrait";
  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40" lang="id">
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
<title>${escapeWordHtml(params.title)}</title>
<!--[if gte mso 9]>
<xml>
  <w:WordDocument>
    <w:View>Print</w:View>
    <w:Zoom>100</w:Zoom>
    <w:DoNotOptimizeForBrowser/>
  </w:WordDocument>
</xml>
<![endif]-->
<style>
  @page { size: ${orient}; margin: 1.5cm 1.5cm 1.5cm 1.5cm; }
  @page WordSection1 { size: ${orient}; margin: 1.5cm 1.5cm 1.5cm 1.5cm; }
  div.WordSection1 { page: WordSection1; }
  body, div, p, span, td, th, li, h1, h2, h3, h4, h5 {
    font-family: "Arial Narrow", Arial, sans-serif;
    font-size: 12pt;
    line-height: 1.28;
    color: #0f172a;
  }
  body { margin: 0; padding: 0; }
  img { max-width: 100%; height: auto; }
  h1 { font-size: 13pt; font-weight: bold; text-align: center; text-transform: uppercase; margin: 6pt 0 2pt; }
  h2 { font-size: 12pt; font-weight: bold; background: #eef4f7; border-left: 3pt solid #0f172a; padding: 3pt 6pt; margin: 10pt 0 5pt; page-break-after: avoid; }
  h3 { font-size: 12pt; font-weight: bold; margin: 7pt 0 3pt; page-break-after: avoid; }
  h4 { font-size: 12pt; font-weight: bold; margin: 7pt 0 2pt; page-break-after: avoid; }
  p { margin: 0 0 4pt; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; word-wrap: break-word; margin: 5pt 0 9pt; }
  th, td { border: 1pt solid #0f172a; padding: 3.5pt 5pt; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word; }
  th { background: #f1f5f9; font-weight: bold; }
  table.meta, table.meta td, table.meta th { border: none; padding: 1.5pt 4pt; }
  table.ttd, table.ttd td, table.ttd th { border: none; text-align: center; padding: 4pt 8pt; vertical-align: top; }
  .avoid-break { page-break-inside: avoid; }
  .page-break { page-break-before: always; }
  ol, ul { margin: 2pt 0 6pt 18pt; padding: 0; }
  li { margin-bottom: 2pt; }
</style>
</head>
<body>
<div class="WordSection1">
${params.bodyHtml}
</div>
</body>
</html>`;
}

export function renderWordLetterheadHtml(params: {
  letterheadUrl?: string | null;
  schoolName: string;
  schoolAddress: string;
  title: string;
  subtitle?: string;
  landscape?: boolean;
}): string {
  const e = escapeWordHtml;
  const imgUri = resolveImageToWordDataUri(params.letterheadUrl);
  const maxW = params.landscape ? 950 : 655;
  const kopHtml = imgUri
    ? `<div style="text-align:center;margin-bottom:6pt;padding-bottom:4pt;border-bottom:1.5pt solid #0f172a;">
        <img src="${e(imgUri)}" alt="Kop Surat ${e(params.schoolName)}" width="${maxW}" style="width:100%;max-width:${maxW}px;height:auto;" />
      </div>`
    : `<div style="text-align:center;border-bottom:2pt solid #0f172a;padding-bottom:5pt;margin-bottom:8pt;">
        <div style="font-size:13pt;font-weight:bold;text-transform:uppercase;">${e(params.schoolName)}</div>
        ${params.schoolAddress ? `<div>${e(params.schoolAddress)}</div>` : ""}
      </div>`;

  return `${kopHtml}
  <h1>${e(params.title)}</h1>
  ${
    params.subtitle
      ? `<p style="text-align:center;margin:0 0 8pt;">${e(params.subtitle)}</p>`
      : ""
  }`;
}

function renderSigImg(signatureUrl: string | null | undefined): string {
  const uri = resolveImageToWordDataUri(signatureUrl);
  if (!uri) {
    return `<div style="height:46pt;">&nbsp;</div>`;
  }
  return `<div style="height:48pt;margin:2pt 0;"><img src="${escapeWordHtml(
    uri
  )}" alt="Tanda Tangan Digital" height="54" style="height:46pt;max-width:155pt;width:auto;" /></div>`;
}

export function renderWordSignatureBlockHtml(params: {
  cityName: string;
  dateLabel: string;
  leftRole: string;
  leftName: string;
  leftSub?: string;
  leftSignatureUrl?: string | null;
  rightRole: string;
  rightName: string;
  rightSub?: string;
  rightSignatureUrl?: string | null;
  centerHeadmaster?: { name: string; nip: string; schoolName: string } | null;
}): string {
  const e = escapeWordHtml;
  const hm = params.centerHeadmaster;
  return `
  <div class="avoid-break" style="margin-top:12pt;">
    <p style="text-align:right;margin-bottom:4pt;">${e(params.cityName)}, ${e(params.dateLabel)}</p>
    <table class="ttd">
      <tr>
        <td style="width:50%;">
          ${e(params.leftRole)}
          ${renderSigImg(params.leftSignatureUrl)}
          <strong><u>${e(params.leftName)}</u></strong>
          ${params.leftSub ? `<br/>${e(params.leftSub)}` : ""}
        </td>
        <td style="width:50%;">
          ${e(params.rightRole)}
          ${params.rightSub ? `<br/>${e(params.rightSub)}` : ""}
          ${renderSigImg(params.rightSignatureUrl)}
          <strong><u>${e(params.rightName)}</u></strong>
        </td>
      </tr>
      ${
        hm && hm.name.trim()
          ? `<tr>
              <td colspan="2" style="padding-top:12pt;">
                Mengetahui,<br/>Kepala ${e(hm.schoolName)}
                <div style="height:44pt;">&nbsp;</div>
                <strong><u>${e(hm.name)}</u></strong>
                ${hm.nip ? `<br/>NIP. ${e(hm.nip)}` : ""}
              </td>
            </tr>`
          : ""
      }
    </table>
  </div>`;
}

export function buildStudentReportWordHtml(
  c: StudentConsolidation,
  letterheadUrl: string
): string {
  const e = escapeWordHtml;
  const { student, teacher, config, placements, allRows } = c;
  const isWeighted = config.aggregationMode === "WEIGHTED";

  const validStarts = placements
    .map((p) => new Date(p.startDate).getTime())
    .filter((t) => !Number.isNaN(t));
  const validEnds = placements
    .map((p) => new Date(p.endDate).getTime())
    .filter((t) => !Number.isNaN(t));
  const dateRangeText =
    validStarts.length && validEnds.length
      ? `Mulai: ${formatDateId(new Date(Math.min(...validStarts)))} | Selesai: ${formatDateId(
          new Date(Math.max(...validEnds))
        )}`
      : "—";

  const dudiSummary =
    placements.length === 0
      ? "—"
      : placements.length === 1
        ? placements[0].dudiName
        : placements
            .map(
              (p, i) =>
                `${i + 1}. ${p.dudiName} (${formatDateId(p.startDate)} s.d. ${formatDateId(p.endDate)})`
            )
            .join("<br/>");

  const instructorNamesSummary =
    placements.length === 0
      ? "—"
      : Array.from(
          new Set(
            placements.map((p) =>
              placements.length > 1
                ? `${p.instructorName} (${p.dudiName})`
                : p.instructorName
            )
          )
        ).join(", ");

  const rowsHtml =
    allRows.length === 0
      ? `<tr><td colspan="${isWeighted ? 5 : 4}" style="text-align:center;">Belum ada Tujuan Pembelajaran (TP) yang terhubung untuk konsentrasi ini.</td></tr>`
      : allRows
          .map(
            (row, idx) => `
          <tr>
            <td style="text-align:center;width:30pt;">${idx + 1}.</td>
            <td style="width:170pt;">
              <strong>${e(row.title)}</strong>
              <br/><em>${
                row.assessorRole === "INSTRUCTOR"
                  ? `[Penilai: Instruktur ${e(row.dudiName ?? "DUDI")}]`
                  : "[Penilai: Guru Pembimbing PKL]"
              }</em>
            </td>
            ${isWeighted ? `<td style="text-align:center;width:45pt;">${e(String(row.weight))}</td>` : ""}
            <td style="text-align:center;width:65pt;">
              <strong>${e(formatScoreDisplay(row.averageScore, config.roundingMode))}</strong>
              ${row.evaluation ? `<br/>(${e(row.evaluation.predicate)})` : ""}
            </td>
            <td style="text-align:justify;">${e(row.finalDescription)}</td>
          </tr>`
          )
          .join("");

  const finalRowHtml = `
    <tr style="background:#f8fafc;font-weight:bold;">
      <td colspan="${isWeighted ? 3 : 2}">${
        isWeighted ? "NILAI AKHIR BERBOBOT (Hal. 222)" : "RATA-RATA NILAI"
      }</td>
      <td style="text-align:center;">${e(
        formatScoreDisplay(c.finalScore, config.roundingMode)
      )}</td>
      <td>
        Predikat Akhir: <strong>${e(
          c.finalEvaluation?.predicate ?? "Belum Lengkap"
        )}</strong> (KKM: ${config.minPassingScore}${
          config.followUpThreshold &&
          config.followUpThreshold !== config.minPassingScore
            ? `, Batas TL: ${config.followUpThreshold}`
            : ""
        })
        ${
          !c.isComplete
            ? `<br/><em>* NILAI SEMENTARA (${c.progress.overallAssessed} dari ${c.progress.overallTotal} TP sudah dinilai).</em>`
            : ""
        }
        ${
          c.hasBelowPassingTp
            ? `<br/><em>* Terdapat TP di bawah batas ketuntasan — memerlukan pendampingan.</em>`
            : ""
        }
      </td>
    </tr>`;

  const uniqueInstructors = placements.filter(
    (p, idx, arr) =>
      arr.findIndex(
        (x) =>
          x.dudiName === p.dudiName && x.instructorName === p.instructorName
      ) === idx
  );

  const printedDateLabel = formatDateId(
    c.attendance.finalizedAt ?? new Date().toISOString()
  );

  let signatureHtml = "";
  if (uniqueInstructors.length <= 1) {
    const ins = uniqueInstructors[0];
    signatureHtml = renderWordSignatureBlockHtml({
      cityName: config.cityName,
      dateLabel: printedDateLabel,
      leftRole: "Guru Pembimbing PKL",
      leftName: teacher.name,
      leftSub: teacher.nip ? `NIP. ${teacher.nip}` : undefined,
      leftSignatureUrl: teacher.signatureUrl,
      rightRole: "Instruktur Dunia Kerja",
      rightName: ins?.instructorName ?? "..........................................",
      rightSub: ins?.dudiName,
      rightSignatureUrl: ins?.instructorSignatureUrl,
      centerHeadmaster: config.headmasterName
        ? {
            name: config.headmasterName,
            nip: config.headmasterNip,
            schoolName: teacher.schoolName,
          }
        : null,
    });
  } else {
    const colWidth = Math.floor(100 / (uniqueInstructors.length + 1));
    signatureHtml = `
      <div class="avoid-break" style="margin-top:12pt;">
        <p style="text-align:right;margin-bottom:4pt;">${e(config.cityName)}, ${e(printedDateLabel)}</p>
        <table class="ttd">
          <tr>
            <td style="width:${colWidth}%;">
              Guru Pembimbing PKL
              ${renderSigImg(teacher.signatureUrl)}
              <strong><u>${e(teacher.name)}</u></strong>
              ${teacher.nip ? `<br/>NIP. ${e(teacher.nip)}` : ""}
            </td>
            ${uniqueInstructors
              .map(
                (ins) => `
              <td style="width:${colWidth}%;">
                Instruktur Dunia Kerja (R${ins.rotationOrder})
                <br/>${e(ins.dudiName)}
                ${renderSigImg(ins.instructorSignatureUrl)}
                <strong><u>${e(ins.instructorName)}</u></strong>
              </td>`
              )
              .join("")}
          </tr>
          ${
            config.headmasterName
              ? `<tr><td colspan="${uniqueInstructors.length + 1}" style="padding-top:12pt;">Mengetahui,<br/>Kepala ${e(teacher.schoolName)}<div style="height:44pt;">&nbsp;</div><strong><u>${e(config.headmasterName)}</u></strong>${config.headmasterNip ? `<br/>NIP. ${e(config.headmasterNip)}` : ""}</td></tr>`
              : ""
          }
        </table>
      </div>`;
  }

  const bodyHtml = `
    ${renderWordLetterheadHtml({
      letterheadUrl,
      schoolName: teacher.schoolName,
      schoolAddress: teacher.schoolAddress,
      title: "Daftar Nilai Akhir Praktik Kerja Lapangan (PKL)",
      subtitle: `Tahun Ajaran ${config.academicYear}${
        c.isTrsRotation ? ` · Konsolidasi TRS (${placements.length} Dunia Kerja)` : ""
      }`,
    })}

    <table class="meta">
      <tr><td style="width:170pt;font-weight:bold;">Nama Murid</td><td style="width:12pt;">:</td><td><strong>${e(student.name)}</strong></td></tr>
      <tr><td style="font-weight:bold;">NIS / Kelas</td><td>:</td><td>${e(student.nis)} / ${e(student.className)}</td></tr>
      <tr><td style="font-weight:bold;">Program Keahlian</td><td>:</td><td>${e(student.programKeahlian)}</td></tr>
      <tr><td style="font-weight:bold;">Konsentrasi Keahlian</td><td>:</td><td>${e(student.concentration)}</td></tr>
      <tr><td style="font-weight:bold;">Nama Dunia Kerja</td><td>:</td><td>${dudiSummary}</td></tr>
      <tr><td style="font-weight:bold;">Tanggal PKL</td><td>:</td><td>${e(dateRangeText)}</td></tr>
      <tr><td style="font-weight:bold;">Guru Pembimbing PKL</td><td>:</td><td>${e(teacher.name)}${teacher.nip ? ` (NIP. ${e(teacher.nip)})` : ""}</td></tr>
      <tr><td style="font-weight:bold;">Instruktur Dunia Kerja</td><td>:</td><td>${e(instructorNamesSummary)}</td></tr>
    </table>

    <table>
      <thead>
        <tr>
          <th style="width:30pt;">No.</th>
          <th style="width:170pt;">Tujuan Pembelajaran</th>
          ${isWeighted ? `<th style="width:45pt;">Bobot</th>` : ""}
          <th style="width:65pt;">Skor</th>
          <th>Deskripsi</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
        ${finalRowHtml}
      </tbody>
    </table>

    <div class="avoid-break" style="border:1pt solid #0f172a;padding:6pt;margin-bottom:8pt;">
      <p style="font-weight:bold;margin-bottom:3pt;">Catatan:</p>
      ${
        c.attendance.teacherFinalNote
          ? `<p><strong>Guru Pembimbing:</strong> ${e(c.attendance.teacherFinalNote)}</p>`
          : ""
      }
      ${
        c.attendance.instructorFinalNote
          ? `<p><strong>Instruktur Dunia Kerja:</strong> ${e(c.attendance.instructorFinalNote)}</p>`
          : ""
      }
      ${
        !c.attendance.teacherFinalNote && !c.attendance.instructorFinalNote
          ? `<p>—</p>`
          : ""
      }
    </div>

    <div class="avoid-break" style="margin-bottom:8pt;">
      <table style="width:240pt;">
        <thead><tr><th colspan="2" style="text-align:left;">Ketidakhadiran</th></tr></thead>
        <tbody>
          <tr><td style="width:140pt;">Sakit</td><td>: ${c.attendance.sickDays} hari</td></tr>
          <tr><td>Izin</td><td>: ${c.attendance.permitDays} hari</td></tr>
          <tr><td>Tanpa Keterangan</td><td>: ${c.attendance.absentDays} hari</td></tr>
        </tbody>
      </table>
    </div>

    ${signatureHtml}

    <div class="avoid-break" style="margin-top:10pt;padding-top:6pt;border-top:1pt solid #94a3b8;">
      <p style="font-weight:bold;">Keterangan:</p>
      <ol>
        <li>Tujuan Pembelajaran nomor ${
          allRows
            .map((r, i) => (r.assessorRole === "INSTRUCTOR" ? i + 1 : 0))
            .filter(Boolean)
            .join(", ") || "DUDI"
        } dinilai oleh Instruktur Dunia Kerja dari hasil observasi proses (skor indikator 0/1).</li>
        <li>Tujuan Pembelajaran nomor ${
          allRows
            .map((r, i) => (r.assessorRole === "TEACHER" ? i + 1 : 0))
            .filter(Boolean)
            .join(", ") || "Guru"
        } dinilai oleh Guru Pembimbing PKL melalui monitoring, logbook, laporan, dan presentasi.</li>
        <li>${
          isWeighted
            ? "Pembobotan nilai akhir mengacu pada kompleksitas Tujuan Pembelajaran sesuai Panduan PKL SMK 2026 Hal. 222."
            : "Rerata nilai akhir dan deskripsinya menjadi bagian dari laporan hasil belajar (rapor) murid."
        }</li>
      </ol>
    </div>
  `;

  return wrapWordHtmlDocument({
    title: `Daftar Nilai PKL - ${student.name}`,
    bodyHtml,
  });
}

export function buildDudiRubricWordHtml(
  data: DudiRubricWordPayload
): string {
  const e = escapeWordHtml;
  const { dudi, teacher, config, instructorObjectives, teacherObjectives, placements } =
    data;
  const allObjectives = [...instructorObjectives, ...teacherObjectives];
  const instWeight = instructorObjectives.reduce((a, o) => a + o.weight, 0);
  const teachWeight = teacherObjectives.reduce((a, o) => a + o.weight, 0);
  const totalWeight = instWeight + teachWeight;
  const isWeighted = config.aggregationMode === "WEIGHTED";

  const matrixRowsHtml =
    allObjectives.length === 0
      ? `<tr><td colspan="6" style="text-align:center;">Belum ada TP untuk mitra DUDI ini.</td></tr>`
      : allObjectives
          .map((obj, idx) => {
            const pct =
              totalWeight > 0 ? Math.round((obj.weight / totalWeight) * 100) : 0;
            return `
            <tr>
              <td style="text-align:center;width:28pt;">${idx + 1}.</td>
              <td style="width:85pt;"><strong>${
                obj.assessorRole === "INSTRUCTOR"
                  ? "Instruktur DUDI"
                  : "Guru Pembimbing"
              }</strong></td>
              <td><strong>${e(obj.title)}</strong>${
                obj.description ? `<br/><em>${e(obj.description)}</em>` : ""
              }</td>
              <td style="text-align:center;width:55pt;">${obj.indicators.length} item</td>
              <td style="text-align:center;width:65pt;">${
                isWeighted ? `${obj.weight} (${pct}%)` : "Setara"
              }</td>
              <td style="width:130pt;">${e(obj.defaultFollowUp || "Pendampingan sesuai hasil observasi.")}</td>
            </tr>`;
          })
          .join("");

  const instrumentsHtml = allObjectives
    .map((obj, idx) => {
      const roleLabel =
        obj.assessorRole === "INSTRUCTOR"
          ? "Instruktur Dunia Kerja (DUDI)"
          : "Guru Pembimbing PKL";
      const rows = obj.indicators
        .map(
          (ind, j) => `
          <tr>
            <td style="text-align:center;width:28pt;">${j + 1}.</td>
            <td>${ind.category ? `<strong>[${e(ind.category)}]</strong> ` : ""}${e(
              ind.description
            )}</td>
            <td style="width:42pt;"></td>
            <td style="width:42pt;"></td>
            <td style="width:110pt;"></td>
          </tr>`
        )
        .join("");
      return `
      <div class="page-break">
        <h2>TP ${idx + 1} — ${e(roleLabel)}</h2>
        <p><strong>${e(obj.title)}</strong> (Total Indikator: ${
          obj.indicators.length
        } · Bobot: ${obj.weight} · KKM: ${config.minPassingScore})</p>
        <table>
          <thead>
            <tr>
              <th style="width:28pt;">No</th>
              <th>Komponen / Indikator Ketercapaian</th>
              <th style="width:42pt;">Tidak (0)</th>
              <th style="width:42pt;">Ya (1)</th>
              <th style="width:110pt;">Catatan</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
            <tr style="background:#f8fafc;font-weight:bold;">
              <td colspan="2" style="text-align:right;">JUMLAH SKOR (Maks. ${obj.indicators.length})</td>
              <td></td>
              <td></td>
              <td>(Skor/${obj.indicators.length})×100</td>
            </tr>
          </tbody>
        </table>
      </div>`;
    })
    .join("");

  const rosterHtml =
    placements.length > 0
      ? `<h3>Daftar Murid Ditempatkan (${placements.length} Murid)</h3>
        <table>
          <thead><tr><th style="width:28pt;">No</th><th style="width:65pt;">NIS</th><th>Nama Murid</th><th style="width:65pt;">Kelas</th><th>Posisi / Rotasi</th></tr></thead>
          <tbody>
            ${placements
              .map(
                (p, i) =>
                  `<tr><td style="text-align:center;">${i + 1}.</td><td>${e(p.student.nis)}</td><td>${e(p.student.name)}</td><td>${e(p.student.className)}</td><td>${e(p.jobTitle || `Rotasi ${p.rotationOrder}`)}</td></tr>`
              )
              .join("")}
          </tbody>
        </table>`
      : "";

  const printedDateLabel = formatDateId(data.printedDateIso);
  const bodyHtml = `
    ${renderWordLetterheadHtml({
      letterheadUrl: data.letterheadUrl,
      schoolName: teacher.schoolName,
      schoolAddress: teacher.schoolAddress,
      title: `Perencanaan & Instrumen Tujuan Pembelajaran PKL — ${dudi.name}`,
      subtitle: `Konsentrasi: ${dudi.concentration || "Sesuai Penempatan"} · Tahun Ajaran ${config.academicYear}`,
    })}

    <table class="meta">
      <tr><td style="width:165pt;font-weight:bold;">Mitra Dunia Kerja (DUDI)</td><td style="width:12pt;">:</td><td><strong>${e(dudi.name)}</strong>${dudi.address ? ` — ${e(dudi.address)}` : ""}</td></tr>
      <tr><td style="font-weight:bold;">Instruktur DUDI</td><td>:</td><td>${e(dudi.instructorName)}${dudi.instructorContact ? ` (${e(dudi.instructorContact)})` : ""}</td></tr>
      <tr><td style="font-weight:bold;">Guru Pembimbing PKL</td><td>:</td><td>${e(teacher.name)}${teacher.nip ? ` (NIP. ${e(teacher.nip)})` : ""}</td></tr>
      <tr><td style="font-weight:bold;">Struktur TP &amp; KKM</td><td>:</td><td>${instructorObjectives.length} TP DUDI + ${teacherObjectives.length} TP Guru · KKM ${config.minPassingScore} (${isWeighted ? "Berbobot" : "Rerata"})</td></tr>
    </table>

    <h2>Matriks Tujuan Pembelajaran &amp; Rubrik Penilaian (Hal. 40 &amp; 98)</h2>
    <table>
      <thead>
        <tr>
          <th style="width:28pt;">No</th>
          <th style="width:85pt;">Penilai</th>
          <th>Rumusan Tujuan Pembelajaran</th>
          <th style="width:55pt;">Indikator</th>
          <th style="width:65pt;">Bobot</th>
          <th style="width:130pt;">Rencana Tindak Lanjut</th>
        </tr>
      </thead>
      <tbody>${matrixRowsHtml}</tbody>
    </table>

    ${rosterHtml}

    <div class="avoid-break" style="margin-top:8pt;">
      <h3>Kriteria Penilaian &amp; Rencana Tindak Lanjut (KKM: ${config.minPassingScore}${
        config.followUpThreshold && config.followUpThreshold !== config.minPassingScore
          ? ` · Batas TL: ${config.followUpThreshold}`
          : ""
      })</h3>
      <table>
        <thead>
          <tr>
            <th style="width:14%;">Rentang</th>
            <th style="width:34%;">Keterangan Ketercapaian</th>
            <th style="width:18%;">Predikat</th>
            <th style="width:34%;">Tindak Lanjut</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="text-align:center;"><strong>${config.minPassingScore <= 90 ? "91 – 100" : `${config.minPassingScore} – 100`}</strong></td>
            <td>Memenuhi seluruh kriteria unjuk kerja dengan mutu/kualitas baik sekali.</td>
            <td style="text-align:center;"><strong>${config.predicateMode === "PREDIKAT_4_LEVEL" ? "Sangat Baik" : "Kompeten"}</strong></td>
            <td>Penguatan dan penugasan lebih kompleks secara mandiri dengan supervisi.</td>
          </tr>
          ${
            config.minPassingScore <= 81
              ? `<tr><td style="text-align:center;"><strong>81 – 90</strong></td><td>Memenuhi seluruh kriteria unjuk kerja tanpa pengulangan.</td><td style="text-align:center;"><strong>${config.predicateMode === "PREDIKAT_4_LEVEL" ? "Baik" : "Kompeten"}</strong></td><td>Penguatan kompetensi sesuai penugasan proyek di unit kerja.</td></tr>`
              : ""
          }
          ${
            config.minPassingScore <= 80
              ? `<tr><td style="text-align:center;"><strong>${config.minPassingScore} – 80</strong></td><td>Memenuhi seluruh kriteria unjuk kerja dengan pengulangan/revisi.</td><td style="text-align:center;"><strong>${config.predicateMode === "PREDIKAT_4_LEVEL" ? "Cukup" : "Kompeten"}</strong></td><td>Pendampingan &amp; pengulangan pada indikator yang belum tuntas (Hal. 192).</td></tr>`
              : ""
          }
          <tr>
            <td style="text-align:center;"><strong>0 – ${Math.max(0, config.minPassingScore - 1)}</strong></td>
            <td>Belum memenuhi seluruh kriteria unjuk kerja yang ditetapkan.</td>
            <td style="text-align:center;"><strong>${config.predicateMode === "PREDIKAT_4_LEVEL" ? "Perlu Bimbingan" : "Belum Kompeten"}</strong></td>
            <td>Pendampingan intensif dari instruktur DUDI &amp; guru pembimbing serta wajib mengulangi pekerjaan.</td>
          </tr>
        </tbody>
      </table>
      <p><strong>Rekomendasi Ketercapaian:</strong> ${
        config.predicateMode === "PREDIKAT_4_LEVEL"
          ? "&#9744; SANGAT BAIK &nbsp;&nbsp; &#9744; BAIK &nbsp;&nbsp; &#9744; CUKUP &nbsp;&nbsp; &#9744; PERLU BIMBINGAN"
          : "&#9744; KOMPETEN &nbsp;&nbsp;&nbsp;&nbsp; &#9744; BELUM KOMPETEN"
      }</p>
    </div>

    ${renderWordSignatureBlockHtml({
      cityName: config.cityName,
      dateLabel: printedDateLabel,
      leftRole: "Guru Pembimbing PKL",
      leftName: teacher.name,
      leftSub: teacher.nip ? `NIP. ${teacher.nip}` : undefined,
      leftSignatureUrl: teacher.signatureUrl,
      rightRole: "Instruktur Dunia Kerja",
      rightName: dudi.instructorName,
      rightSub: dudi.name,
      rightSignatureUrl: dudi.instructorSignatureUrl,
      centerHeadmaster: config.headmasterName
        ? {
            name: config.headmasterName,
            nip: config.headmasterNip ?? "",
            schoolName: teacher.schoolName,
          }
        : null,
    })}

    ${instrumentsHtml}
  `;

  return wrapWordHtmlDocument({
    title: `Rubrik TP PKL - ${dudi.name}`,
    bodyHtml,
  });
}

export function buildStudentPortfolioWordHtml(
  bundle: Awaited<ReturnType<typeof getStudentPortfolioBundle>>,
  viewerRole: "STUDENT" | "TEACHER" = "TEACHER",
  runtimeOriginBase = ""
): string {
  const e = escapeWordHtml;
  if (!bundle) {
    return wrapWordHtmlDocument({
      title: "Portofolio & Tugas PKL Murid",
      bodyHtml: "<p>Data murid tidak ditemukan.</p>",
    });
  }

  const { student, teacher, config, letterheadUrl, placements, objectives, logbooks, submissions } =
    bundle;
  const effectiveOrigin = resolveEffectiveOrigin("", runtimeOriginBase);

  const buildAttachmentUrl = (subId: string) => {
    const rel =
      viewerRole === "STUDENT"
        ? `/api/student-portal/submissions/${subId}/attachment`
        : `/api/students/${student.id}/submissions/${subId}/attachment`;
    return buildFullPortalUrl(effectiveOrigin, rel);
  };

  const renderEvidenceMetaRows = (s: (typeof submissions)[number]) => {
    const lines: string[] = [];
    if (s.evidenceUrl) {
      lines.push(
        `<tr><td style="font-weight:bold;">Tautan Bukti</td><td>:</td><td>${e(s.evidenceUrl)}</td></tr>`
      );
    }
    if (s.attachmentData) {
      if (s.attachmentMime.startsWith("image/")) {
        lines.push(
          `<tr><td style="font-weight:bold;">Lampiran Foto</td><td>:</td><td><em>Terlampir pada halaman Lampiran Bukti Foto (${e(s.attachmentName || "foto")})</em></td></tr>`
        );
      } else {
        const dlUrl = buildAttachmentUrl(s.id);
        lines.push(
          `<tr><td style="font-weight:bold;">Berkas Bukti</td><td>:</td><td>${e(s.attachmentName || "Dokumen Lampiran")} — Tautan unduh: ${e(dlUrl)}</td></tr>`
        );
      }
    }
    return lines.join("");
  };

  const renderEvidenceParagraphs = (s: (typeof submissions)[number]) => {
    const parts: string[] = [];
    if (s.evidenceUrl) {
      parts.push(`<p><strong>Tautan Bukti Karya:</strong> ${e(s.evidenceUrl)}</p>`);
    }
    if (s.attachmentData) {
      if (s.attachmentMime.startsWith("image/")) {
        parts.push(
          `<p><strong>Lampiran Foto:</strong> <em>Terlampir pada halaman Lampiran Bukti Foto (${e(s.attachmentName || "foto")})</em></p>`
        );
      } else {
        parts.push(
          `<p><strong>Berkas Bukti:</strong> ${e(s.attachmentName || "Dokumen Lampiran")} (${e(buildAttachmentUrl(s.id))})</p>`
        );
      }
    }
    return parts.join("");
  };

  const jobSheets = submissions.filter((s) => s.taskType === "JOB_SHEET");
  const selfAssessments = submissions.filter((s) => s.taskType === "SELF_ASSESSMENT");
  const reflections = submissions.filter((s) => s.taskType === "REFLECTION");
  const bizObs = submissions.filter((s) => s.taskType === "PORTFOLIO_BUSINESS");

  const dudiSummary =
    placements.length === 0
      ? "Belum Ditempatkan"
      : placements
          .map(
            (p) =>
              `Rotasi ${p.rotationOrder}: ${p.dudiName} (${p.instructorName}, ${formatDateShortId(p.startDate)} – ${formatDateShortId(p.endDate)})`
          )
          .join("<br/>");

  const objRowsHtml =
    objectives.length === 0
      ? `<tr><td colspan="3" style="text-align:center;">Belum ada Tujuan Pembelajaran terhubung.</td></tr>`
      : objectives
          .map(
            (o, i) =>
              `<tr>
                <td style="text-align:center;width:28pt;">${i + 1}.</td>
                <td style="width:125pt;"><strong>${o.assessorRole === "INSTRUCTOR" ? `Instruktur ${e(o.dudiName ?? "DUDI")}` : "Guru Pembimbing"}</strong></td>
                <td>${e(o.title)}</td>
              </tr>`
          )
          .join("");

  const jobSheetsHtml =
    jobSheets.length === 0
      ? `<p><em>Murid belum menyusun Lembar Kerja / Job Sheet (Panduan 2026 Hal. 83–88).</em></p>`
      : jobSheets
          .map((s, idx) => {
            const p = s.payload as {
              briefSummary?: string;
              k3lhChecklist?: string[];
              toolsUsed?: string;
              workStepsResult?: string;
              challengesAndSolution?: string;
            };
            const k3Text = Array.isArray(p.k3lhChecklist) && p.k3lhChecklist.length > 0
              ? p.k3lhChecklist.join(", ")
              : "";
            return `
            <div class="avoid-break" style="border:1pt solid #0f172a;padding:6pt;margin-bottom:8pt;">
              <p><strong>Job Sheet #${idx + 1} (Tugas ke-${s.taskNumber}): ${e(s.title)}</strong> (${e(formatDateShortId(s.workDate))})</p>
              <p><strong>Keterkaitan TP:</strong> ${e(s.learningObjectiveTitle ?? "Umum DUDI")} · <strong>Status:</strong> ${e(s.status === "REVIEWED" ? "Sudah Diperiksa Guru" : "Terkirim")}</p>
              <table class="meta">
                <tr><td style="width:135pt;font-weight:bold;">Ringkasan Brief Tugas</td><td style="width:10pt;">:</td><td>${e(p.briefSummary)}</td></tr>
                ${p.toolsUsed ? `<tr><td style="font-weight:bold;">Alat, Bahan &amp; Software</td><td>:</td><td>${e(p.toolsUsed)}</td></tr>` : ""}
                ${k3Text ? `<tr><td style="font-weight:bold;">Checklist K3LH / Mutu</td><td>:</td><td>${e(k3Text)}</td></tr>` : ""}
                <tr><td style="font-weight:bold;">Langkah Kerja &amp; Hasil</td><td>:</td><td>${e(p.workStepsResult).replace(/\n+/g, "<br/>")}</td></tr>
                ${p.challengesAndSolution ? `<tr><td style="font-weight:bold;">Kendala &amp; Solusi</td><td>:</td><td>${e(p.challengesAndSolution)}</td></tr>` : ""}
                ${renderEvidenceMetaRows(s)}
                ${s.reviewerNote ? `<tr><td style="font-weight:bold;">Catatan Guru Pembimbing</td><td>:</td><td><em>${e(s.reviewerNote)}</em></td></tr>` : ""}
              </table>
            </div>`;
          })
          .join("");

  const selfAssessHtml =
    selfAssessments.length === 0
      ? `<p><em>Murid belum mengisi Asesmen Mandiri / Kesiapan Awal (B/S).</em></p>`
      : selfAssessments
          .map((s, idx) => {
            const p = s.payload as {
              moduleTitle?: string;
              items?: Array<{
                category?: string;
                statement: string;
                answer: string;
              }>;
            };
            const rows = (p.items ?? [])
              .map(
                (r, j) =>
                  `<tr>
                    <td style="text-align:center;width:28pt;">${j + 1}.</td>
                    <td>${r.category ? `<strong>[${e(r.category)}]</strong> ` : ""}${e(r.statement)}</td>
                    <td style="text-align:center;width:95pt;"><strong>${r.answer === "BENAR" ? "Benar / Siap" : "Salah / Perlu Bimbingan"}</strong></td>
                  </tr>`
              )
              .join("");
            return `
            <div style="margin-bottom:8pt;">
              <p><strong>Asesmen Mandiri #${idx + 1}: ${e(s.title)}</strong>${p.moduleTitle ? ` (${e(p.moduleTitle)})` : ""} · ${e(formatDateShortId(s.workDate))} · Status: ${e(s.status)}</p>
              <table>
                <thead><tr><th style="width:28pt;">No</th><th>Pernyataan Kesiapan / Pemahaman K3LH</th><th style="width:95pt;">Jawaban Murid</th></tr></thead>
                <tbody>${rows}</tbody>
              </table>
              ${renderEvidenceParagraphs(s)}
              ${s.reviewerNote ? `<p><strong>Catatan Guru Pembimbing:</strong> <em>${e(s.reviewerNote)}</em></p>` : ""}
            </div>`;
          })
          .join("");

  const reflectionHtml =
    reflections.length === 0
      ? `<p><em>Murid belum mengisi Jurnal Refleksi Berkala (Panduan 2026).</em></p>`
      : reflections
          .map((s, idx) => {
            const p = s.payload as {
              moduleTitle?: string;
              answers?: Array<{ question: string; answer: string }>;
            };
            const itemsHtml = (p.answers ?? [])
              .map(
                (qa, qIdx) =>
                  `<p><strong>${qIdx + 1}. ${e(qa.question)}</strong><br/>${e(qa.answer).replace(/\n+/g, "<br/>")}</p>`
              )
              .join("");
            return `
            <div class="avoid-break" style="border:1pt solid #0f172a;padding:6pt;margin-bottom:8pt;">
              <p><strong>Refleksi #${idx + 1}: ${e(s.title)}</strong> (${e(formatDateShortId(s.workDate))}) · Status: ${e(s.status)}</p>
              ${itemsHtml}
              ${renderEvidenceParagraphs(s)}
              ${s.reviewerNote ? `<p><strong>Catatan Guru Pembimbing:</strong> <em>${e(s.reviewerNote)}</em></p>` : ""}
            </div>`;
          })
          .join("");

  const bizHtml =
    bizObs.length === 0
      ? `<p><em>Murid belum mengisi Tugas Observasi Alur Bisnis &amp; Kewirausahaan (TP 3 &amp; TP 4).</em></p>`
      : bizObs
          .map((s, idx) => {
            const p = s.payload as {
              businessFlowObservation?: string;
              teamAndSopNotes?: string;
              portfolioSummary?: string;
              entrepreneurshipIdea?: string;
            };
            return `
            <div class="avoid-break" style="border:1pt solid #0f172a;padding:6pt;margin-bottom:8pt;">
              <p><strong>Observasi Bisnis #${idx + 1}: ${e(s.title)}</strong> (${e(formatDateShortId(s.workDate))}) · Status: ${e(s.status)}</p>
              <p><strong>1. Alur Bisnis &amp; Proses Kerja DUDI (TP 4):</strong><br/>${e(p.businessFlowObservation).replace(/\n+/g, "<br/>")}</p>
              ${p.teamAndSopNotes ? `<p><strong>2. Budaya Kerja Tim, Disiplin &amp; SOP (TP 3):</strong><br/>${e(p.teamAndSopNotes).replace(/\n+/g, "<br/>")}</p>` : ""}
              <p><strong>3. Ringkasan Portofolio / Produk Karya:</strong><br/>${e(p.portfolioSummary).replace(/\n+/g, "<br/>")}</p>
              <p><strong>4. Gagasan Peluang Wirausaha / Kemandirian Kerja:</strong><br/>${e(p.entrepreneurshipIdea).replace(/\n+/g, "<br/>")}</p>
              ${renderEvidenceParagraphs(s)}
              ${s.reviewerNote ? `<p><strong>Catatan Guru Pembimbing:</strong> <em>${e(s.reviewerNote)}</em></p>` : ""}
            </div>`;
          })
          .join("");

  const photoAttachments = submissions.filter(
    (s) => s.attachmentMime.startsWith("image/") && s.attachmentData
  );

  const photoAppendixHtml =
    photoAttachments.length === 0
      ? ""
      : `<div class="page-break">
          <h2>Lampiran: Bukti Foto Kegiatan &amp; Karya PKL (${photoAttachments.length} Foto)</h2>
          ${photoAttachments
            .map((att, idx) => {
              const imgUri = resolveImageToWordDataUri(att.attachmentData);
              if (!imgUri) return "";
              return `
              <div class="avoid-break" style="border:1pt solid #0f172a;padding:8pt;margin-bottom:10pt;">
                <p><strong>Lampiran Foto #${idx + 1} — ${e(att.title)}</strong> (${e(formatDateShortId(att.workDate))})</p>
                ${att.learningObjectiveTitle ? `<p><em>TP: ${e(att.learningObjectiveTitle)}</em></p>` : ""}
                <div style="text-align:center;margin:6pt 0;">
                  <img src="${e(imgUri)}" alt="${e(att.attachmentName || att.title)}" width="500" style="max-width:500px;max-height:360pt;width:auto;height:auto;" />
                </div>
                ${att.attachmentName ? `<p style="text-align:center;"><em>Berkas: ${e(att.attachmentName)}</em></p>` : ""}
              </div>`;
            })
            .join("")}
        </div>`;

  const logbookAppendixHtml =
    logbooks.length === 0
      ? ""
      : `<div class="page-break">
          <h2>Lampiran: Rekap Jurnal Kegiatan Harian PKL (${logbooks.length} Entri)</h2>
          <table>
            <thead><tr><th style="width:28pt;">No</th><th style="width:75pt;">Tanggal</th><th style="width:140pt;">Aktivitas / Tugas</th><th>Uraian Pekerjaan &amp; Refleksi</th></tr></thead>
            <tbody>
              ${logbooks
                .map(
                  (l, i) => `
                <tr>
                  <td style="text-align:center;">${i + 1}.</td>
                  <td>${e(formatDateShortId(l.activityDate))}</td>
                  <td><strong>${e(l.title)}</strong></td>
                  <td>${e(l.description)}${l.reflection ? `<br/><em>Refleksi: ${e(l.reflection)}</em>` : ""}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;

  const primaryPlacement =
    placements.find((p) => p.status === "ACTIVE") ?? placements[0] ?? null;
  const printedDateLabel = formatDateId(new Date());

  const bodyHtml = `
    ${renderWordLetterheadHtml({
      letterheadUrl,
      schoolName: teacher.schoolName,
      schoolAddress: teacher.schoolAddress,
      title: "Portofolio Tugas, Job Sheet & Bukti PKL Murid",
      subtitle: `Dokumen Peserta Didik · Tahun Ajaran ${config.academicYear}`,
    })}

    <table class="meta">
      <tr><td style="width:155pt;font-weight:bold;">Nama Murid</td><td style="width:12pt;">:</td><td><strong>${e(student.name)}</strong></td></tr>
      <tr><td style="font-weight:bold;">NIS / Kelas</td><td>:</td><td>${e(student.nis)} / ${e(student.className)}</td></tr>
      <tr><td style="font-weight:bold;">Konsentrasi Keahlian</td><td>:</td><td>${e(student.concentration)} (${e(student.programKeahlian)})</td></tr>
      ${student.phone || student.email ? `<tr><td style="font-weight:bold;">Kontak Murid</td><td>:</td><td>${e([student.phone, student.email].filter(Boolean).join(" · "))}</td></tr>` : ""}
      <tr><td style="font-weight:bold;">Penempatan Dunia Kerja</td><td>:</td><td>${dudiSummary}</td></tr>
      <tr><td style="font-weight:bold;">Guru Pembimbing PKL</td><td>:</td><td>${e(teacher.name)}${teacher.nip ? ` (NIP. ${e(teacher.nip)})` : ""}</td></tr>
    </table>

    <h2>A. Daftar Tujuan Pembelajaran (TP) Acuan PKL</h2>
    <table>
      <thead><tr><th style="width:28pt;">No</th><th style="width:125pt;">Penilai</th><th>Rumusan Tujuan Pembelajaran</th></tr></thead>
      <tbody>${objRowsHtml}</tbody>
    </table>

    <h2>B. Tahap Memahami — Asesmen Mandiri Awal / Kesiapan PKL (${selfAssessments.length} Entri)</h2>
    ${selfAssessHtml}

    <h2>C. Tahap Mengaplikasi — Lembar Kerja / Job Sheet Peserta Didik (${jobSheets.length} Tugas)</h2>
    ${jobSheetsHtml}

    <h2>D. Tahap Merefleksi — Jurnal Refleksi Berkala Murid (${reflections.length} Entri)</h2>
    ${reflectionHtml}

    <h2>E. Tahap Akhir — Observasi Alur Bisnis &amp; Kewirausahaan (TP 3 &amp; TP 4) (${bizObs.length} Laporan)</h2>
    ${bizHtml}

    <div class="avoid-break" style="margin-top:12pt;">
      <p style="text-align:right;margin-bottom:4pt;">${e(config.cityName)}, ${e(printedDateLabel)}</p>
      <table class="ttd">
        <tr>
          <td style="width:33%;">
            Murid Peserta PKL,
            ${renderSigImg(student.signatureUrl)}
            <strong><u>${e(student.name)}</u></strong><br/>NIS. ${e(student.nis)}
          </td>
          <td style="width:34%;">
            Guru Pembimbing PKL,
            ${renderSigImg(teacher.signatureUrl)}
            <strong><u>${e(teacher.name)}</u></strong>
            ${teacher.nip ? `<br/>NIP. ${e(teacher.nip)}` : ""}
          </td>
          <td style="width:33%;">
            Instruktur Dunia Kerja,
            ${renderSigImg(primaryPlacement?.instructorSignatureUrl)}
            <strong><u>${e(primaryPlacement?.instructorName ?? "........................")}</u></strong>
            ${primaryPlacement?.dudiName ? `<br/>${e(primaryPlacement.dudiName)}` : ""}
          </td>
        </tr>
        ${
          config.headmasterName
            ? `<tr><td colspan="3" style="padding-top:12pt;">Mengetahui,<br/>Kepala ${e(teacher.schoolName)}<div style="height:44pt;">&nbsp;</div><strong><u>${e(config.headmasterName)}</u></strong>${config.headmasterNip ? `<br/>NIP. ${e(config.headmasterNip)}` : ""}</td></tr>`
            : ""
        }
      </table>
    </div>

    ${photoAppendixHtml}
    ${logbookAppendixHtml}
  `;

  return wrapWordHtmlDocument({
    title: `Tugas & Portofolio PKL - ${student.name}`,
    bodyHtml,
  });
}

export async function buildAdminPortalsWordHtml(
  payload: AdminPortalDirectoryPayload,
  scope: "ALL" | "STUDENTS" | "DUDIS" = "ALL",
  runtimeOriginBase = "",
  options?: { mode?: "table" | "cards"; includeQr?: boolean }
): Promise<string> {
  const e = escapeWordHtml;
  const { school, filters, students, dudis } = payload;
  const mode: "table" | "cards" = options?.mode === "cards" ? "cards" : "table";
  const includeQr = options?.includeQr !== false;
  const effectiveOrigin = resolveEffectiveOrigin(
    school.portalBaseUrl,
    runtimeOriginBase
  );
  const muridPortalUrl = buildFullPortalUrl(effectiveOrigin, "/murid");

  const showStudents = scope === "ALL" || scope === "STUDENTS";
  const showDudis = scope === "ALL" || scope === "DUDIS";

  const muridQr =
    includeQr && showStudents && mode === "cards"
      ? await generateQrDataUrl(muridPortalUrl, 220)
      : "";

  const dudiQrMap: Record<string, string> = {};
  if (includeQr && showDudis && dudis.length > 0) {
    const entries = await Promise.all(
      dudis.map(async (d) => {
        const fullUrl = buildFullPortalUrl(effectiveOrigin, d.portalPath);
        const qr = await generateQrDataUrl(fullUrl, 240);
        return [d.id, qr] as const;
      })
    );
    for (const [id, qr] of entries) {
      dudiQrMap[id] = qr;
    }
  }

  const activeFilterParts: string[] = [];
  if (filters.teacherId) {
    const t = payload.filterOptions.teachers.find((x) => x.id === filters.teacherId);
    activeFilterParts.push(`Guru: ${t?.name ?? filters.teacherId}`);
  }
  if (filters.className) activeFilterParts.push(`Kelas: ${filters.className}`);
  if (filters.concentration) activeFilterParts.push(`Konsentrasi: ${filters.concentration}`);
  if (filters.dudiId) {
    const d = payload.filterOptions.dudis.find((x) => x.id === filters.dudiId);
    activeFilterParts.push(`DUDI: ${d?.name ?? filters.dudiId}`);
  }
  if (filters.status && filters.status !== "ALL") activeFilterParts.push(`Status: ${filters.status}`);
  if (filters.q) activeFilterParts.push(`Pencarian: "${filters.q}"`);
  const filterSummary =
    activeFilterParts.length > 0 ? activeFilterParts.join(" · ") : "Semua Data Aktif";

  const studentRows =
    students.length === 0
      ? `<tr><td colspan="8" style="text-align:center;">Tidak ada data akun Portal Murid sesuai filter.</td></tr>`
      : students
          .map(
            (s, i) => `
          <tr>
            <td style="text-align:center;">${i + 1}.</td>
            <td>${e(s.nis)}</td>
            <td><strong>${e(s.name)}</strong><br/><em>${e(s.concentration)}</em></td>
            <td style="text-align:center;">${e(s.className)}</td>
            <td>${e(s.teacherName)}</td>
            <td>${e(s.rotationSummary)}</td>
            <td style="text-align:center;"><strong>${e(s.portalPin || "-")}</strong></td>
            <td style="text-align:center;">${s.submissionCount} Tugas · ${s.logbookCount} Jurnal</td>
          </tr>`
          )
          .join("");

  const dudiRows =
    dudis.length === 0
      ? `<tr><td colspan="${includeQr ? 9 : 8}" style="text-align:center;">Tidak ada data akun Portal DUDI sesuai filter.</td></tr>`
      : dudis
          .map((d, i) => {
            const dudiUrl = buildFullPortalUrl(effectiveOrigin, d.portalPath);
            const qrUri = dudiQrMap[d.id] || "";
            const qrCell = includeQr
              ? `<td style="text-align:center;vertical-align:middle;padding:3pt;">${
                  qrUri
                    ? `<img src="${e(qrUri)}" width="64" height="64" alt="QR ${e(
                        d.name
                      )}" style="width:64px;height:64px;display:block;margin:0 auto;border:1pt solid #cbd5e1;padding:2pt;background:#ffffff;" />`
                    : "-"
                }</td>`
              : "";
            return `
          <tr>
            <td style="text-align:center;">${i + 1}.</td>
            <td><strong>${e(d.name)}</strong><br/><em>${e(d.concentration)}</em></td>
            <td>${e(d.instructorName)}${d.instructorContact ? `<br/>${e(d.instructorContact)}` : ""}</td>
            <td>${e(d.teacherName)}</td>
            <td style="font-size:10.5pt;">${e(dudiUrl)}</td>
            ${qrCell}
            <td style="text-align:center;"><strong>${e(d.accessPin || "-")}</strong></td>
            <td style="text-align:center;">${d.studentCount} Murid</td>
            <td style="text-align:center;">${d.objectiveCount} TP · ${d.assessmentCount} Nilai</td>
          </tr>`;
          })
          .join("");

  const pairIntoTwoColRows = <T,>(
    items: T[],
    renderCell: (item: T) => string
  ): string => {
    const rows: string[] = [];
    for (let i = 0; i < items.length; i += 2) {
      const left = renderCell(items[i]);
      const right =
        i + 1 < items.length
          ? renderCell(items[i + 1])
          : `<td style="width:50%;border:none;">&nbsp;</td>`;
      rows.push(`<tr class="avoid-break">${left}${right}</tr>`);
    }
    return rows.join("");
  };

  const renderStudentCardsSection = () => {
    if (!showStudents) return "";
    if (students.length === 0) {
      return `<h2>Kartu Akses Portal Murid (0 Kartu)</h2>
      <p style="font-style:italic;">Tidak ada data akun Portal Murid sesuai filter.</p>`;
    }
    const rowsHtml = pairIntoTwoColRows(students, (s) => {
      const qrCell =
        includeQr && muridQr
          ? `<td style="width:74pt;border:none;text-align:center;vertical-align:middle;background:#ffffff;padding:3pt;">
               <img src="${e(muridQr)}" width="64" height="64" alt="QR Portal Murid" style="width:64px;height:64px;display:block;margin:0 auto;border:1pt solid #cbd5e1;background:#ffffff;padding:2px;" />
               <div style="font-size:8.5pt;font-weight:bold;margin-top:2pt;">Scan Portal</div>
             </td>`
          : "";
      return `
      <td style="width:50%;border:1.5pt dashed #334155;padding:7pt;vertical-align:top;background:#ffffff;">
        <div style="border-bottom:1pt solid #cbd5e1;padding-bottom:3pt;margin-bottom:4pt;">
          <strong style="font-size:11.5pt;">KARTU PORTAL MURID PKL</strong>
          <span style="float:right;font-size:10.5pt;">${e(s.className)}</span>
        </div>
        <div style="font-size:11pt;"><strong>Nama:</strong> ${e(s.name)}</div>
        <div style="font-size:11pt;"><strong>Konsentrasi:</strong> ${e(s.concentration)}</div>
        <div style="font-size:11pt;"><strong>DUDI:</strong> ${e(s.rotationSummary)}</div>
        <div style="font-size:11pt;margin-bottom:4pt;"><strong>Pembimbing:</strong> ${e(s.teacherName)}</div>
        <table style="width:100%;border-collapse:collapse;margin:2pt 0 0;border:1pt solid #94a3b8;background:#f1f5f9;">
          <tr>
            <td style="border:none;padding:4pt 5pt;vertical-align:middle;font-size:10pt;">
              <div>URL: <strong>${e(muridPortalUrl)}</strong></div>
              <div>NIS: <strong>${e(s.nis)}</strong> &nbsp;·&nbsp; PIN: <strong>${e(s.portalPin || "-")}</strong></div>
            </td>
            ${qrCell}
          </tr>
        </table>
      </td>`;
    });
    return `<h2>Kartu Akses Portal Murid (${students.length} Kartu — Gunting Sesuai Garis Putus)</h2>
    <table style="width:100%;border-collapse:separate;border-spacing:6pt;table-layout:fixed;">
      <tbody>${rowsHtml}</tbody>
    </table>`;
  };

  const renderDudiCardsSection = () => {
    if (!showDudis) return "";
    if (dudis.length === 0) {
      return `<h2${showStudents ? ' class="page-break"' : ""}>Kartu Akses Portal Instruktur DUDI (0 Mitra)</h2>
      <p style="font-style:italic;">Tidak ada data akun Portal Mitra DUDI sesuai filter.</p>`;
    }
    const rowsHtml = pairIntoTwoColRows(dudis, (d) => {
      const dudiUrl = buildFullPortalUrl(effectiveOrigin, d.portalPath);
      const qrUri = dudiQrMap[d.id] || "";
      const qrCell =
        includeQr && qrUri
          ? `<td style="width:86pt;border:none;text-align:center;vertical-align:middle;background:#ffffff;padding:3pt;">
               <img src="${e(qrUri)}" width="78" height="78" alt="QR Magic Link ${e(
              d.name
            )}" style="width:78px;height:78px;display:block;margin:0 auto;border:1pt solid #cbd5e1;background:#ffffff;padding:2px;" />
               <div style="font-size:8.5pt;font-weight:bold;margin-top:2pt;">Scan Magic Link</div>
             </td>`
          : "";
      return `
      <td style="width:50%;border:1.5pt dashed #334155;padding:7pt;vertical-align:top;background:#ffffff;">
        <div style="border-bottom:1pt solid #cbd5e1;padding-bottom:3pt;margin-bottom:4pt;">
          <strong style="font-size:11.5pt;">KARTU PORTAL INSTRUKTUR DUDI</strong>
          <span style="float:right;font-size:10.5pt;">${d.studentCount} Murid</span>
        </div>
        <div style="font-size:11pt;"><strong>Mitra DUDI:</strong> ${e(d.name)}</div>
        <div style="font-size:11pt;"><strong>Instruktur:</strong> ${e(d.instructorName)}</div>
        <div style="font-size:11pt;margin-bottom:4pt;"><strong>Guru Pembimbing:</strong> ${e(d.teacherName)}</div>
        <table style="width:100%;border-collapse:collapse;margin:2pt 0 0;border:1pt solid #94a3b8;background:#f1f5f9;">
          <tr>
            <td style="border:none;padding:4pt 5pt;vertical-align:middle;font-size:10pt;">
              <div style="font-weight:bold;font-size:9.5pt;">Magic Link Portal DUDI:</div>
              <div style="font-weight:bold;word-break:break-all;margin:2pt 0;">${e(dudiUrl)}</div>
              <div>PIN Akses 6-Digit: <strong>${e(d.accessPin || "-")}</strong></div>
            </td>
            ${qrCell}
          </tr>
        </table>
      </td>`;
    });
    return `<h2${showStudents ? ' class="page-break"' : ""}>Kartu Akses Portal Instruktur DUDI (${dudis.length} Mitra)</h2>
    <table style="width:100%;border-collapse:separate;border-spacing:6pt;table-layout:fixed;">
      <tbody>${rowsHtml}</tbody>
    </table>`;
  };

  const printedDateLabel = formatDateId(payload.generatedAt);
  const isLandscape = mode === "table";

  const contentSections =
    mode === "cards"
      ? `${renderStudentCardsSection()}${renderDudiCardsSection()}`
      : `${
          showStudents
            ? `<h2>A. Akun Portal Murid (${students.length} Murid) — Akses: ${e(muridPortalUrl)}</h2>
          <table>
            <thead>
              <tr>
                <th style="width:4%;">No</th>
                <th style="width:8%;">NIS</th>
                <th style="width:20%;">Nama Murid &amp; Konsentrasi</th>
                <th style="width:9%;">Kelas</th>
                <th style="width:15%;">Guru Pembimbing</th>
                <th style="width:20%;">Penempatan DUDI (TRS)</th>
                <th style="width:10%;">PIN Portal</th>
                <th style="width:14%;">Aktivitas</th>
              </tr>
            </thead>
            <tbody>${studentRows}</tbody>
          </table>`
            : ""
        }
        ${
          showDudis
            ? `<h2${showStudents ? ' class="page-break"' : ""}>B. Akun Portal Mitra DUDI (${dudis.length} Mitra) — Magic Link + PIN 6-Digit</h2>
          <table>
            <thead>
              <tr>
                <th style="width:4%;">No</th>
                <th style="width:${includeQr ? "17%" : "18%"};">Nama Mitra DUDI &amp; Konsentrasi</th>
                <th style="width:${includeQr ? "14%" : "15%"};">Instruktur &amp; Kontak</th>
                <th style="width:${includeQr ? "13%" : "14%"};">Guru Pembimbing</th>
                <th style="width:${includeQr ? "18%" : "19%"};">Magic Link Portal</th>
                ${includeQr ? `<th style="width:9%;text-align:center;">QR Akses</th>` : ""}
                <th style="width:${includeQr ? "7%" : "8%"};">PIN</th>
                <th style="width:${includeQr ? "7%" : "9%"};">Murid</th>
                <th style="width:${includeQr ? "11%" : "13%"};">Rubrik &amp; Nilai</th>
              </tr>
            </thead>
            <tbody>${dudiRows}</tbody>
          </table>`
            : ""
        }`;

  const bodyHtml = `
    ${renderWordLetterheadHtml({
      letterheadUrl: school.letterheadUrl,
      schoolName: school.name,
      schoolAddress: school.address,
      title:
        mode === "cards"
          ? "Kartu Akses Akun Portal Murid & Mitra DUDI"
          : "Daftar Akun & Kredensial Portal Murid dan Mitra DUDI",
      subtitle: `Tahun Ajaran ${school.academicYear} · Filter: ${filterSummary}`,
      landscape: isLandscape,
    })}

    ${contentSections}

    <div class="avoid-break" style="margin-top:12pt;">
      <p style="text-align:right;margin-bottom:4pt;">${e(school.cityName)}, ${e(printedDateLabel)}</p>
      <table class="ttd">
        <tr>
          <td style="width:55%;"></td>
          <td style="width:45%;">
            Mengetahui,<br/>Kepala ${e(school.name)} / Koordinator PKL
            <div style="height:44pt;">&nbsp;</div>
            <strong><u>${e(school.headmasterName || "................................................")}</u></strong>
            ${school.headmasterNip ? `<br/>NIP. ${e(school.headmasterNip)}` : ""}
          </td>
        </tr>
      </table>
    </div>
  `;

  return wrapWordHtmlDocument({
    title:
      mode === "cards"
        ? `Kartu Portal Murid & DUDI - ${school.name}`
        : `Daftar Portal Murid & DUDI - ${school.name}`,
    bodyHtml,
    landscape: isLandscape,
  });
}
