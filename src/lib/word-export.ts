import fs from "fs";
import path from "path";
import type { StudentConsolidation } from "./consolidation";
import { formatDateId } from "./format";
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
  body, div, p, span, td, th, li, h1, h2, h3, h4, h5 {
    font-family: "Arial Narrow", Arial, sans-serif;
    font-size: 12pt;
    line-height: 1.28;
    color: #0f172a;
  }
  body { margin: 0; padding: 0; }
  h1 { font-size: 13pt; font-weight: bold; text-align: center; text-transform: uppercase; margin: 6pt 0 2pt; }
  h2 { font-size: 12pt; font-weight: bold; background: #eef4f7; border-left: 3pt solid #0f172a; padding: 3pt 6pt; margin: 10pt 0 5pt; page-break-after: avoid; }
  h3 { font-size: 12pt; font-weight: bold; margin: 7pt 0 3pt; page-break-after: avoid; }
  h4 { font-size: 12pt; font-weight: bold; margin: 7pt 0 2pt; page-break-after: avoid; }
  p { margin: 0 0 4pt; }
  table { width: 100%; border-collapse: collapse; margin: 5pt 0 9pt; }
  th, td { border: 1pt solid #0f172a; padding: 3.5pt 5pt; vertical-align: top; }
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
${params.bodyHtml}
</body>
</html>`;
}

export function renderWordLetterheadHtml(params: {
  letterheadUrl?: string | null;
  schoolName: string;
  schoolAddress: string;
  title: string;
  subtitle?: string;
}): string {
  const e = escapeWordHtml;
  const imgUri = resolveImageToWordDataUri(params.letterheadUrl);
  const kopHtml = imgUri
    ? `<div style="text-align:center;margin-bottom:6pt;padding-bottom:4pt;border-bottom:1.5pt solid #0f172a;">
        <img src="${e(imgUri)}" alt="Kop Surat ${e(params.schoolName)}" style="width:100%;max-width:650px;height:auto;" />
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
  )}" alt="Tanda Tangan Digital" style="height:46pt;max-width:155pt;" /></div>`;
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
