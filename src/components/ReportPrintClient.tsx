"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ClipboardList,
  FileDown,
  FileText,
  Printer,
  Table2,
} from "lucide-react";
import type { StudentConsolidation } from "@/lib/consolidation";
import { formatDateId, getPlacementDateRange } from "@/lib/format";
import { formatScoreDisplay } from "@/lib/scoring";
import { BRANDING_DISABLED_VALUE, isBrandingDisabled } from "@/lib/branding";
import { PrintLetterhead } from "./BrandImages";

type DocMode = "final" | "observation" | "multitask";

function formatIndexRange(indices: number[]): string {
  if (indices.length === 0) return "-";
  if (indices.length === 1) return `${indices[0]}`;
  const isContiguous = indices.every(
    (v, i) => i === 0 || v === indices[i - 1] + 1
  );
  if (isContiguous) return `${indices[0]}–${indices[indices.length - 1]}`;
  return indices.join(", ");
}

export function ReportPrintClient({
  data,
  letterheadUrl,
  printedDateIso,
}: {
  data: StudentConsolidation;
  letterheadUrl?: string | null;
  printedDateIso: string;
}) {
  const [mode, setMode] = useState<DocMode>("final");
  const [useImageKop, setUseImageKop] = useState(
    !isBrandingDisabled(letterheadUrl)
  );
  const [showSignatures, setShowSignatures] = useState(true);

  const { student, teacher, config, placements, allRows, instructorRows, teacherRows } =
    data;

  const isWeighted = config.aggregationMode === "WEIGHTED";
  const { startDate, endDate } = getPlacementDateRange(placements);

  const instructorIndices = allRows
    .map((r, i) => (r.assessorRole === "INSTRUCTOR" ? i + 1 : null))
    .filter((x): x is number => x !== null);
  const teacherIndices = allRows
    .map((r, i) => (r.assessorRole === "TEACHER" ? i + 1 : null))
    .filter((x): x is number => x !== null);

  // Deduplicate instructors for signature block (handles TRS rotation cleanly!)
  const uniqueInstructors = Array.from(
    new Map(
      placements.map((p) => [
        `${p.dudiId}:${p.instructorName}`,
        {
          dudiName: p.dudiName,
          instructorName: p.instructorName,
          rotationOrder: p.rotationOrder,
          instructorSignatureUrl: p.instructorSignatureUrl,
        },
      ])
    ).values()
  );

  // Max task number across instructor rows for Multi-Tugas recap (Hal. 64)
  const maxTaskNumber = Math.max(
    2,
    ...instructorRows.flatMap((r) => r.tasks.map((t) => t.taskNumber))
  );
  const taskCols = Array.from({ length: maxTaskNumber }, (_, i) => i + 1);

  return (
    <div className="min-h-screen bg-app-gradient py-6 px-4 print:bg-white print:p-0">
      {/* Non-printable Toolbar */}
      <div className="no-print max-w-[210mm] mx-auto mb-4 rounded-2xl border border-line card-glass px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/dashboard/students/${student.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Detail Murid
        </Link>

        <div className="flex flex-wrap items-center gap-1 bg-canvas p-1 rounded-lg border border-line">
          <button
            type="button"
            onClick={() => setMode("final")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              mode === "final"
                ? "bg-brand-gradient text-white shadow-2xs"
                : "text-muted hover:text-ink"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Daftar Nilai Akhir (Hal. 65 / 103–104)
          </button>
          <button
            type="button"
            onClick={() => setMode("observation")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              mode === "observation"
                ? "bg-brand-gradient text-white shadow-2xs"
                : "text-muted hover:text-ink"
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Lembar Observasi (Hal. 98–99)
          </button>
          <button
            type="button"
            onClick={() => setMode("multitask")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              mode === "multitask"
                ? "bg-brand-gradient text-white shadow-2xs"
                : "text-muted hover:text-ink"
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            Rekap Tugas 1..n (Hal. 64)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isBrandingDisabled(letterheadUrl) && (
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink bg-canvas border border-line rounded-lg px-2.5 py-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={useImageKop}
                onChange={(e) => setUseImageKop(e.target.checked)}
                className="rounded"
              />
              Kop Gambar
            </label>
          )}
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink bg-canvas border border-line rounded-lg px-2.5 py-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showSignatures}
              onChange={(e) => setShowSignatures(e.target.checked)}
              className="rounded"
            />
            Tampilkan TTD Digital
          </label>
          <a
            href={`/api/reports/${student.id}/export-word`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3.5 py-2 text-xs font-bold transition-colors"
          >
            <FileDown className="w-4 h-4" />
            Unduh Word (.doc)
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-sm transition-all"
          >
            <Printer className="w-4 h-4" />
            Cetak / Simpan PDF
          </button>
        </div>
      </div>

      {/* A4 Sheet */}
      <article className="print-sheet max-w-[210mm] min-h-[297mm] mx-auto bg-white border border-slate-300 shadow-md px-[14mm] py-[11mm] text-slate-900 text-[10.5pt] leading-[1.4]">
        {/* Kop Surat Resmi Sekolah */}
        <PrintLetterhead
          letterheadUrl={useImageKop ? letterheadUrl : BRANDING_DISABLED_VALUE}
          schoolName={teacher.schoolName}
          schoolAddress={teacher.schoolAddress}
          title={
            mode === "final"
              ? "Daftar Nilai Akhir Praktik Kerja Lapangan (PKL)"
              : mode === "observation"
                ? "Lembar Observasi Praktik Kerja Lapangan (PKL)"
                : "Rekap Nilai Multi-Penugasan Praktik Kerja Lapangan (PKL)"
          }
          subtitle={`Tahun Ajaran ${config.academicYear}${
            data.isTrsRotation
              ? ` · Konsolidasi Training Rotation System (${placements.length} Dunia Kerja)`
              : ""
          }`}
        />

        {/* Identitas Murid & PKL (Selaras Hal. 65, 98, 103) */}
        <table className="w-full text-[9.5pt] mb-4 border-collapse">
          <tbody>
            <tr>
              <td className="py-0.5 w-48 font-semibold align-top">Nama Murid</td>
              <td className="py-0.5 w-3 align-top">:</td>
              <td className="py-0.5 font-bold">{student.name}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">NIS / Kelas</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5 font-mono text-[9pt]">
                {student.nis} / <span className="font-sans text-[9.5pt]">{student.className}</span>
              </td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">Program Keahlian</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">{student.programKeahlian}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">Konsentrasi Keahlian</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">{student.concentration}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">Nama Dunia Kerja</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">
                {placements.length === 0 ? (
                  "—"
                ) : placements.length === 1 ? (
                  placements[0].dudiName
                ) : (
                  <ol className="list-decimal list-inside space-y-0.5">
                    {placements.map((p) => (
                      <li key={p.id}>
                        <strong>{p.dudiName}</strong> ({formatDateId(p.startDate)} s.d.{" "}
                        {formatDateId(p.endDate)})
                      </li>
                    ))}
                  </ol>
                )}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">Tanggal PKL</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">
                {startDate && endDate
                  ? `Mulai: ${formatDateId(startDate)}   |   Selesai: ${formatDateId(
                      endDate
                    )}`
                  : "—"}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">
                Nama Guru Pembimbing PKL
              </td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">
                {teacher.name}
                {teacher.nip ? ` (NIP. ${teacher.nip})` : ""}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">
                Nama Instruktur Dunia Kerja
              </td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">
                {uniqueInstructors.length === 0
                  ? "—"
                  : uniqueInstructors.length === 1
                    ? uniqueInstructors[0].instructorName
                    : uniqueInstructors
                        .map((ins) => `${ins.instructorName} (${ins.dudiName})`)
                        .join("; ")}
              </td>
            </tr>
          </tbody>
        </table>

        {/* MODE 1: DAFTAR NILAI AKHIR PKL (HAL. 65 & 103-104) */}
        {mode === "final" && (
          <>
            <table className="print-table w-full border-collapse text-[9pt] mb-3">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-900 px-2 py-1.5 text-center w-9">
                    NO.
                  </th>
                  <th className="border border-slate-900 px-2.5 py-1.5 text-left w-[33%]">
                    TUJUAN PEMBELAJARAN
                  </th>
                  {isWeighted && (
                    <th className="border border-slate-900 px-1.5 py-1.5 text-center w-12">
                      BOBOT
                    </th>
                  )}
                  <th className="border border-slate-900 px-2 py-1.5 text-center w-16">
                    NILAI
                  </th>
                  <th className="border border-slate-900 px-2.5 py-1.5 text-left">
                    DESKRIPSI
                  </th>
                </tr>
              </thead>
              <tbody>
                {allRows.map((row, idx) => (
                  <tr key={row.rowKey}>
                    <td className="border border-slate-900 px-2 py-2 text-center align-top tabular-nums">
                      {idx + 1}.
                    </td>
                    <td className="border border-slate-900 px-2.5 py-2 align-top">
                      <p className="font-medium leading-snug">{row.title}</p>
                      {data.isTrsRotation && row.dudiName && (
                        <p className="text-[7.8pt] text-slate-600 mt-0.5 italic">
                          [Rotasi {row.rotationOrder}: {row.dudiName}]
                        </p>
                      )}
                      {row.assessorRole === "TEACHER" && (
                        <p className="text-[7.8pt] text-slate-600 mt-0.5 italic">
                          [Penilai: Guru Pembimbing PKL]
                        </p>
                      )}
                    </td>
                    {isWeighted && (
                      <td className="border border-slate-900 px-1.5 py-2 text-center align-top font-mono tabular-nums">
                        {row.weight}
                      </td>
                    )}
                    <td className="border border-slate-900 px-2 py-2 text-center align-top font-mono font-bold tabular-nums">
                      <div>
                        {formatScoreDisplay(row.averageScore, config.roundingMode)}
                      </div>
                      {row.evaluation && (
                        <div className="text-[7pt] font-sans font-semibold mt-0.5">
                          ({row.evaluation.predicate})
                        </div>
                      )}
                    </td>
                    <td className="border border-slate-900 px-2.5 py-2 align-top leading-snug text-justify">
                      {row.finalDescription}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td
                    colSpan={isWeighted ? 3 : 2}
                    className="border border-slate-900 px-2.5 py-2 text-left uppercase text-[8.8pt]"
                  >
                    {isWeighted
                      ? "NILAI AKHIR BERBOBOT (Hal. 222)"
                      : "RATA-RATA NILAI"}
                  </td>
                  <td className="border border-slate-900 px-2 py-2 text-center font-mono text-[10.5pt] tabular-nums">
                    {formatScoreDisplay(data.finalScore, config.roundingMode)}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2 text-[8.8pt]">
                    Predikat Akhir:{" "}
                    <strong>
                      {data.finalEvaluation?.predicate ?? "Belum Lengkap"}
                    </strong>{" "}
                    (KKM: {config.minPassingScore}
                    {config.followUpThreshold &&
                    config.followUpThreshold !== config.minPassingScore
                      ? `, Batas TL: ${config.followUpThreshold}`
                      : ""}
                    )
                    {!data.isComplete && (
                      <span className="block text-[8pt] font-semibold mt-0.5 italic">
                        * NILAI SEMENTARA ({data.progress.overallAssessed} dari{" "}
                        {data.progress.overallTotal} TP sudah dinilai).
                      </span>
                    )}
                    {data.hasBelowPassingTp && (
                      <span className="block text-[8pt] font-semibold mt-0.5">
                        * Terdapat TP di bawah batas ketuntasan/tindak lanjut —
                        memerlukan pendampingan.
                      </span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Catatan */}
            <div className="avoid-break border border-slate-900 p-2.5 text-[9pt] mb-3">
              <p className="font-bold mb-1">Catatan:</p>
              {data.attendance.teacherFinalNote ? (
                <p className="mb-1">
                  <strong>Guru Pembimbing:</strong>{" "}
                  {data.attendance.teacherFinalNote}
                </p>
              ) : null}
              {data.attendance.instructorFinalNote ? (
                <p>
                  <strong>Instruktur Dunia Kerja:</strong>{" "}
                  {data.attendance.instructorFinalNote}
                </p>
              ) : null}
              {!data.attendance.teacherFinalNote &&
                !data.attendance.instructorFinalNote && (
                  <p className="text-slate-500 italic min-h-[24px]">—</p>
                )}
            </div>

            {/* Ketidakhadiran (Hal. 104) */}
            <div className="avoid-break mb-5">
              <table className="print-table border-collapse text-[9pt] w-72">
                <thead>
                  <tr className="bg-slate-100">
                    <th
                      colSpan={2}
                      className="border border-slate-900 px-2.5 py-1 text-left font-bold"
                    >
                      Ketidakhadiran
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-900 px-2.5 py-1 w-44">
                      Sakit
                    </td>
                    <td className="border border-slate-900 px-2.5 py-1 font-mono tabular-nums">
                      : {data.attendance.sickDays} hari
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-900 px-2.5 py-1">Izin</td>
                    <td className="border border-slate-900 px-2.5 py-1 font-mono tabular-nums">
                      : {data.attendance.permitDays} hari
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-900 px-2.5 py-1">
                      Tanpa Keterangan
                    </td>
                    <td className="border border-slate-900 px-2.5 py-1 font-mono tabular-nums">
                      : {data.attendance.absentDays} hari
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* MODE 2: LEMBAR OBSERVASI PKL (HAL. 98-99) */}
        {mode === "observation" && (
          <>
            <table className="print-table w-full border-collapse text-[9pt] mb-3">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-900 px-2 py-1.5 text-center w-9">
                    No.
                  </th>
                  <th className="border border-slate-900 px-2.5 py-1.5 text-left w-[33%]">
                    Tujuan Pembelajaran
                  </th>
                  <th className="border border-slate-900 px-2 py-1.5 text-center w-24">
                    Ketercapaian
                    <br />
                    <span className="font-normal text-[7.5pt]">(Ya / Tidak)</span>
                  </th>
                  <th className="border border-slate-900 px-2.5 py-1.5 text-left">
                    Deskripsi
                  </th>
                </tr>
              </thead>
              <tbody>
                {allRows.map((row, idx) => {
                  const achieved =
                    row.averageScore !== null &&
                    row.averageScore >= config.minPassingScore;
                  return (
                    <tr key={row.rowKey}>
                      <td className="border border-slate-900 px-2 py-2 text-center align-top tabular-nums">
                        {idx + 1}.
                      </td>
                      <td className="border border-slate-900 px-2.5 py-2 align-top">
                        <p className="font-medium">{row.title}</p>
                        {data.isTrsRotation && row.dudiName && (
                          <p className="text-[7.5pt] italic text-slate-600">
                            [Rotasi {row.rotationOrder}: {row.dudiName}]
                          </p>
                        )}
                      </td>
                      <td className="border border-slate-900 px-2 py-2 text-center align-top font-bold">
                        {row.averageScore === null ? (
                          <span className="font-normal text-slate-500">
                            Ya / Tidak
                          </span>
                        ) : achieved ? (
                          <span>Ya ✓</span>
                        ) : (
                          <span>Tidak ✗</span>
                        )}
                      </td>
                      <td className="border border-slate-900 px-2.5 py-2 align-top text-justify leading-snug">
                        {row.finalDescription}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <p className="text-[7.8pt] italic text-slate-600 mb-3">
              *Penting: Jumlah Tujuan Pembelajaran (TP) menyesuaikan tugas kerja
              (<em>job task</em>) yang ada di masing-masing dunia kerja (Panduan
              PKL SMK 2026 Hal. 98).
            </p>

            <div className="avoid-break grid grid-cols-1 gap-2 text-[9pt] mb-5">
              <div className="border border-slate-900 p-2.5 min-h-[54px]">
                <p className="font-bold text-[8.5pt] mb-1">
                  Catatan Guru Pembimbing PKL:
                </p>
                <p>{data.attendance.teacherFinalNote || "—"}</p>
              </div>
              <div className="border border-slate-900 p-2.5 min-h-[54px]">
                <p className="font-bold text-[8.5pt] mb-1">
                  Catatan Instruktur Dunia Kerja:
                </p>
                <p>{data.attendance.instructorFinalNote || "—"}</p>
              </div>
            </div>
          </>
        )}

        {/* MODE 3: REKAP MULTI-TUGAS (HAL. 64) */}
        {mode === "multitask" && (
          <div className="space-y-4 mb-5">
            <div>
              <p className="text-[9.5pt] font-bold mb-1.5">
                A. Rekap Nilai oleh Instruktur Dunia Kerja
              </p>
              <table className="print-table w-full border-collapse text-[8.5pt]">
                <thead>
                  <tr className="bg-slate-100">
                    <th
                      rowSpan={2}
                      className="border border-slate-900 px-2 py-1 text-left w-[34%]"
                    >
                      Tujuan Pembelajaran
                    </th>
                    <th
                      colSpan={taskCols.length + 1}
                      className="border border-slate-900 px-2 py-1 text-center"
                    >
                      Nilai
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-slate-900 px-2 py-1 text-left"
                    >
                      Catatan / Tindak Lanjut
                    </th>
                  </tr>
                  <tr className="bg-slate-100">
                    {taskCols.map((n) => (
                      <th
                        key={n}
                        className="border border-slate-900 px-1.5 py-1 text-center w-12"
                      >
                        Tugas {n}
                      </th>
                    ))}
                    <th className="border border-slate-900 px-1.5 py-1 text-center w-14">
                      Rerata
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {instructorRows.map((row) => {
                    const latest = row.tasks[row.tasks.length - 1];
                    return (
                      <tr key={row.rowKey}>
                        <td className="border border-slate-900 px-2 py-1.5 align-top">
                          <p className="font-medium">{row.title}</p>
                          {row.dudiName && (
                            <p className="text-[7.5pt] italic text-slate-600">
                              {data.isTrsRotation
                                ? `Rotasi ${row.rotationOrder}: `
                                : ""}
                              {row.dudiName}
                            </p>
                          )}
                        </td>
                        {taskCols.map((n) => {
                          const hit = row.tasks.find((t) => t.taskNumber === n);
                          return (
                            <td
                              key={n}
                              className="border border-slate-900 px-1.5 py-1.5 text-center font-mono tabular-nums align-top"
                            >
                              {hit
                                ? formatScoreDisplay(hit.score, config.roundingMode)
                                : "—"}
                            </td>
                          );
                        })}
                        <td className="border border-slate-900 px-1.5 py-1.5 text-center font-mono font-bold tabular-nums align-top">
                          {formatScoreDisplay(row.averageScore, config.roundingMode)}
                        </td>
                        <td className="border border-slate-900 px-2 py-1.5 align-top text-[8pt]">
                          {latest?.notes || row.defaultFollowUp || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div>
              <p className="text-[9.5pt] font-bold mb-1.5">
                B. Rekap Nilai oleh Guru Pembimbing PKL
              </p>
              <table className="print-table w-full border-collapse text-[8.5pt]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-900 px-2 py-1.5 text-left w-[48%]">
                      Tujuan Pembelajaran
                    </th>
                    <th className="border border-slate-900 px-2 py-1.5 text-center w-20">
                      Nilai Akhir
                    </th>
                    <th className="border border-slate-900 px-2 py-1.5 text-left">
                      Catatan
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {teacherRows.map((row) => {
                    const latest = row.tasks[row.tasks.length - 1];
                    return (
                      <tr key={row.rowKey}>
                        <td className="border border-slate-900 px-2 py-1.5 align-top font-medium">
                          {row.title}
                        </td>
                        <td className="border border-slate-900 px-2 py-1.5 text-center font-mono font-bold tabular-nums align-top">
                          {formatScoreDisplay(row.averageScore, config.roundingMode)}
                        </td>
                        <td className="border border-slate-900 px-2 py-1.5 align-top text-[8pt]">
                          {latest?.notes || row.defaultFollowUp || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Blok Tanda Tangan (Dinamis untuk 1 atau banyak DUDI pada TRS) */}
        <section className="avoid-break mt-6 text-[9.2pt]">
          <p className="text-right mb-4">
            {config.cityName}, {formatDateId(printedDateIso)}
          </p>
          <div className="flex flex-wrap justify-around items-end gap-x-6 gap-y-8 text-center">
            <div className="min-w-[165px] max-w-[220px] flex-1">
              <p>Guru Pembimbing PKL</p>
              {showSignatures && teacher.signatureUrl ? (
                <div className="h-16 flex items-center justify-center my-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={teacher.signatureUrl}
                    alt={`TTD ${teacher.name}`}
                    className="max-h-14 max-w-[160px] object-contain"
                  />
                </div>
              ) : (
                <div className="h-16" />
              )}
              <p className="font-bold underline">{teacher.name}</p>
              {teacher.nip && (
                <p className="text-[8pt] font-mono">NIP. {teacher.nip}</p>
              )}
            </div>

            {uniqueInstructors.length === 0 ? (
              <div className="min-w-[165px] max-w-[220px] flex-1">
                <p>Instruktur Dunia Kerja</p>
                <div className="h-16" />
                <p className="font-bold underline">
                  ..........................................
                </p>
              </div>
            ) : (
              uniqueInstructors.map((ins) => (
                <div
                  key={`${ins.dudiName}-${ins.instructorName}`}
                  className="min-w-[165px] max-w-[220px] flex-1"
                >
                  <p>
                    Instruktur Dunia Kerja
                    {uniqueInstructors.length > 1 ? ` (R${ins.rotationOrder})` : ""}
                  </p>
                  <p className="text-[7.8pt] text-slate-600">{ins.dudiName}</p>
                  {showSignatures && ins.instructorSignatureUrl ? (
                    <div className="h-14 flex items-center justify-center my-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ins.instructorSignatureUrl}
                        alt={`TTD ${ins.instructorName}`}
                        className="max-h-12 max-w-[160px] object-contain"
                      />
                    </div>
                  ) : (
                    <div className="h-12" />
                  )}
                  <p className="font-bold underline">{ins.instructorName}</p>
                </div>
              ))
            )}
          </div>
          {config.headmasterName && (
            <div className="text-center mt-5">
              <p>Mengetahui,</p>
              <p>Kepala {teacher.schoolName}</p>
              <div className="h-14" />
              <p className="font-bold underline">{config.headmasterName}</p>
              {config.headmasterNip && (
                <p className="text-[8pt] font-mono">
                  NIP. {config.headmasterNip}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Keterangan Resmi Dinamis (Hal. 65, 104, 222) */}
        <footer className="avoid-break mt-6 pt-3 border-t border-slate-300 text-[8pt] text-slate-700 space-y-0.5">
          <p className="font-bold text-slate-900">Keterangan:</p>
          <ol className="list-decimal list-inside space-y-0.5">
            <li>
              Tujuan Pembelajaran nomor {formatIndexRange(instructorIndices)}{" "}
              dinilai oleh Instruktur Dunia Kerja dari hasil observasi proses
              (skor indikator 0/1).
            </li>
            <li>
              Tujuan Pembelajaran nomor {formatIndexRange(teacherIndices)} dinilai
              oleh Guru Pembimbing PKL melalui monitoring, logbook, laporan, dan
              presentasi.
            </li>
            <li>
              {isWeighted
                ? "Pembobotan nilai akhir mengacu pada kompleksitas Tujuan Pembelajaran sesuai Panduan PKL SMK 2026 Hal. 222."
                : "Rerata nilai akhir dan deskripsinya menjadi bagian dari laporan hasil belajar (rapor) murid."}
            </li>
          </ol>
        </footer>
      </article>
    </div>
  );
}
