"use client";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileDown,
  History,
  Lock,
  Plus,
  Printer,
  Repeat2,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Unlock,
  Wand2,
  X,
} from "lucide-react";
import type { StudentConsolidation } from "@/lib/consolidation";
import {
  calculateTaskScore,
  evaluatePredicate,
  formatScoreDisplay,
  generateDefaultFollowUp,
} from "@/lib/scoring";
import {
  formatDateShortId,
  formatDateTimeShortId,
  toIsoDateInput,
} from "@/lib/format";
import {
  FollowUpAlertBadge,
  RoleBadge,
  StatusBadge,
} from "@/components/StatusBadge";

type TriValue = 0 | 1 | null;

interface TeacherObjectiveFull {
  id: string;
  title: string;
  description: string | null;
  weight: number;
  defaultFollowUp: string | null;
  indicators: Array<{
    id: string;
    category: string | null;
    description: string;
    orderIndex: number;
  }>;
  assessments: Array<{
    id: string;
    taskNumber: number;
    assessedAt: string;
    score: number;
    predicate: string;
    notes: string | null;
    followUpRecommendation: string | null;
    details: Array<{
      indicatorId: string;
      value: number;
      note: string | null;
    }>;
  }>;
}

interface AuditLogEntry {
  id: string;
  actorRole: string;
  actorLabel: string;
  action: string;
  summary: string;
  createdAt: string;
}

interface StudentLogbookEntry {
  id: string;
  activityDate: string;
  title: string;
  description: string;
  reflection: string | null;
  placement?: {
    rotationOrder: number;
    dudi: { name: string };
  } | null;
}

interface StudentTaskSubmissionEntry {
  id: string;
  taskType: "JOB_SHEET" | "SELF_ASSESSMENT" | "REFLECTION" | "PORTFOLIO_BUSINESS";
  learningObjectiveId: string | null;
  learningObjectiveTitle: string | null;
  learningObjectiveRole: "INSTRUCTOR" | "TEACHER" | null;
  taskNumber: number;
  title: string;
  workDate: string;
  payload: Record<string, unknown>;
  evidenceUrl: string | null;
  hasAttachment?: boolean;
  attachmentName?: string;
  attachmentMime?: string;
  attachmentPreviewData?: string;
  status: "SUBMITTED" | "REVIEWED";
  reviewerNote: string | null;
  updatedAt: string;
}

export default function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [consolidation, setConsolidation] =
    useState<StudentConsolidation | null>(null);
  const [teacherObjectives, setTeacherObjectives] = useState<
    TeacherObjectiveFull[]
  >([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [studentLogbooks, setStudentLogbooks] = useState<StudentLogbookEntry[]>(
    []
  );
  const [studentSubmissions, setStudentSubmissions] = useState<
    StudentTaskSubmissionEntry[]
  >([]);
  const [submissionNotes, setSubmissionNotes] = useState<Record<string, string>>(
    {}
  );
  const [savingSubId, setSavingSubId] = useState<string | null>(null);
  const [generatingKey, setGeneratingKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<
    "consolidation" | "teacher-assess" | "attendance"
  >("consolidation");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  const [sickDays, setSickDays] = useState(0);
  const [permitDays, setPermitDays] = useState(0);
  const [absentDays, setAbsentDays] = useState(0);
  const [teacherFinalNote, setTeacherFinalNote] = useState("");
  const [instructorNoteOverride, setInstructorNoteOverride] = useState("");
  const [customDescs, setCustomDescs] = useState<Record<string, string>>({});
  const [savingMeta, setSavingMeta] = useState(false);

  const [activeLoId, setActiveLoId] = useState<string>("");
  const [activeTaskNum, setActiveTaskNum] = useState<number>(1);
  const [assessedAt, setAssessedAt] = useState<string>(
    toIsoDateInput(new Date())
  );
  const [valuesMap, setValuesMap] = useState<Record<string, TriValue>>({});
  const [highlightMissing, setHighlightMissing] = useState(false);
  const [taskNotes, setTaskNotes] = useState("");
  const [taskFollowUp, setTaskFollowUp] = useState("");
  const [savingAssess, setSavingAssess] = useState(false);

  const hydrateTaskEditor = useCallback(
    (lo: TeacherObjectiveFull | undefined, taskNum: number) => {
      if (!lo) return;
      setHighlightMissing(false);
      const existing = lo.assessments.find((a) => a.taskNumber === taskNum);
      const nextMap: Record<string, TriValue> = {};
      for (const ind of lo.indicators) {
        const hit = existing?.details.find((d) => d.indicatorId === ind.id);
        nextMap[ind.id] = hit ? (hit.value === 1 ? 1 : 0) : null;
      }
      setValuesMap(nextMap);
      setAssessedAt(
        existing ? toIsoDateInput(existing.assessedAt) : toIsoDateInput(new Date())
      );
      setTaskNotes(existing?.notes ?? "");
      setTaskFollowUp(existing?.followUpRecommendation ?? "");
    },
    []
  );

  const loadData = useCallback(
    async (preserveLoId?: string, preserveTaskNum?: number) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/students/${id}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          setFeedback({
            type: "err",
            msg: data.error ?? "Murid tidak ditemukan.",
          });
          return;
        }
        const c: StudentConsolidation = data.consolidation;
        const tos: TeacherObjectiveFull[] = data.teacherObjectives ?? [];
        setConsolidation(c);
        setTeacherObjectives(tos);
        setAuditLogs(data.auditLogs ?? []);
        setStudentLogbooks(data.studentLogbooks ?? []);
        const subs: StudentTaskSubmissionEntry[] = data.studentSubmissions ?? [];
        setStudentSubmissions(subs);
        const noteMap: Record<string, string> = {};
        for (const s of subs) {
          noteMap[s.id] = s.reviewerNote ?? "";
        }
        setSubmissionNotes(noteMap);

        setSickDays(c.attendance.sickDays);
        setPermitDays(c.attendance.permitDays);
        setAbsentDays(c.attendance.absentDays);
        setTeacherFinalNote(c.attendance.teacherFinalNote);
        setInstructorNoteOverride(c.attendance.instructorFinalNoteOverride);

        const initialDescs: Record<string, string> = {};
        for (const r of c.allRows) {
          if (r.customDescription) {
            initialDescs[r.rowKey] = r.customDescription;
          }
        }
        setCustomDescs(initialDescs);

        if (tos.length > 0) {
          const picked =
            (preserveLoId ? tos.find((t) => t.id === preserveLoId) : undefined) ??
            tos[0];
          setActiveLoId(picked.id);
          const defaultTaskNum =
            preserveTaskNum ??
            (picked.assessments.length > 0
              ? picked.assessments[picked.assessments.length - 1].taskNumber
              : 1);
          setActiveTaskNum(defaultTaskNum);
          hydrateTaskEditor(picked, defaultTaskNum);
        }
      } finally {
        setLoading(false);
      }
    },
    [id, hydrateTaskEditor]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function saveAttendanceAndDescriptions(finalize?: boolean) {
    if (!consolidation) return;
    if (
      finalize === true &&
      !consolidation.isComplete &&
      !window.confirm(
        `Progres penilaian baru ${consolidation.progress.overallAssessed}/${consolidation.progress.overallTotal} TP. Tetap finalisasi dan kunci rapor murid ini?`
      )
    ) {
      return;
    }

    setSavingMeta(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/students/${consolidation.student.id}/attendance`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sickDays,
            permitDays,
            absentDays,
            teacherFinalNote,
            instructorFinalNote: instructorNoteOverride,
            customDescriptions: customDescs,
            ...(finalize !== undefined ? { finalize } : {}),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: data.error ?? "Gagal menyimpan data." });
        return;
      }
      setFeedback({
        type: "ok",
        msg:
          finalize === true
            ? "Rapor PKL difinalisasi dan dikunci. Guru & Instruktur DUDI tidak dapat mengubah nilai sebelum kunci dibuka."
            : finalize === false
              ? "Kunci finalisasi dibuka kembali. Perubahan nilai & deskripsi kini diizinkan."
              : "Deskripsi final, rekap absensi S/I/A, dan catatan berhasil disimpan.",
      });
      await loadData(activeLoId, activeTaskNum);
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleGenerateDescription(params: {
    mode: "LOCAL" | "AI";
    targetRowKey?: string;
    includeFinalNote?: boolean;
    onlyFinalNote?: boolean;
    keyTag: string;
  }) {
    if (!consolidation || isFinalized) return;
    setGeneratingKey(params.keyTag);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/students/${consolidation.student.id}/generate-descriptions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: params.mode,
            targetRowKey: params.targetRowKey,
            includeFinalNote: params.includeFinalNote,
            onlyFinalNote: params.onlyFinalNote,
          }),
        }
      );
      const body = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          msg:
            body.error ??
            `Gagal men-generate deskripsi (${params.mode}).`,
        });
        return;
      }

      if (body.descriptions && typeof body.descriptions === "object") {
        setCustomDescs((prev) => ({ ...prev, ...body.descriptions }));
      }
      if (params.includeFinalNote && typeof body.teacherFinalNote === "string") {
        setTeacherFinalNote(body.teacherFinalNote);
      }
      const generatedCount = body.descriptions
        ? Object.keys(body.descriptions).length
        : 0;
      setFeedback({
        type: "ok",
        msg:
          params.mode === "AI"
            ? `Deskripsi ${params.targetRowKey ? "TP" : `${generatedCount} TP`} diperbarui via AI (${body.modelUsed ?? "Gemini"}). Klik "Simpan" bila sudah sesuai.`
            : `Deskripsi ${params.targetRowKey ? "TP" : params.includeFinalNote && generatedCount === 0 ? "Catatan Akhir Guru" : `${generatedCount} TP`} dirangkum otomatis secara lokal. Klik "Simpan" untuk menyimpan ke rapor.`,
      });
    } finally {
      setGeneratingKey(null);
    }
  }

  async function handleSaveSubmissionReview(
    submissionId: string,
    status: "SUBMITTED" | "REVIEWED"
  ) {
    setSavingSubId(submissionId);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/students/${id}/submissions/${submissionId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status,
            reviewerNote: submissionNotes[submissionId] ?? "",
          }),
        }
      );
      const body = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          msg: body.error ?? "Gagal menyimpan verifikasi tugas murid.",
        });
        return;
      }
      setFeedback({
        type: "ok",
        msg: "Verifikasi dan umpan balik tugas murid berhasil disimpan.",
      });
      await loadData(activeLoId, activeTaskNum);
    } finally {
      setSavingSubId(null);
    }
  }

  const isFinalized = Boolean(consolidation?.isFinalized);
  const activeLo = teacherObjectives.find((t) => t.id === activeLoId);
  const existingTaskObj = activeLo?.assessments.find(
    (a) => a.taskNumber === activeTaskNum
  );
  const totalInd = activeLo?.indicators.length ?? 0;
  const answeredInd = activeLo
    ? activeLo.indicators.filter(
        (i) => valuesMap[i.id] === 0 || valuesMap[i.id] === 1
      )
    : [];
  const unansweredCount = totalInd - answeredInd.length;
  const allAnswered = totalInd > 0 && unansweredCount === 0;
  const livePassed = answeredInd.filter((i) => valuesMap[i.id] === 1).length;
  const liveScore =
    consolidation && allAnswered
      ? calculateTaskScore(
          activeLo!.indicators.map((i) => (valuesMap[i.id] === 1 ? 1 : 0)),
          consolidation.config.roundingMode
        )
      : null;
  const liveEval =
    consolidation && liveScore !== null
      ? evaluatePredicate(liveScore, consolidation.config)
      : null;

  async function handleSaveTeacherAssessment() {
    if (!consolidation || !activeLo || isFinalized) return;
    if (unansweredCount > 0) {
      setHighlightMissing(true);
      setFeedback({
        type: "err",
        msg: `Masih ada ${unansweredCount} indikator yang belum dipilih Ya (1) atau Tidak (0).`,
      });
      return;
    }

    setSavingAssess(true);
    setFeedback(null);
    try {
      const scoreVal = liveScore ?? 0;
      const effectiveFollowUp =
        taskFollowUp.trim() ||
        generateDefaultFollowUp(
          scoreVal,
          consolidation.config,
          activeLo.defaultFollowUp,
          "TEACHER"
        );
      const res = await fetch("/api/teacher-assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: consolidation.student.id,
          learningObjectiveId: activeLo.id,
          taskNumber: activeTaskNum,
          assessedAt,
          notes: taskNotes,
          followUpRecommendation: effectiveFollowUp,
          details: activeLo.indicators.map((ind) => ({
            indicatorId: ind.id,
            value: valuesMap[ind.id] === 1 ? 1 : 0,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          msg: data.error ?? "Gagal menyimpan penilaian Guru.",
        });
        return;
      }
      setHighlightMissing(false);
      setFeedback({
        type: "ok",
        msg: `Nilai Guru (${activeLo.title.slice(
          0,
          40
        )}... — Tugas ${activeTaskNum}) disimpan: ${formatScoreDisplay(
          data.assessment.score,
          consolidation.config.roundingMode
        )} (${data.evaluation.predicate}).`,
      });
      await loadData(activeLo.id, activeTaskNum);
    } finally {
      setSavingAssess(false);
    }
  }

  async function handleDeleteTeacherTask(assessmentId: string, taskNum: number) {
    if (isFinalized) return;
    if (!window.confirm(`Hapus Tugas ${taskNum} pada TP ini?`)) return;
    const res = await fetch(`/api/teacher-assessments/${assessmentId}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setFeedback({ type: "err", msg: data.error ?? "Gagal menghapus tugas." });
      return;
    }
    setFeedback({ type: "ok", msg: `Tugas ${taskNum} berhasil dihapus.` });
    await loadData(activeLo?.id);
  }

  if (loading && !consolidation) {
    return (
      <div className="h-96 bg-white border border-line rounded-xl animate-pulse" />
    );
  }

  if (!consolidation) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-6 text-sm text-red-800 space-y-2">
        <p className="font-bold">Data murid tidak ditemukan.</p>
        <Link href="/dashboard/students" className="underline text-xs">
          Kembali ke daftar murid
        </Link>
      </div>
    );
  }

  const { student, config, placements, allRows, finalScore, finalEvaluation } =
    consolidation;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/dashboard/students"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke Data Murid
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/reports/${student.id}/export-word`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3.5 py-2 text-xs font-bold transition-colors"
          >
            <FileDown className="w-4 h-4" />
            Unduh Word (.doc)
          </a>
          <Link
            href={`/reports/${student.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-sm transition-all"
          >
            <Printer className="w-4 h-4" />
            Pratinjau &amp; Cetak PDF A4
          </Link>
        </div>
      </div>

      {/* Student Header Card */}
      <section className="rounded-2xl border border-line card-glass p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold text-brand-950">
              {student.name}
            </h1>
            <span className="font-mono text-xs bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md text-sky-900">
              NIS {student.nis}
            </span>
            <span className="text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-900 px-2 py-0.5 rounded-md">
              {student.className}
            </span>
            {consolidation.isTrsRotation && (
              <span className="inline-flex items-center gap-1 rounded-md bg-brand-gradient text-white px-2 py-0.5 text-[11px] font-bold">
                <Repeat2 className="w-3 h-3" />
                TRS · {placements.length} DUDI
              </span>
            )}
            {isFinalized && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 border border-emerald-300 text-emerald-900 px-2 py-0.5 text-[11px] font-bold">
                <Lock className="w-3 h-3" />
                Final · Terkunci
              </span>
            )}
          </div>
          <p className="text-xs text-muted">
            {student.programKeahlian} · <strong className="text-ink">{student.concentration}</strong> · Pembimbing:{" "}
            <strong className="text-ink">{consolidation.teacher.name}</strong>
          </p>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {placements.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center rounded border border-line bg-canvas px-2 py-0.5 text-[11px] text-ink"
              >
                {consolidation.isTrsRotation ? `Rotasi ${p.rotationOrder}: ` : ""}
                <strong>{p.dudiName}</strong> ({formatDateShortId(p.startDate)} –{" "}
                {formatDateShortId(p.endDate)})
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0 border-t lg:border-t-0 lg:border-l border-line pt-3 lg:pt-0 lg:pl-5">
          <div>
            <p className="text-[10px] font-bold uppercase text-muted">
              {config.aggregationMode === "WEIGHTED"
                ? "Nilai Akhir (Bobot)"
                : "Rerata Nilai Akhir"}
            </p>
            <p
              className={`text-3xl font-extrabold font-mono tabular-nums leading-none mt-1 ${
                finalEvaluation?.needsFollowUp
                  ? "text-red-700"
                  : "text-brand-950"
              }`}
            >
              {formatScoreDisplay(finalScore, config.roundingMode)}
            </p>
            {finalScore !== null && !consolidation.isComplete && (
              <span className="inline-block text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5 mt-1">
                Sementara ({consolidation.progress.overallAssessed}/
                {consolidation.progress.overallTotal} TP)
              </span>
            )}
          </div>
          <div className="space-y-1">
            <StatusBadge
              predicate={finalEvaluation?.predicate}
              needsFollowUp={finalEvaluation?.needsFollowUp}
              severity={finalEvaluation?.severity}
            />
            {consolidation.hasBelowPassingTp && (
              <div>
                <FollowUpAlertBadge compact />
              </div>
            )}
          </div>
        </div>
      </section>

      {isFinalized && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>
              <strong>Rapor Terkunci (Finalisasi):</strong> Perubahan nilai oleh
              Guru &amp; Instruktur DUDI diblokir (<code>HTTP 423</code>) untuk
              menjaga integritas dokumen cetak.
            </span>
          </div>
          <button
            type="button"
            disabled={savingMeta}
            onClick={() => saveAttendanceAndDescriptions(false)}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-500 bg-amber-50 hover:bg-amber-100 text-amber-950 px-3 py-1.5 text-xs font-bold shrink-0"
          >
            <Unlock className="w-3.5 h-3.5" />
            Buka Kunci Finalisasi
          </button>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs font-medium flex items-center justify-between ${
            feedback.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          <span>{feedback.msg}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-line pb-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setTab("consolidation")}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 morph-pill ${
            tab === "consolidation"
              ? "bg-brand-gradient text-white"
              : "text-muted hover:bg-white hover:text-brand-950"
          }`}
        >
          1. Konsolidasi TRS &amp; Deskripsi ({allRows.length} TP)
        </button>
        <button
          type="button"
          onClick={() => setTab("teacher-assess")}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 morph-pill ${
            tab === "teacher-assess"
              ? "bg-brand-gradient text-white"
              : "text-muted hover:bg-white hover:text-brand-950"
          }`}
        >
          2. Input Nilai TP Guru ({consolidation.progress.teacherAssessed}/
          {consolidation.progress.teacherTotal})
        </button>
        <button
          type="button"
          onClick={() => setTab("attendance")}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 morph-pill ${
            tab === "attendance"
              ? "bg-brand-gradient text-white"
              : "text-muted hover:bg-white hover:text-brand-950"
          }`}
        >
          3. Absensi (S/I/A), Catatan, Finalisasi &amp; Audit
        </button>
      </div>

      {/* Warning when non-uniform TP weights exist (e.g. DKV 70:30) but aggregationMode is AVERAGE */}
      {config.aggregationMode === "AVERAGE" &&
        allRows.length > 1 &&
        allRows.some(
          (r) => Math.abs(r.weight - allRows[0].weight) > 0.001
        ) && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                <strong>Perhatian Bobot TP Belum Aktif:</strong> Murid ini
                memiliki bobot TP berbeda (mis. 70% DUDI : 30% Guru), namun mode
                agregasi saat ini masih <strong>Rerata Sederhana</strong>{" "}
                (semua TP dihitung sama rata).
              </span>
            </div>
            <Link
              href="/dashboard/settings"
              className="rounded-lg border border-amber-400 bg-white hover:bg-amber-100 text-amber-950 px-3 py-1.5 text-[11px] font-bold shrink-0"
            >
              Aktifkan Pembobotan →
            </Link>
          </div>
        )}

      {/* TAB 1: CONSOLIDATION */}
      {tab === "consolidation" && (
        <section className="space-y-4">
          <div className="rounded-lg border border-brand-800/20 bg-brand-50/70 px-4 py-3 text-xs text-brand-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Aturan Auto-Deskripsi (Hal. 98):</strong> Disusun otomatis
              dari <strong>penugasan terakhir</strong>, atau gunakan Generator
              Lokal / AI untuk narasi konsolidasi 4 TP siap rapor.
            </span>
            {!isFinalized && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={generatingKey !== null}
                  onClick={() =>
                    handleGenerateDescription({
                      mode: "LOCAL",
                      includeFinalNote: true,
                      keyTag: "ALL_LOCAL",
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-brand-700/30 bg-white hover:bg-sky-50 text-brand-950 px-3 py-1.5 text-xs font-bold disabled:opacity-60"
                >
                  <Wand2 className="w-3.5 h-3.5 text-brand-700" />
                  {generatingKey === "ALL_LOCAL"
                    ? "Menyusun..."
                    : "Generate Semua (Lokal)"}
                </button>
                <button
                  type="button"
                  disabled={generatingKey !== null}
                  onClick={() =>
                    handleGenerateDescription({
                      mode: "AI",
                      includeFinalNote: true,
                      keyTag: "ALL_AI",
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 px-3 py-1.5 text-xs font-bold disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                  {generatingKey === "ALL_AI"
                    ? "Memanggil AI..."
                    : "Generate Semua (AI)"}
                </button>
                <button
                  type="button"
                  onClick={() => saveAttendanceAndDescriptions()}
                  disabled={savingMeta}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-900 hover:bg-brand-800 text-white px-3.5 py-1.5 text-xs font-bold disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingMeta ? "Menyimpan..." : "Simpan Perubahan Deskripsi"}
                </button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {allRows.map((row, idx) => {
              const currentText =
                customDescs[row.rowKey] !== undefined
                  ? customDescs[row.rowKey]
                  : row.autoDescription;
              const isCustomized =
                customDescs[row.rowKey] !== undefined &&
                customDescs[row.rowKey].trim() !== row.autoDescription.trim();

              return (
                <div
                  key={row.rowKey}
                  className={`rounded-xl border bg-white p-5 space-y-3 ${
                    row.evaluation?.needsFollowUp ? "border-red-300" : "border-line"
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-muted">
                          #{idx + 1}
                        </span>
                        <RoleBadge role={row.assessorRole} />
                        {row.dudiName && (
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-ink">
                            {consolidation.isTrsRotation && row.rotationOrder
                              ? `Rotasi ${row.rotationOrder}: `
                              : ""}
                            {row.dudiName}
                          </span>
                        )}
                        <span className="rounded bg-canvas border border-line px-1.5 py-0.5 text-[10px] font-mono text-muted">
                          Bobot {row.weight}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-brand-950">
                        {row.title}
                      </h3>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {row.tasks.length === 0 ? (
                          <span className="text-xs text-muted italic">
                            Belum ada penugasan dinilai.
                          </span>
                        ) : (
                          row.tasks.map((t) => (
                            <span
                              key={t.id}
                              title={
                                t.rubricMismatch
                                  ? `Jumlah indikator saat dinilai (${t.totalIndicators}) berbeda dengan rubrik aktif (${row.indicatorCount}).`
                                  : undefined
                              }
                              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-mono tabular-nums ${
                                t.needsFollowUp
                                  ? "border-red-200 bg-red-50 text-red-800"
                                  : "border-slate-200 bg-slate-50 text-ink"
                              }`}
                            >
                              Tugas {t.taskNumber}:{" "}
                              <strong>
                                {formatScoreDisplay(t.score, config.roundingMode)}
                              </strong>{" "}
                              ({t.passedCount}/{t.totalIndicators})
                              {t.rubricMismatch && (
                                <span className="text-amber-700 font-bold">*</span>
                              )}
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-[10px] uppercase font-bold text-muted">
                          Rerata TP
                        </p>
                        <p
                          className={`text-2xl font-extrabold font-mono tabular-nums leading-none mt-0.5 ${
                            row.evaluation?.needsFollowUp
                              ? "text-red-700"
                              : "text-brand-950"
                          }`}
                        >
                          {formatScoreDisplay(
                            row.averageScore,
                            config.roundingMode
                          )}
                        </p>
                      </div>
                      <StatusBadge
                        predicate={row.evaluation?.predicate}
                        needsFollowUp={row.evaluation?.needsFollowUp}
                        severity={row.evaluation?.severity}
                        compact
                      />
                    </div>
                  </div>

                  {row.evaluation?.needsFollowUp && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">
                          Perlu Tindak Lanjut / Pendampingan (nilai &lt;{" "}
                          {row.evaluation.followUpThreshold})
                        </p>
                        <p className="text-[11px] text-red-800 mt-0.5">
                          {row.defaultFollowUp}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-muted">
                        Deskripsi Capaian Final{" "}
                        {row.latestTaskNumber
                          ? `(basis: Tugas ${row.latestTaskNumber})`
                          : ""}
                        {isCustomized && (
                          <span className="ml-1.5 rounded bg-amber-100 text-amber-900 px-1.5 py-0.5 text-[10px] font-bold">
                            Disunting Guru
                          </span>
                        )}
                      </span>
                      {!isFinalized && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={generatingKey !== null}
                            onClick={() =>
                              handleGenerateDescription({
                                mode: "LOCAL",
                                targetRowKey: row.rowKey,
                                keyTag: `L:${row.rowKey}`,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-line bg-white hover:bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-brand-900 disabled:opacity-50"
                          >
                            <Wand2 className="w-3 h-3 text-brand-700" />
                            {generatingKey === `L:${row.rowKey}` ? "..." : "Lokal"}
                          </button>
                          <button
                            type="button"
                            disabled={generatingKey !== null}
                            onClick={() =>
                              handleGenerateDescription({
                                mode: "AI",
                                targetRowKey: row.rowKey,
                                keyTag: `A:${row.rowKey}`,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900 disabled:opacity-50"
                          >
                            <Sparkles className="w-3 h-3 text-emerald-700" />
                            {generatingKey === `A:${row.rowKey}` ? "..." : "AI"}
                          </button>
                          {isCustomized && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = { ...customDescs };
                                delete next[row.rowKey];
                                setCustomDescs(next);
                              }}
                              className="inline-flex items-center gap-1 text-brand-800 hover:underline font-semibold"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Reset
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      disabled={isFinalized}
                      value={currentText}
                      onChange={(e) =>
                        setCustomDescs({
                          ...customDescs,
                          [row.rowKey]: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-line bg-canvas focus:bg-white px-3 py-2 text-xs text-ink leading-relaxed disabled:opacity-70"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: TEACHER-ONLY ASSESSMENT (TRI-STATE) */}
      {tab === "teacher-assess" && (
        <section className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 flex items-start gap-2">
            <Lock className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
            <span>
              <strong>Isolasi Kewenangan Penilai (RBAC):</strong> Guru hanya
              dapat menilai TP berkewenangan <strong>TEACHER</strong>. Semua
              indikator wajib dipilih eksplisit (<code>Ya=1</code> atau{" "}
              <code>Tidak=0</code>) sebelum disimpan.
            </span>
          </div>

          {teacherObjectives.length === 0 ? (
            <div className="rounded-xl border border-line bg-white p-8 text-center text-sm text-muted space-y-2">
              <p>
                Belum ada TP Guru Pembimbing yang cocok persis dengan konsentrasi{" "}
                <strong>{student.concentration}</strong>.
              </p>
              <Link
                href="/dashboard/rubrics"
                className="inline-block text-xs font-bold text-brand-800 underline"
              >
                Buka Rubric Builder / Muat Template 2026 →
              </Link>
            </div>
          ) : (
            <div className="grid lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-4 space-y-2">
                {teacherObjectives.map((lo) => {
                  const active = lo.id === activeLoId;
                  const row = consolidation.teacherRows.find(
                    (r) => r.learningObjectiveId === lo.id
                  );
                  return (
                    <button
                      key={lo.id}
                      type="button"
                      onClick={() => {
                        setActiveLoId(lo.id);
                        const nextTask =
                          lo.assessments.length > 0
                            ? lo.assessments[lo.assessments.length - 1].taskNumber
                            : 1;
                        setActiveTaskNum(nextTask);
                        hydrateTaskEditor(lo, nextTask);
                      }}
                      className={`w-full text-left rounded-xl border p-4 space-y-1.5 transition-colors ${
                        active
                          ? "border-brand-800 bg-brand-50/70 shadow-xs"
                          : "border-line bg-white hover:bg-slate-50"
                      }`}
                    >
                      <p className="text-xs font-bold text-brand-950 leading-snug">
                        {lo.title}
                      </p>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted tabular-nums">
                          {lo.indicators.length} indikator ·{" "}
                          {lo.assessments.length} tugas
                        </span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            row?.evaluation?.needsFollowUp
                              ? "text-red-700"
                              : "text-brand-900"
                          }`}
                        >
                          {row?.averageScore !== null &&
                          row?.averageScore !== undefined
                            ? formatScoreDisplay(
                                row.averageScore,
                                config.roundingMode
                              )
                            : "Belum dinilai"}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeLo && (
                <div className="lg:col-span-8 rounded-xl border border-line bg-white p-5 space-y-4">
                  <div className="space-y-1 border-b border-line pb-3">
                    <h2 className="text-base font-extrabold text-brand-950">
                      {activeLo.title}
                    </h2>
                    {activeLo.description && (
                      <p className="text-xs text-muted">{activeLo.description}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {Array.from(
                        new Set([
                          ...activeLo.assessments.map((a) => a.taskNumber),
                          activeTaskNum,
                        ])
                      )
                        .sort((a, b) => a - b)
                        .map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => {
                              setActiveTaskNum(num);
                              hydrateTaskEditor(activeLo, num);
                            }}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                              activeTaskNum === num
                                ? "bg-brand-900 text-white"
                                : "border border-line bg-canvas text-ink hover:bg-slate-100"
                            }`}
                          >
                            Tugas {num}
                          </button>
                        ))}
                      {!isFinalized && (
                        <button
                          type="button"
                          onClick={() => {
                            const maxNum = activeLo.assessments.reduce(
                              (m, a) => Math.max(m, a.taskNumber),
                              0
                            );
                            const nextNum = Math.max(maxNum, activeTaskNum) + 1;
                            setActiveTaskNum(nextNum);
                            hydrateTaskEditor(activeLo, nextNum);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-brand-700/50 px-2.5 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-50"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Tugas Baru
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="date"
                        disabled={isFinalized}
                        value={assessedAt}
                        onChange={(e) => setAssessedAt(e.target.value)}
                        className="rounded-lg border border-line px-2.5 py-1.5 text-xs disabled:opacity-60"
                      />
                      {existingTaskObj && !isFinalized && (
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteTeacherTask(
                              existingTaskObj.id,
                              existingTaskObj.taskNumber
                            )
                          }
                          className="p-1.5 rounded-lg border border-line text-muted hover:text-red-700 hover:bg-red-50"
                          title="Hapus tugas ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {!isFinalized && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-canvas rounded-lg border border-line px-3 py-2">
                      <span className="text-muted tabular-nums">
                        Terisi:{" "}
                        <strong className="text-ink">
                          {answeredInd.length}/{totalInd}
                        </strong>{" "}
                        indikator
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const all1: Record<string, TriValue> = {};
                            activeLo.indicators.forEach((i) => (all1[i.id] = 1));
                            setValuesMap(all1);
                            setHighlightMissing(false);
                          }}
                          className="text-emerald-800 font-semibold hover:underline"
                        >
                          Semua Ya (1)
                        </button>
                        <span className="text-line">|</span>
                        <button
                          type="button"
                          onClick={() => {
                            const all0: Record<string, TriValue> = {};
                            activeLo.indicators.forEach((i) => (all0[i.id] = 0));
                            setValuesMap(all0);
                            setHighlightMissing(false);
                          }}
                          className="text-red-700 font-semibold hover:underline"
                        >
                          Semua 0
                        </button>
                        <span className="text-line">|</span>
                        <button
                          type="button"
                          onClick={() => {
                            const empty: Record<string, TriValue> = {};
                            activeLo.indicators.forEach(
                              (i) => (empty[i.id] = null)
                            );
                            setValuesMap(empty);
                          }}
                          className="text-muted font-semibold hover:underline"
                        >
                          Kosongkan
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    {activeLo.indicators.map((ind, idx) => {
                      const val = valuesMap[ind.id] ?? null;
                      const isMissing = val === null && highlightMissing;
                      return (
                        <div
                          key={ind.id}
                          className={`rounded-lg border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                            isMissing
                              ? "border-amber-400 bg-amber-50/70"
                              : val === 1
                                ? "border-emerald-200 bg-emerald-50/35"
                                : val === 0
                                  ? "border-red-200 bg-red-50/20"
                                  : "border-line bg-white"
                          }`}
                        >
                          <div className="flex items-start gap-2.5 text-xs">
                            <span className="font-mono font-bold text-muted w-5 shrink-0 tabular-nums">
                              {idx + 1}.
                            </span>
                            <div>
                              {ind.category && (
                                <p className="text-[10px] font-bold uppercase tracking-wider text-brand-800 mb-0.5">
                                  {ind.category}
                                </p>
                              )}
                              <p className="text-ink leading-relaxed">
                                {ind.description}
                              </p>
                              {val === null && (
                                <span className="inline-block text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded mt-1">
                                  Belum dipilih
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 shrink-0 sm:w-44">
                            <button
                              type="button"
                              disabled={isFinalized}
                              onClick={() =>
                                setValuesMap({ ...valuesMap, [ind.id]: 1 })
                              }
                              className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors disabled:opacity-65 ${
                                val === 1
                                  ? "bg-emerald-700 border-emerald-700 text-white"
                                  : "bg-white border-line text-muted hover:bg-emerald-50"
                              }`}
                            >
                              Ya (1)
                            </button>
                            <button
                              type="button"
                              disabled={isFinalized}
                              onClick={() =>
                                setValuesMap({ ...valuesMap, [ind.id]: 0 })
                              }
                              className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors disabled:opacity-65 ${
                                val === 0
                                  ? "bg-red-700 border-red-700 text-white"
                                  : "bg-white border-line text-muted hover:bg-red-50"
                              }`}
                            >
                              Tidak (0)
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div
                    className={`rounded-xl border p-4 space-y-3 ${
                      !allAnswered
                        ? "border-amber-300 bg-amber-50/50"
                        : liveEval?.needsFollowUp
                          ? "border-red-300 bg-red-50/70"
                          : "border-emerald-300 bg-emerald-50/50"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-muted">
                          Kalkulasi Tugas {activeTaskNum} ({livePassed}/{totalInd}{" "}
                          Ya · {answeredInd.length}/{totalInd} terisi)
                        </p>
                        <p
                          className={`text-3xl font-extrabold font-mono tabular-nums mt-0.5 ${
                            !allAnswered
                              ? "text-amber-800"
                              : liveEval?.needsFollowUp
                                ? "text-red-700"
                                : "text-emerald-800"
                          }`}
                        >
                          {allAnswered
                            ? formatScoreDisplay(liveScore, config.roundingMode)
                            : "—"}
                          <span className="text-sm font-medium text-muted">
                            {" "}
                            / 100
                          </span>
                        </p>
                      </div>
                      <div className="space-y-1 text-right">
                        {allAnswered ? (
                          <>
                            <StatusBadge
                              predicate={liveEval?.predicate}
                              needsFollowUp={liveEval?.needsFollowUp}
                              severity={liveEval?.severity}
                            />
                            {liveEval?.needsFollowUp && (
                              <div>
                                <FollowUpAlertBadge compact />
                              </div>
                            )}
                          </>
                        ) : (
                          <span className="inline-flex rounded-md bg-amber-100 text-amber-900 px-2.5 py-1 text-xs font-bold">
                            Sisa {unansweredCount} indikator belum dipilih
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-ink mb-1">
                          Catatan Penilaian Guru
                        </label>
                        <textarea
                          rows={2}
                          disabled={isFinalized}
                          value={taskNotes}
                          onChange={(e) => setTaskNotes(e.target.value)}
                          placeholder="Catatan hasil telaah logbook / presentasi..."
                          className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs disabled:opacity-60"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-ink mb-1">
                          Rekomendasi Tindak Lanjut (otomatis jika dikosongkan)
                        </label>
                        <textarea
                          rows={2}
                          disabled={isFinalized}
                          value={taskFollowUp}
                          onChange={(e) => setTaskFollowUp(e.target.value)}
                          placeholder={generateDefaultFollowUp(
                            liveScore ?? 0,
                            config,
                            activeLo.defaultFollowUp,
                            "TEACHER"
                          )}
                          className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs disabled:opacity-60"
                        />
                      </div>
                    </div>

                    {!isFinalized && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleSaveTeacherAssessment}
                          disabled={savingAssess}
                          className="inline-flex items-center gap-2 rounded-lg bg-brand-900 hover:bg-brand-800 text-white px-5 py-2.5 text-xs font-bold shadow-xs disabled:opacity-60"
                        >
                          <Save className="w-4 h-4" />
                          {savingAssess
                            ? "Menyimpan..."
                            : `Simpan Nilai Tugas ${activeTaskNum}`}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: ATTENDANCE, ISOLATED TRS NOTES, FINALIZATION & AUDIT LOG */}
      {tab === "attendance" && (
        <div className="w-full grid xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-6 space-y-6">
          <section className="rounded-xl border border-line bg-white p-6 space-y-5">
            <div>
              <h2 className="text-base font-extrabold text-brand-950">
                Rekap Ketidakhadiran (S/I/A) &amp; Catatan Akhir Rapor
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Dicetak langsung pada format resmi Daftar Nilai Akhir PKL (Hal.
                103–104) dan Lembar Observasi (Hal. 99).
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Sakit (hari)
                </label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  disabled={isFinalized}
                  value={sickDays}
                  onChange={(e) =>
                    setSickDays(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border border-line px-3 py-2 text-base font-mono font-bold tabular-nums disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Izin (hari)
                </label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  disabled={isFinalized}
                  value={permitDays}
                  onChange={(e) =>
                    setPermitDays(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border border-line px-3 py-2 text-base font-mono font-bold tabular-nums disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Tanpa Keterangan / Alpa
                </label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  disabled={isFinalized}
                  value={absentDays}
                  onChange={(e) =>
                    setAbsentDays(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border border-line px-3 py-2 text-base font-mono font-bold tabular-nums disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-semibold">
                  Catatan Guru Pembimbing PKL
                </label>
                {!isFinalized && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={generatingKey !== null}
                      onClick={() =>
                        handleGenerateDescription({
                          mode: "LOCAL",
                          includeFinalNote: true,
                          onlyFinalNote: true,
                          keyTag: "NOTE_LOCAL",
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-line bg-white hover:bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-brand-900 disabled:opacity-50"
                    >
                      <Wand2 className="w-3 h-3 text-brand-700" />
                      {generatingKey === "NOTE_LOCAL"
                        ? "Menyusun..."
                        : "Generate Lokal"}
                    </button>
                    <button
                      type="button"
                      disabled={generatingKey !== null}
                      onClick={() =>
                        handleGenerateDescription({
                          mode: "AI",
                          includeFinalNote: true,
                          onlyFinalNote: true,
                          keyTag: "NOTE_AI",
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900 disabled:opacity-50"
                    >
                      <Sparkles className="w-3 h-3 text-emerald-700" />
                      {generatingKey === "NOTE_AI"
                        ? "Memanggil AI..."
                        : "Generate AI"}
                    </button>
                  </div>
                )}
              </div>
              <textarea
                rows={3}
                disabled={isFinalized}
                value={teacherFinalNote}
                onChange={(e) => setTeacherFinalNote(e.target.value)}
                placeholder="Ringkasan perkembangan karakter, kedisiplinan, dan refleksi murid..."
                className="w-full rounded-lg border border-line px-3 py-2 text-sm disabled:opacity-60"
              />
            </div>

            {/* Per-Placement Isolated Instructor Notes Preview */}
            <div className="rounded-lg border border-line bg-canvas p-4 space-y-2.5">
              <p className="text-xs font-bold text-ink">
                Catatan Asli per Instruktur DUDI (Terisolasi per Rotasi TRS)
              </p>
              {placements.length === 0 ? (
                <p className="text-xs text-muted italic">
                  Belum ada penempatan DUDI.
                </p>
              ) : (
                <div className="space-y-2">
                  {placements.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-md border border-line bg-white px-3 py-2 text-xs"
                    >
                      <p className="font-semibold text-brand-900">
                        {consolidation.isTrsRotation
                          ? `Rotasi ${p.rotationOrder} — `
                          : ""}
                        {p.dudiName} ({p.instructorName}):
                      </p>
                      <p className="text-muted mt-0.5">
                        {p.instructorNote || (
                          <span className="italic">Belum diisi instruktur.</span>
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Override Gabungan Catatan Instruktur di Rapor (opsional)
              </label>
              <textarea
                rows={2}
                disabled={isFinalized}
                value={instructorNoteOverride}
                onChange={(e) => setInstructorNoteOverride(e.target.value)}
                placeholder="Kosongkan untuk otomatis menggabungkan catatan asli tiap DUDI di atas."
                className="w-full rounded-lg border border-line px-3 py-2 text-xs disabled:opacity-60"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
              {!isFinalized ? (
                <button
                  type="button"
                  onClick={() => saveAttendanceAndDescriptions()}
                  disabled={savingMeta}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-ink disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  Simpan Draf
                </button>
              ) : (
                <span className="text-xs text-emerald-800 font-semibold flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  Terkunci sejak{" "}
                  {formatDateTimeShortId(consolidation.attendance.finalizedAt)}
                </span>
              )}

              <div className="flex items-center gap-2">
                {isFinalized ? (
                  <button
                    type="button"
                    onClick={() => saveAttendanceAndDescriptions(false)}
                    disabled={savingMeta}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950 px-4 py-2.5 text-xs font-bold"
                  >
                    <Unlock className="w-4 h-4" />
                    Buka Kembali Finalisasi
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => saveAttendanceAndDescriptions(true)}
                    disabled={savingMeta}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-xs font-bold"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Finalisasi &amp; Kunci Rapor
                  </button>
                )}
                <a
                  href={`/api/reports/${student.id}/export-word`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3.5 py-2.5 text-xs font-bold"
                >
                  <FileDown className="w-4 h-4" />
                  Word (.doc)
                </a>
                <Link
                  href={`/reports/${student.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-900 hover:bg-brand-800 text-white px-4 py-2.5 text-xs font-bold"
                >
                  <Printer className="w-4 h-4" />
                  Cetak PDF A4
                </Link>
              </div>
            </div>
          </section>

          {/* Student Task Submissions from Portal Murid */}
          </div>
          <div className="xl:col-span-6 space-y-6">
          <section className="rounded-xl border border-line bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <h3 className="text-sm font-extrabold text-ink">
                  Tugas, Job Sheet &amp; Portofolio Murid (Portal Murid ·{" "}
                  {studentSubmissions.length})
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/reports/student-portfolio/${consolidation.student.id}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-900 px-3 py-1.5 text-xs font-bold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak PDF Tugas Murid
                </Link>
                <a
                  href={`/api/reports/student-portfolio/${consolidation.student.id}/export-word`}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3 py-1.5 text-xs font-bold"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Unduh Word (.doc)
                </a>
              </div>
            </div>

            {studentSubmissions.length === 0 ? (
              <p className="text-xs text-muted italic">
                Murid belum mengirimkan Tugas (Job Sheet TP DUDI, Asesmen Mandiri, Jurnal Refleksi, atau Observasi Alur Bisnis) di Portal Murid.
              </p>
            ) : (
              <div className="space-y-3">
                {studentSubmissions.map((sub) => {
                  const p = sub.payload as Record<string, unknown>;
                  return (
                    <div
                      key={sub.id}
                      className="rounded-xl border border-line bg-canvas/50 p-3.5 space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-sky-100 text-sky-900 px-2 py-0.5 text-[10px] font-bold">
                            {sub.taskType === "JOB_SHEET"
                              ? `Job Sheet #${sub.taskNumber}`
                              : sub.taskType === "SELF_ASSESSMENT"
                                ? "Asesmen Mandiri B/S"
                                : sub.taskType === "REFLECTION"
                                  ? "Jurnal Refleksi"
                                  : "Alur Bisnis & Wirausaha"}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              sub.status === "REVIEWED"
                                ? "bg-emerald-100 text-emerald-900"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {sub.status === "REVIEWED"
                              ? "Sudah Diperiksa"
                              : "Menunggu Pemeriksaan"}
                          </span>
                          <strong className="text-brand-950">{sub.title}</strong>
                        </div>
                        <span className="font-mono text-[10px] text-muted">
                          {formatDateShortId(sub.workDate)}
                        </span>
                      </div>

                      {sub.learningObjectiveTitle && (
                        <p className="text-[11px] font-semibold text-brand-700">
                          Terkait TP: {sub.learningObjectiveTitle}
                        </p>
                      )}

                      {sub.taskType === "JOB_SHEET" && (
                        <div className="space-y-1 text-ink bg-white/80 rounded-lg border border-line p-2.5">
                          <p>
                            <strong>Brief:</strong> {String(p.briefSummary ?? "-")}
                          </p>
                          {Boolean(p.toolsUsed) && (
                            <p>
                              <strong>Alat/Software:</strong> {String(p.toolsUsed)}
                            </p>
                          )}
                          <p className="whitespace-pre-line">
                            <strong>Langkah &amp; Hasil:</strong>{" "}
                            {String(p.workStepsResult ?? "-")}
                          </p>
                        </div>
                      )}

                      {sub.taskType === "SELF_ASSESSMENT" && Array.isArray(p.items) && (
                        <div className="bg-white/80 rounded-lg border border-line p-2.5 text-[11px]">
                          <p className="font-bold mb-1">
                            Ringkasan Jawaban ({p.items.length} Pernyataan):
                          </p>
                          <p className="text-muted">
                            Siap/Benar:{" "}
                            <strong>
                              {
                                p.items.filter(
                                  (it: { answer?: string }) =>
                                    it.answer === "BENAR"
                                ).length
                              }
                            </strong>{" "}
                            · Belum/Salah:{" "}
                            <strong>
                              {
                                p.items.filter(
                                  (it: { answer?: string }) =>
                                    it.answer === "SALAH"
                                ).length
                              }
                            </strong>
                          </p>
                        </div>
                      )}

                      {sub.taskType === "REFLECTION" && Array.isArray(p.answers) && (
                        <div className="space-y-1 bg-white/80 rounded-lg border border-line p-2.5">
                          {p.answers.map(
                            (
                              qa: { question?: string; answer?: string },
                              qIdx: number
                            ) => (
                              <p key={qIdx}>
                                <strong>{qa.question}:</strong> {qa.answer}
                              </p>
                            )
                          )}
                        </div>
                      )}

                      {sub.taskType === "PORTFOLIO_BUSINESS" && (
                        <div className="space-y-1 bg-white/80 rounded-lg border border-line p-2.5">
                          <p>
                            <strong>Alur Bisnis:</strong>{" "}
                            {String(p.businessFlowObservation ?? "-")}
                          </p>
                          <p>
                            <strong>Portofolio Karya:</strong>{" "}
                            {String(p.portfolioSummary ?? "-")}
                          </p>
                          <p>
                            <strong>Peluang Wirausaha:</strong>{" "}
                            {String(p.entrepreneurshipIdea ?? "-")}
                          </p>
                        </div>
                      )}

                      {sub.evidenceUrl && (
                        <p>
                          <a
                            href={sub.evidenceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-sky-700 hover:underline"
                          >
                            Buka Tautan Bukti Karya: {sub.evidenceUrl}
                          </a>
                        </p>
                      )}

                      {sub.hasAttachment && (
                        <div className="space-y-1">
                          {sub.attachmentPreviewData &&
                          sub.attachmentMime?.startsWith("image/") ? (
                            <div className="rounded-lg border border-line bg-white p-2 space-y-1">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={sub.attachmentPreviewData}
                                alt={sub.attachmentName || sub.title}
                                className="max-h-44 rounded object-contain border border-line"
                              />
                              <p className="text-[10px] text-muted">
                                Lampiran foto: {sub.attachmentName || "foto"}
                              </p>
                            </div>
                          ) : (
                            <p>
                              <a
                                href={`/api/students/${consolidation.student.id}/submissions/${sub.id}/attachment`}
                                className="inline-flex items-center gap-1 font-semibold text-brand-900 hover:underline"
                              >
                                <FileDown className="w-3.5 h-3.5" />
                                Unduh Berkas Lampiran:{" "}
                                {sub.attachmentName || "Lampiran"}
                              </a>
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <input
                          value={submissionNotes[sub.id] ?? ""}
                          onChange={(e) =>
                            setSubmissionNotes((prev) => ({
                              ...prev,
                              [sub.id]: e.target.value,
                            }))
                          }
                          placeholder="Tulis umpan balik / catatan verifikasi Guru Pembimbing..."
                          className="flex-1 rounded-lg border border-line px-2.5 py-1.5 text-xs bg-white"
                        />
                        <button
                          type="button"
                          disabled={savingSubId === sub.id}
                          onClick={() =>
                            handleSaveSubmissionReview(sub.id, "REVIEWED")
                          }
                          className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-bold disabled:opacity-50 shrink-0"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {savingSubId === sub.id
                            ? "Menyimpan..."
                            : "Verifikasi & Simpan Catatan"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Student Logbooks from Portal Murid */}
          <section className="rounded-xl border border-line bg-white p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-brand-700" />
                <h3 className="text-sm font-extrabold text-ink">
                  Jurnal Kegiatan Harian Murid (Portal Murid · {studentLogbooks.length})
                </h3>
              </div>
            </div>
            {studentLogbooks.length === 0 ? (
              <p className="text-xs text-muted italic">
                Murid belum mengisi jurnal kegiatan harian di Portal Murid.
              </p>
            ) : (
              <div className="space-y-2">
                {studentLogbooks.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-line bg-canvas/50 p-3 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-brand-950">
                        {entry.title}
                      </span>
                      <div className="flex items-center gap-2">
                        {entry.placement?.dudi?.name && (
                          <span className="rounded bg-sky-100 text-sky-900 px-1.5 py-0.5 text-[10px] font-semibold">
                            {entry.placement.dudi.name} (R{entry.placement.rotationOrder})
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-muted">
                          {formatDateShortId(entry.activityDate)}
                        </span>
                      </div>
                    </div>
                    <p className="text-ink leading-relaxed">{entry.description}</p>
                    {entry.reflection && (
                      <p className="text-[11px] text-teal-900 bg-emerald-50/70 border border-emerald-200 rounded px-2.5 py-1">
                        <strong>Refleksi Murid:</strong> {entry.reflection}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Audit Trail */}
          <section className="rounded-xl border border-line bg-white p-5 space-y-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-brand-700" />
              <h3 className="text-sm font-extrabold text-ink">
                Jejak Audit Perubahan Nilai &amp; Rapor ({auditLogs.length})
              </h3>
            </div>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-muted italic">
                Belum ada log perubahan tercatat untuk murid ini.
              </p>
            ) : (
              <div className="divide-y divide-line border border-line rounded-lg overflow-hidden">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="px-3.5 py-2.5 bg-canvas/50 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                  >
                    <div>
                      <span className="font-semibold text-ink">
                        {log.actorLabel}
                      </span>{" "}
                      <span className="text-muted">— {log.summary}</span>
                    </div>
                    <span className="font-mono text-[10px] text-muted shrink-0 tabular-nums">
                      {formatDateTimeShortId(log.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
          </div>
        </div>
      )}
    </div>
  );
}
