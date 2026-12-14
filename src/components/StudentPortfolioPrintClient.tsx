"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileDown, Printer } from "lucide-react";
import type { getStudentPortfolioBundle } from "@/lib/student-deliverables";
import { BRANDING_DISABLED_VALUE, isBrandingDisabled } from "@/lib/branding";
import { formatDateId, formatDateShortId } from "@/lib/format";
import { buildFullPortalUrl, resolveEffectiveOrigin } from "@/lib/portal-url";
import { PrintLetterhead } from "./BrandImages";

type Bundle = NonNullable<Awaited<ReturnType<typeof getStudentPortfolioBundle>>>;

export function StudentPortfolioPrintClient({
  bundle,
  viewerRole,
  originBase = "",
}: {
  bundle: Bundle;
  viewerRole: "STUDENT" | "TEACHER";
  originBase?: string;
}) {
  const { student, teacher, config, letterheadUrl, placements, objectives, logbooks, submissions } =
    bundle;

  const [useImageKop, setUseImageKop] = useState(!isBrandingDisabled(letterheadUrl));
  const [showSignatures, setShowSignatures] = useState(true);
  const [liveOrigin, setLiveOrigin] = useState(originBase);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setLiveOrigin(window.location.origin);
    }
  }, []);

  const effectiveOrigin = resolveEffectiveOrigin("", liveOrigin || originBase);
  const backHref =
    viewerRole === "STUDENT" ? "/murid" : `/dashboard/students/${student.id}`;
  const wordHref =
    viewerRole === "STUDENT"
      ? "/api/student-portal/export-word"
      : `/api/reports/student-portfolio/${student.id}/export-word`;

  const jobSheets = submissions.filter((s) => s.taskType === "JOB_SHEET");
  const selfAssessments = submissions.filter((s) => s.taskType === "SELF_ASSESSMENT");
  const reflections = submissions.filter((s) => s.taskType === "REFLECTION");
  const bizObs = submissions.filter((s) => s.taskType === "PORTFOLIO_BUSINESS");
  const photoAttachments = submissions.filter(
    (s) => s.attachmentMime.startsWith("image/") && Boolean(s.attachmentData)
  );

  const primaryPlacement =
    placements.find((p) => p.status === "ACTIVE") ?? placements[0] ?? null;
  const printedDateLabel = formatDateId(new Date());

  const getAttachmentUrl = (subId: string) => {
    const rel =
      viewerRole === "STUDENT"
        ? `/api/student-portal/submissions/${subId}/attachment`
        : `/api/students/${student.id}/submissions/${subId}/attachment`;
    return buildFullPortalUrl(effectiveOrigin, rel);
  };

  function renderEvidenceNote(sub: Bundle["submissions"][number]) {
    if (!sub.evidenceUrl && !sub.attachmentData) return null;
    return (
      <div className="text-[8.5pt] space-y-0.5 pt-0.5">
        {sub.evidenceUrl && (
          <p className="break-all">
            <strong>Tautan Bukti Karya:</strong> {sub.evidenceUrl}
          </p>
        )}
        {sub.attachmentData && (
          <p className="break-all">
            {sub.attachmentMime.startsWith("image/") ? (
              <>
                <strong>Lampiran Foto:</strong>{" "}
                <em>
                  Terlampir pada halaman Lampiran Bukti Foto (
                  {sub.attachmentName || "foto"})
                </em>
              </>
            ) : (
              <>
                <strong>Berkas Lampiran:</strong>{" "}
                {sub.attachmentName || "Dokumen"} ({getAttachmentUrl(sub.id)})
              </>
            )}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-12 print:bg-white print:pb-0">
      {/* Toolbar */}
      <div className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-line px-4 sm:px-6 py-3 mb-6">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-brand-950"
          >
            <ArrowLeft className="w-4 h-4" />
            {viewerRole === "STUDENT"
              ? "Kembali ke Portal Murid"
              : "Kembali ke Profil & Konsolidasi Murid"}
          </Link>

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
              href={wordHref}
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
      </div>

      {/* A4 Document Sheet */}
      <article className="print-sheet max-w-[210mm] min-h-[297mm] mx-auto bg-white border border-slate-300 shadow-md px-[14mm] py-[11mm] text-slate-900 text-[10pt] leading-[1.4]">
        <PrintLetterhead
          letterheadUrl={useImageKop ? letterheadUrl : BRANDING_DISABLED_VALUE}
          schoolName={teacher.schoolName}
          schoolAddress={teacher.schoolAddress}
          title="Portofolio Tugas, Job Sheet & Bukti PKL Murid"
          subtitle={`Dokumen Peserta Didik · Tahun Ajaran ${config.academicYear}`}
        />

        {/* Identitas */}
        <table className="w-full text-[9.5pt] mb-4 border-collapse">
          <tbody>
            <tr>
              <td className="py-0.5 w-44 font-semibold align-top">Nama Murid</td>
              <td className="py-0.5 w-3 align-top">:</td>
              <td className="py-0.5 font-bold">{student.name}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">NIS / Kelas</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">
                {student.nis} / {student.className}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">
                Konsentrasi Keahlian
              </td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">
                {student.concentration} ({student.programKeahlian})
              </td>
            </tr>
            {(student.phone || student.email) && (
              <tr>
                <td className="py-0.5 font-semibold align-top">Kontak Murid</td>
                <td className="py-0.5 align-top">:</td>
                <td className="py-0.5">
                  {[student.phone, student.email].filter(Boolean).join(" · ")}
                </td>
              </tr>
            )}
            <tr>
              <td className="py-0.5 font-semibold align-top">
                Penempatan Dunia Kerja
              </td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">
                {placements.length === 0 ? (
                  "Belum Ditempatkan"
                ) : (
                  <ul className="list-none space-y-0.5">
                    {placements.map((p) => (
                      <li key={p.id}>
                        Rotasi {p.rotationOrder}: <strong>{p.dudiName}</strong> (
                        {p.instructorName}, {formatDateShortId(p.startDate)} –{" "}
                        {formatDateShortId(p.endDate)})
                      </li>
                    ))}
                  </ul>
                )}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">
                Guru Pembimbing PKL
              </td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">
                {teacher.name}
                {teacher.nip ? ` (NIP. ${teacher.nip})` : ""}
              </td>
            </tr>
          </tbody>
        </table>

        {/* A. Daftar TP */}
        <section className="mb-4">
          <h2 className="text-[10pt] font-bold uppercase bg-slate-100 border-l-4 border-slate-900 px-2.5 py-1 mb-2">
            A. Daftar Tujuan Pembelajaran (TP) Acuan PKL
          </h2>
          <table className="print-table w-full border-collapse text-[8.8pt]">
            <thead>
              <tr className="bg-slate-50">
                <th className="border border-slate-900 px-1.5 py-1 text-center w-9">
                  No
                </th>
                <th className="border border-slate-900 px-2 py-1 text-left w-40">
                  Penilai
                </th>
                <th className="border border-slate-900 px-2 py-1 text-left">
                  Rumusan Tujuan Pembelajaran
                </th>
              </tr>
            </thead>
            <tbody>
              {objectives.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="border border-slate-900 px-2 py-2 text-center italic text-slate-500"
                  >
                    Belum ada TP terhubung.
                  </td>
                </tr>
              ) : (
                objectives.map((o, i) => (
                  <tr key={o.id}>
                    <td className="border border-slate-900 px-1.5 py-1 text-center">
                      {i + 1}.
                    </td>
                    <td className="border border-slate-900 px-2 py-1 font-semibold">
                      {o.assessorRole === "INSTRUCTOR"
                        ? `Instruktur ${o.dudiName ?? "DUDI"}`
                        : "Guru Pembimbing"}
                    </td>
                    <td className="border border-slate-900 px-2 py-1">{o.title}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        {/* B. Asesmen Mandiri (Tahap Memahami — Pertama) */}
        <section className="mb-4">
          <h2 className="text-[10pt] font-bold uppercase bg-slate-100 border-l-4 border-slate-900 px-2.5 py-1 mb-2">
            B. Tahap Memahami — Asesmen Mandiri Awal / Kesiapan PKL ({selfAssessments.length} Entri)
          </h2>
          {selfAssessments.length === 0 ? (
            <p className="text-[9pt] italic text-slate-600">
              Murid belum mengisi Asesmen Mandiri B/S.
            </p>
          ) : (
            <div className="space-y-3">
              {selfAssessments.map((s, idx) => {
                const p = s.payload as {
                  moduleTitle?: string;
                  items?: Array<{
                    category?: string;
                    statement: string;
                    answer: string;
                  }>;
                };
                return (
                  <div key={s.id} className="space-y-1">
                    <p className="text-[9pt] font-bold">
                      Asesmen #{idx + 1}: {s.title} ({formatDateShortId(s.workDate)})
                    </p>
                    <table className="print-table w-full border-collapse text-[8.5pt]">
                      <thead>
                        <tr className="bg-slate-50">
                          <th className="border border-slate-900 px-1.5 py-1 w-8 text-center">
                            No
                          </th>
                          <th className="border border-slate-900 px-2 py-1 text-left">
                            Pernyataan Kesiapan / K3LH
                          </th>
                          <th className="border border-slate-900 px-2 py-1 w-32 text-center">
                            Jawaban Murid
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {(p.items ?? []).map((it, j) => (
                          <tr key={j}>
                            <td className="border border-slate-900 px-1.5 py-1 text-center">
                              {j + 1}.
                            </td>
                            <td className="border border-slate-900 px-2 py-1">
                              {it.category && <strong>[{it.category}] </strong>}
                              {it.statement}
                            </td>
                            <td className="border border-slate-900 px-2 py-1 text-center font-bold">
                              {it.answer === "BENAR"
                                ? "Benar / Siap"
                                : "Salah / Perlu Bimbingan"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {renderEvidenceNote(s)}
                    {s.reviewerNote && (
                      <p className="text-[8.5pt] italic">
                        Catatan Guru: {s.reviewerNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* C. Job Sheet (Tahap Mengaplikasi — Kedua) */}
        <section className="mb-4">
          <h2 className="text-[10pt] font-bold uppercase bg-slate-100 border-l-4 border-slate-900 px-2.5 py-1 mb-2">
            C. Tahap Mengaplikasi — Lembar Kerja / Job Sheet Peserta Didik ({jobSheets.length} Tugas)
          </h2>
          {jobSheets.length === 0 ? (
            <p className="text-[9pt] italic text-slate-600">
              Murid belum mengisi Lembar Kerja / Job Sheet (Panduan 2026 Hal. 83–88).
            </p>
          ) : (
            <div className="space-y-2.5">
              {jobSheets.map((s, idx) => {
                const p = s.payload as {
                  briefSummary?: string;
                  k3lhChecklist?: string[];
                  toolsUsed?: string;
                  workStepsResult?: string;
                  challengesAndSolution?: string;
                };
                return (
                  <div
                    key={s.id}
                    className="avoid-break border border-slate-900 p-2.5 text-[9pt] space-y-1"
                  >
                    <div className="flex flex-wrap justify-between gap-2 border-b border-slate-300 pb-1">
                      <span className="font-bold">
                        Job Sheet #{idx + 1} (Tugas ke-{s.taskNumber}): {s.title}
                      </span>
                      <span className="text-[8.2pt]">
                        {formatDateShortId(s.workDate)} ·{" "}
                        {s.status === "REVIEWED" ? "Diperiksa Guru" : "Terkirim"}
                      </span>
                    </div>
                    <p className="text-[8.5pt]">
                      <strong>Keterkaitan TP:</strong>{" "}
                      {s.learningObjectiveTitle ?? "Tugas Umum DUDI"}
                    </p>
                    <p>
                      <strong>Brief Tugas:</strong> {p.briefSummary}
                    </p>
                    {p.toolsUsed && (
                      <p>
                        <strong>Alat/Bahan/Software:</strong> {p.toolsUsed}
                      </p>
                    )}
                    {Array.isArray(p.k3lhChecklist) && p.k3lhChecklist.length > 0 && (
                      <p>
                        <strong>Checklist K3LH:</strong> {p.k3lhChecklist.join(", ")}
                      </p>
                    )}
                    <p className="whitespace-pre-line">
                      <strong>Langkah Kerja &amp; Hasil:</strong> {p.workStepsResult}
                    </p>
                    {p.challengesAndSolution && (
                      <p>
                        <strong>Kendala &amp; Solusi:</strong>{" "}
                        {p.challengesAndSolution}
                      </p>
                    )}
                    {renderEvidenceNote(s)}
                    {s.reviewerNote && (
                      <p className="bg-slate-50 border border-slate-300 px-2 py-1 text-[8.5pt]">
                        <strong>Catatan Guru Pembimbing:</strong> {s.reviewerNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* D. Refleksi */}
        <section className="mb-4">
          <h2 className="text-[10pt] font-bold uppercase bg-slate-100 border-l-4 border-slate-900 px-2.5 py-1 mb-2">
            D. Tahap Merefleksi — Jurnal Refleksi Berkala Murid ({reflections.length} Entri)
          </h2>
          {reflections.length === 0 ? (
            <p className="text-[9pt] italic text-slate-600">
              Murid belum mengisi Jurnal Refleksi Berkala.
            </p>
          ) : (
            <div className="space-y-2">
              {reflections.map((s, idx) => {
                const p = s.payload as {
                  answers?: Array<{ question: string; answer: string }>;
                };
                return (
                  <div
                    key={s.id}
                    className="avoid-break border border-slate-900 p-2.5 text-[9pt] space-y-1.5"
                  >
                    <p className="font-bold border-b border-slate-300 pb-0.5">
                      Refleksi #{idx + 1}: {s.title} ({formatDateShortId(s.workDate)})
                    </p>
                    {(p.answers ?? []).map((qa, qIdx) => (
                      <div key={qIdx}>
                        <p className="font-semibold">
                          {qIdx + 1}. {qa.question}
                        </p>
                        <p className="whitespace-pre-line pl-3 text-slate-800">
                          {qa.answer}
                        </p>
                      </div>
                    ))}
                    {renderEvidenceNote(s)}
                    {s.reviewerNote && (
                      <p className="bg-slate-50 border border-slate-300 px-2 py-1 text-[8.5pt]">
                        <strong>Catatan Guru:</strong> {s.reviewerNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* E. Observasi Alur Bisnis */}
        <section className="mb-6">
          <h2 className="text-[10pt] font-bold uppercase bg-slate-100 border-l-4 border-slate-900 px-2.5 py-1 mb-2">
            E. Observasi Alur Bisnis &amp; Kewirausahaan — TP 3 &amp; TP 4 (
            {bizObs.length} Laporan)
          </h2>
          {bizObs.length === 0 ? (
            <p className="text-[9pt] italic text-slate-600">
              Murid belum mengisi Laporan Observasi Alur Bisnis &amp; Wirausaha.
            </p>
          ) : (
            <div className="space-y-2.5">
              {bizObs.map((s, idx) => {
                const p = s.payload as {
                  businessFlowObservation?: string;
                  teamAndSopNotes?: string;
                  portfolioSummary?: string;
                  entrepreneurshipIdea?: string;
                };
                return (
                  <div
                    key={s.id}
                    className="avoid-break border border-slate-900 p-2.5 text-[9pt] space-y-1"
                  >
                    <p className="font-bold border-b border-slate-300 pb-0.5">
                      Observasi #{idx + 1}: {s.title} (
                      {formatDateShortId(s.workDate)})
                    </p>
                    <p className="whitespace-pre-line">
                      <strong>1. Alur Bisnis DUDI (TP 4):</strong>{" "}
                      {p.businessFlowObservation}
                    </p>
                    {p.teamAndSopNotes && (
                      <p className="whitespace-pre-line">
                        <strong>2. Budaya Kerja &amp; SOP (TP 3):</strong>{" "}
                        {p.teamAndSopNotes}
                      </p>
                    )}
                    <p className="whitespace-pre-line">
                      <strong>3. Portofolio / Karya Utama:</strong>{" "}
                      {p.portfolioSummary}
                    </p>
                    <p className="whitespace-pre-line">
                      <strong>4. Gagasan Peluang Wirausaha:</strong>{" "}
                      {p.entrepreneurshipIdea}
                    </p>
                    {renderEvidenceNote(s)}
                    {s.reviewerNote && (
                      <p className="bg-slate-50 border border-slate-300 px-2 py-1 text-[8.5pt]">
                        <strong>Catatan Guru:</strong> {s.reviewerNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Tanda Tangan 3 Pihak */}
        <section className="avoid-break pt-2">
          <p className="text-right text-[9pt] mb-2">
            {config.cityName}, {printedDateLabel}
          </p>
          <div className="grid grid-cols-3 gap-4 text-center text-[9pt]">
            <div className="flex flex-col items-center">
              <p>Murid Peserta PKL,</p>
              {showSignatures && student.signatureUrl ? (
                <div className="h-14 flex items-center justify-center my-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={student.signatureUrl}
                    alt={`TTD ${student.name}`}
                    className="max-h-14 max-w-[160px] object-contain"
                  />
                </div>
              ) : (
                <div className="h-14" />
              )}
              <p className="font-bold underline">{student.name}</p>
              <p className="text-[8pt]">NIS. {student.nis}</p>
            </div>
            <div className="flex flex-col items-center">
              <p>Guru Pembimbing PKL,</p>
              {showSignatures && teacher.signatureUrl ? (
                <div className="h-14 flex items-center justify-center my-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={teacher.signatureUrl}
                    alt={`TTD ${teacher.name}`}
                    className="max-h-14 max-w-[160px] object-contain"
                  />
                </div>
              ) : (
                <div className="h-14" />
              )}
              <p className="font-bold underline">{teacher.name}</p>
              {teacher.nip && <p className="text-[8pt]">NIP. {teacher.nip}</p>}
            </div>
            <div className="flex flex-col items-center">
              <p>Instruktur Dunia Kerja,</p>
              {showSignatures && primaryPlacement?.instructorSignatureUrl ? (
                <div className="h-14 flex items-center justify-center my-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={primaryPlacement.instructorSignatureUrl}
                    alt={`TTD ${primaryPlacement.instructorName}`}
                    className="max-h-14 max-w-[160px] object-contain"
                  />
                </div>
              ) : (
                <div className="h-14" />
              )}
              <p className="font-bold underline">
                {primaryPlacement?.instructorName ?? "........................"}
              </p>
              {primaryPlacement?.dudiName && (
                <p className="text-[8pt]">{primaryPlacement.dudiName}</p>
              )}
            </div>
          </div>

          {config.headmasterName && (
            <div className="text-center text-[9pt] mt-6">
              <p>Mengetahui,</p>
              <p>Kepala {teacher.schoolName}</p>
              <div className="h-14" />
              <p className="font-bold underline">{config.headmasterName}</p>
              {config.headmasterNip && (
                <p className="text-[8pt]">NIP. {config.headmasterNip}</p>
              )}
            </div>
          )}
        </section>

        {/* LAMPIRAN 1: BUKTI FOTO KEGIATAN & KARYA (LEMBAR BARU) */}
        {photoAttachments.length > 0 && (
          <section className="print-break-before pt-4 border-t-2 border-dashed border-slate-300 mt-8 print:border-none print:mt-0 print:pt-0">
            <h2 className="text-[10.5pt] font-bold uppercase bg-slate-100 border-l-4 border-slate-900 px-2.5 py-1 mb-3">
              Lampiran: Bukti Foto Kegiatan &amp; Karya PKL ({photoAttachments.length}{" "}
              Foto)
            </h2>
            <div className="space-y-4">
              {photoAttachments.map((att, idx) => (
                <div
                  key={att.id}
                  className="avoid-break border border-slate-900 p-3 space-y-2"
                >
                  <div className="flex flex-wrap justify-between gap-2 border-b border-slate-300 pb-1 text-[9pt]">
                    <strong>
                      Lampiran Foto #{idx + 1} — {att.title}
                    </strong>
                    <span className="text-[8.2pt]">
                      {formatDateShortId(att.workDate)}
                    </span>
                  </div>
                  {att.learningObjectiveTitle && (
                    <p className="text-[8.2pt] text-slate-600">
                      TP: {att.learningObjectiveTitle}
                    </p>
                  )}
                  <div className="flex justify-center py-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={att.attachmentData}
                      alt={att.attachmentName || att.title}
                      className="max-h-[115mm] max-w-full object-contain border border-slate-200"
                    />
                  </div>
                  {att.attachmentName && (
                    <p className="text-center text-[8pt] italic text-slate-600">
                      Berkas: {att.attachmentName}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* LAMPIRAN 2: REKAP JURNAL KEGIATAN HARIAN (HANYA TAMPIL JIKA ADA ENTRI) */}
        {logbooks.length > 0 && (
          <section className="print-break-before pt-4 border-t-2 border-dashed border-slate-300 mt-8 print:border-none print:mt-0 print:pt-0">
            <h2 className="text-[10.5pt] font-bold uppercase bg-slate-100 border-l-4 border-slate-900 px-2.5 py-1 mb-2">
              Lampiran: Rekap Jurnal Kegiatan Harian PKL ({logbooks.length} Entri)
            </h2>
            <table className="print-table w-full border-collapse text-[8.5pt]">
              <thead>
                <tr className="bg-slate-50">
                  <th className="border border-slate-900 px-1.5 py-1 w-8 text-center">
                    No
                  </th>
                  <th className="border border-slate-900 px-2 py-1 w-24 text-left">
                    Tanggal
                  </th>
                  <th className="border border-slate-900 px-2 py-1 w-40 text-left">
                    Aktivitas / Tugas
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-left">
                    Uraian Pekerjaan &amp; Refleksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {logbooks.map((l, i) => (
                  <tr key={l.id}>
                    <td className="border border-slate-900 px-1.5 py-1 text-center">
                      {i + 1}.
                    </td>
                    <td className="border border-slate-900 px-2 py-1">
                      {formatDateShortId(l.activityDate)}
                    </td>
                    <td className="border border-slate-900 px-2 py-1 font-semibold">
                      {l.title}
                    </td>
                    <td className="border border-slate-900 px-2 py-1">
                      {l.description}
                      {l.reflection && (
                        <p className="mt-0.5 italic text-slate-700">
                          Refleksi: {l.reflection}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </article>
    </div>
  );
}
