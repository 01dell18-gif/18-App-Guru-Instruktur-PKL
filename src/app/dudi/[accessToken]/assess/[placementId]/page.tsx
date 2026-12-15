"use client";

import { useEffect, useState, useCallback, use, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  CloudOff,
  Lock,
  MessageSquarePlus,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  calculateTaskScore,
  evaluatePredicate,
  formatScoreDisplay,
  generateAutoDescription,
  generateDefaultFollowUp,
  type PredicateEvaluation,
  type ScoringConfig,
} from "@/lib/scoring";
import { toIsoDateInput } from "@/lib/format";
import { FollowUpAlertBadge, StatusBadge } from "@/components/StatusBadge";

type TriValue = 0 | 1 | null;

interface IndicatorData {
  id: string;
  category: string | null;
  description: string;
  orderIndex: number;
}

interface TaskData {
  id: string;
  taskNumber: number;
  assessedAt: string;
  score: number;
  rubricMismatch?: boolean;
  evaluation: PredicateEvaluation;
  notes: string;
  followUpRecommendation: string;
  details: Array<{
    indicatorId: string;
    value: 0 | 1;
    note: string;
  }>;
}

interface ObjectiveData {
  id: string;
  title: string;
  description: string | null;
  weight: number;
  defaultFollowUp: string | null;
  indicators: IndicatorData[];
  tasks: TaskData[];
  averageScore: number | null;
  evaluation: PredicateEvaluation | null;
  autoDescription: string;
}

interface PlacementPayload {
  dudi: {
    id: string;
    name: string;
    instructorName: string;
    schoolName: string;
  };
  config: ScoringConfig;
  placement: {
    id: string;
    jobTitle: string;
    startDate: string;
    endDate: string;
    status: string;
    rotationOrder: number;
    isFinalized: boolean;
    finalizedAt: string | null;
    student: {
      id: string;
      nis: string;
      name: string;
      className: string;
      concentration: string;
      programKeahlian: string;
    };
    instructorFinalNote: string;
  };
  objectives: ObjectiveData[];
}

interface LocalDraft {
  savedAt: number;
  assessedAt: string;
  valuesMap: Record<string, TriValue>;
  notesMap: Record<string, string>;
  taskNotes: string;
  taskFollowUp: string;
}

function getDraftKey(placementId: string, loId: string, taskNum: number) {
  return `sim_pkl_dudi_draft:v1:${placementId}:${loId}:${taskNum}`;
}

function readDraft(key: string): LocalDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalDraft;
    if (!parsed || typeof parsed !== "object" || !parsed.valuesMap) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeDraft(key: string, draft: LocalDraft) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

function removeDraft(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export default function DudiAssessPlacementPage({
  params,
}: {
  params: Promise<{ accessToken: string; placementId: string }>;
}) {
  const { accessToken, placementId } = use(params);
  const router = useRouter();

  const [payload, setPayload] = useState<PlacementPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(
    null
  );

  const [activeLoId, setActiveLoId] = useState<string>("");
  const [activeTaskNum, setActiveTaskNum] = useState<number>(1);
  const [assessedAt, setAssessedAt] = useState<string>(
    toIsoDateInput(new Date())
  );
  const [valuesMap, setValuesMap] = useState<Record<string, TriValue>>({});
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [openNoteIds, setOpenNoteIds] = useState<Record<string, boolean>>({});
  const [taskNotes, setTaskNotes] = useState("");
  const [taskFollowUp, setTaskFollowUp] = useState("");
  const [highlightMissing, setHighlightMissing] = useState(false);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const [finalNote, setFinalNote] = useState("");
  const [savingFinalNote, setSavingFinalNote] = useState(false);

  const hydrateTask = useCallback(
    (
      lo: ObjectiveData | undefined,
      taskNum: number,
      isFinalized: boolean,
      skipDraft = false
    ) => {
      if (!lo) return;
      setHighlightMissing(false);
      setDirty(false);

      const draftKey = getDraftKey(placementId, lo.id, taskNum);
      const draft = !isFinalized && !skipDraft ? readDraft(draftKey) : null;

      if (draft) {
        const nextVal: Record<string, TriValue> = {};
        const nextNotes: Record<string, string> = {};
        const nextOpen: Record<string, boolean> = {};
        for (const ind of lo.indicators) {
          const dv = draft.valuesMap[ind.id];
          nextVal[ind.id] = dv === 1 ? 1 : dv === 0 ? 0 : null;
          nextNotes[ind.id] = draft.notesMap?.[ind.id] ?? "";
          if (nextNotes[ind.id]) nextOpen[ind.id] = true;
        }
        setValuesMap(nextVal);
        setNotesMap(nextNotes);
        setOpenNoteIds(nextOpen);
        setAssessedAt(draft.assessedAt || toIsoDateInput(new Date()));
        setTaskNotes(draft.taskNotes ?? "");
        setTaskFollowUp(draft.taskFollowUp ?? "");
        setRestoredDraft(true);
        return;
      }

      setRestoredDraft(false);
      const existing = lo.tasks.find((t) => t.taskNumber === taskNum);
      const nextVal: Record<string, TriValue> = {};
      const nextNotes: Record<string, string> = {};
      const nextOpen: Record<string, boolean> = {};
      for (const ind of lo.indicators) {
        const hit = existing?.details.find((d) => d.indicatorId === ind.id);
        // Tri-state: saved tasks populate 0/1; NEW indicators start as null (belum dipilih)
        nextVal[ind.id] = hit ? (hit.value === 1 ? 1 : 0) : null;
        nextNotes[ind.id] = hit?.note ?? "";
        if (hit?.note) nextOpen[ind.id] = true;
      }
      setValuesMap(nextVal);
      setNotesMap(nextNotes);
      setOpenNoteIds(nextOpen);
      setAssessedAt(
        existing ? toIsoDateInput(existing.assessedAt) : toIsoDateInput(new Date())
      );
      setTaskNotes(existing?.notes ?? "");
      setTaskFollowUp(existing?.followUpRecommendation ?? "");
    },
    [placementId]
  );

  const loadData = useCallback(
    async (
      preserveLoId?: string,
      preserveTaskNum?: number,
      skipDraft = false
    ) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/dudi/${accessToken}/placements/${placementId}`,
          { cache: "no-store" }
        );
        if (res.status === 401) {
          router.replace(`/dudi/${accessToken}`);
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Gagal memuat lembar penilaian.");
          return;
        }
        const loaded = data as PlacementPayload;
        setPayload(loaded);
        setFinalNote(loaded.placement.instructorFinalNote ?? "");

        if (loaded.objectives.length > 0) {
          const picked =
            loaded.objectives.find((o) => o.id === preserveLoId) ??
            loaded.objectives[0];
          setActiveLoId(picked.id);
          const taskNum =
            preserveTaskNum ??
            (picked.tasks.length > 0
              ? picked.tasks[picked.tasks.length - 1].taskNumber
              : 1);
          setActiveTaskNum(taskNum);
          hydrateTask(
            picked,
            taskNum,
            loaded.placement.isFinalized,
            skipDraft
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [accessToken, placementId, router, hydrateTask]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Auto-save dirty form state to localStorage so poor signal / page reload never wipes scores
  useEffect(() => {
    if (!dirty || !activeLoId || !payload || payload.placement.isFinalized) {
      return;
    }
    const key = getDraftKey(placementId, activeLoId, activeTaskNum);
    writeDraft(key, {
      savedAt: Date.now(),
      assessedAt,
      valuesMap,
      notesMap,
      taskNotes,
      taskFollowUp,
    });
  }, [
    dirty,
    placementId,
    activeLoId,
    activeTaskNum,
    assessedAt,
    valuesMap,
    notesMap,
    taskNotes,
    taskFollowUp,
    payload,
  ]);

  const activeLo = payload?.objectives.find((o) => o.id === activeLoId);
  const existingTask = activeLo?.tasks.find(
    (t) => t.taskNumber === activeTaskNum
  );
  const isFinalized = Boolean(payload?.placement.isFinalized);

  const groupedIndicators = useMemo(() => {
    if (!activeLo) return [];
    const groups: Array<{ category: string; items: IndicatorData[] }> = [];
    for (const ind of activeLo.indicators) {
      const cat = ind.category?.trim() || "Indikator Unjuk Kerja";
      const last = groups[groups.length - 1];
      if (last && last.category === cat) {
        last.items.push(ind);
      } else {
        groups.push({ category: cat, items: [ind] });
      }
    }
    return groups;
  }, [activeLo]);

  const liveTotal = activeLo?.indicators.length ?? 0;
  const answeredIndicators = activeLo
    ? activeLo.indicators.filter(
        (ind) => valuesMap[ind.id] === 0 || valuesMap[ind.id] === 1
      )
    : [];
  const unansweredIndicators = activeLo
    ? activeLo.indicators.filter(
        (ind) => valuesMap[ind.id] !== 0 && valuesMap[ind.id] !== 1
      )
    : [];
  const liveAnsweredCount = answeredIndicators.length;
  const liveUnansweredCount = unansweredIndicators.length;
  const allAnswered = liveTotal > 0 && liveUnansweredCount === 0;
  const livePassed = answeredIndicators.filter(
    (ind) => valuesMap[ind.id] === 1
  ).length;
  const liveScore =
    payload && allAnswered
      ? calculateTaskScore(
          activeLo!.indicators.map((i) => (valuesMap[i.id] === 1 ? 1 : 0)),
          payload.config.roundingMode
        )
      : null;
  const liveEval =
    payload && liveScore !== null && allAnswered
      ? evaluatePredicate(liveScore, payload.config)
      : null;

  const liveAutoDesc =
    activeLo && allAnswered
      ? generateAutoDescription(
          activeLo.indicators.map((ind) => ({
            value: valuesMap[ind.id] === 1 ? 1 : 0,
            description: ind.description,
            category: ind.category,
          }))
        )
      : `Lengkapi ${liveUnansweredCount} indikator yang belum dipilih untuk melihat pratinjau auto-deskripsi.`;

  async function handleSaveAssessment() {
    if (!payload || !activeLo || isFinalized) return;

    if (liveUnansweredCount > 0) {
      setHighlightMissing(true);
      setToast({
        type: "err",
        msg: `Masih ada ${liveUnansweredCount} indikator belum dipilih Ya (1) atau Tidak (0). Lengkapi semua kartu bertanda kuning sebelum menyimpan.`,
      });
      const firstId = unansweredIndicators[0]?.id;
      if (firstId) {
        const el = document.getElementById(`ind-card-${firstId}`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    setSaving(true);
    setToast(null);
    try {
      const scoreVal = liveScore ?? 0;
      const effectiveFollowUp =
        taskFollowUp.trim() ||
        generateDefaultFollowUp(
          scoreVal,
          payload.config,
          activeLo.defaultFollowUp,
          "INSTRUCTOR"
        );

      const res = await fetch(`/api/dudi/${accessToken}/assessments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          placementId: payload.placement.id,
          learningObjectiveId: activeLo.id,
          taskNumber: activeTaskNum,
          assessedAt,
          notes: taskNotes,
          followUpRecommendation: effectiveFollowUp,
          details: activeLo.indicators.map((ind) => ({
            indicatorId: ind.id,
            value: valuesMap[ind.id] === 1 ? 1 : 0,
            note: notesMap[ind.id]?.trim() || null,
          })),
        }),
      });
      if (res.status === 401) {
        router.replace(`/dudi/${accessToken}`);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setToast({
          type: "err",
          msg: data.error ?? "Gagal menyimpan penilaian.",
        });
        return;
      }
      removeDraft(getDraftKey(placementId, activeLo.id, activeTaskNum));
      setDirty(false);
      setRestoredDraft(false);
      setHighlightMissing(false);
      setToast({
        type: "ok",
        msg: `Tersimpan! Tugas ${activeTaskNum}: ${formatScoreDisplay(
          data.assessment.score,
          payload.config.roundingMode
        )} (${data.evaluation.predicate}).`,
      });
      await loadData(activeLo.id, activeTaskNum, true);
    } catch {
      setToast({
        type: "err",
        msg: "Koneksi terputus. Isian Anda aman tersimpan sebagai draf lokal di perangkat ini — coba simpan lagi saat sinyal kembali.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteTask() {
    if (!existingTask || !activeLo || isFinalized) return;
    if (!window.confirm(`Hapus Tugas ${existingTask.taskNumber}?`)) return;
    const res = await fetch(
      `/api/dudi/${accessToken}/assessments/${existingTask.id}`,
      { method: "DELETE" }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setToast({ type: "err", msg: data.error ?? "Gagal menghapus tugas." });
      return;
    }
    removeDraft(getDraftKey(placementId, activeLo.id, existingTask.taskNumber));
    setToast({
      type: "ok",
      msg: `Tugas ${existingTask.taskNumber} telah dihapus.`,
    });
    await loadData(activeLo.id, undefined, true);
  }

  async function handleSaveFinalNote() {
    if (!payload || isFinalized) return;
    setSavingFinalNote(true);
    setToast(null);
    try {
      const res = await fetch(`/api/dudi/${accessToken}/final-note`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          placementId: payload.placement.id,
          instructorFinalNote: finalNote,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast({
          type: "err",
          msg: data.error ?? "Gagal menyimpan catatan akhir.",
        });
        return;
      }
      setToast({
        type: "ok",
        msg: `Catatan akhir khusus ${payload.dudi.name} berhasil disimpan.`,
      });
    } finally {
      setSavingFinalNote(false);
    }
  }

  if (loading && !payload) {
    return (
      <div className="min-h-screen bg-canvas p-4 max-w-2xl mx-auto space-y-4 animate-pulse">
        <div className="h-14 bg-white rounded-xl border border-line" />
        <div className="h-40 bg-white rounded-xl border border-line" />
        <div className="h-64 bg-white rounded-xl border border-line" />
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div className="min-h-screen bg-canvas p-4 flex items-center justify-center">
        <div className="max-w-md w-full rounded-2xl border border-red-300 bg-white p-6 space-y-3 text-center">
          <p className="text-sm font-bold text-red-800">{error}</p>
          <Link
            href={`/dudi/${accessToken}`}
            className="inline-block rounded-lg bg-brand-900 text-white px-4 py-2 text-xs font-bold"
          >
            Kembali ke Daftar Murid
          </Link>
        </div>
      </div>
    );
  }

  const { dudi, config, placement, objectives } = payload;
  const taskNumbers = activeLo
    ? Array.from(
        new Set([...activeLo.tasks.map((t) => t.taskNumber), activeTaskNum])
      ).sort((a, b) => a - b)
    : [1];

  return (
    <div className="min-h-screen bg-app-gradient pb-48 lg:pb-28">
      {/* Flat Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-white text-ink border-b border-line">
        <div className="h-[3px] w-full bg-accent-strip" />
        <div className="w-full px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3">
          <Link
            href={`/dudi/${accessToken}`}
            className="p-2 -ml-2 rounded-xl hover:bg-slate-100 text-ink shrink-0"
            aria-label="Kembali ke daftar murid"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="text-sm font-extrabold leading-tight truncate text-brand-950">
              {placement.student.name}
            </h1>
            <p className="text-[11px] text-muted truncate">
              {placement.student.className} · {dudi.name}
            </p>
          </div>
          <span className="text-[10px] font-mono font-bold bg-brand-50 border border-brand-100 text-brand-900 px-2.5 py-1 rounded-lg shrink-0 tabular-nums">
            KKM {config.minPassingScore}
          </span>
        </div>
      </header>

      <main className="w-full px-4 sm:px-6 lg:px-8 pt-5 space-y-4">
        {isFinalized && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-950 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Rapor Murid Sudah Difinalisasi &amp; Terkunci</p>
              <p className="text-[11px] text-emerald-900 mt-0.5">
                Anda hanya dapat melihat riwayat nilai (mode baca). Hubungi Guru
                Pembimbing jika perlu membuka kunci untuk revisi.
              </p>
            </div>
          </div>
        )}

        {restoredDraft && !isFinalized && activeLo && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <CloudOff className="w-4 h-4 shrink-0 text-amber-700" />
              Draf lokal (belum terkirim) dipulihkan otomatis.
            </span>
            <button
              type="button"
              onClick={() => {
                removeDraft(getDraftKey(placementId, activeLo.id, activeTaskNum));
                hydrateTask(activeLo, activeTaskNum, isFinalized, true);
              }}
              className="text-[11px] font-bold underline shrink-0"
            >
              Buang Draf
            </button>
          </div>
        )}

        {toast && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 ${
              toast.type === "ok"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-red-300 bg-red-50 text-red-800"
            }`}
          >
            <span className="flex items-center gap-1.5">
              {toast.type === "ok" && (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              {toast.msg}
            </span>
            <button type="button" onClick={() => setToast(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {objectives.length === 0 ? (
          <div className="rounded-2xl border border-line bg-white p-8 text-center text-sm text-muted">
            Guru Pembimbing belum menambahkan Tujuan Pembelajaran (TP) untuk{" "}
            <strong>{dudi.name}</strong>.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 xl:col-span-4 lg:sticky lg:top-20 space-y-4">
            {/* TP Picker */}
            <section className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted px-0.5">
                Pilih Tujuan Pembelajaran ({objectives.length} TP DUDI)
              </p>
              <div className="grid gap-2">
                {objectives.map((lo, idx) => {
                  const isActive = lo.id === activeLoId;
                  const below = lo.evaluation?.needsFollowUp;
                  return (
                    <button
                      key={lo.id}
                      type="button"
                      onClick={() => {
                        setActiveLoId(lo.id);
                        const nextTask =
                          lo.tasks.length > 0
                            ? lo.tasks[lo.tasks.length - 1].taskNumber
                            : 1;
                        setActiveTaskNum(nextTask);
                        hydrateTask(lo, nextTask, isFinalized);
                      }}
                      className={`w-full text-left rounded-xl border p-3.5 transition-colors flex items-start justify-between gap-3 ${
                        isActive
                          ? "border-brand-800 bg-brand-50 shadow-xs ring-1 ring-brand-800/30"
                          : below
                            ? "border-red-200 bg-white hover:bg-red-50/40"
                            : "border-line bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[10px] font-bold uppercase text-brand-800">
                          TP {idx + 1} · {lo.indicators.length} indikator ·{" "}
                          {lo.tasks.length} tugas
                        </p>
                        <p className="text-xs font-bold text-brand-950 leading-snug">
                          {lo.title}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`text-base font-extrabold font-mono tabular-nums leading-none ${
                            below ? "text-red-700" : "text-brand-950"
                          }`}
                        >
                          {formatScoreDisplay(
                            lo.averageScore,
                            config.roundingMode
                          )}
                        </p>
                        <p className="text-[9px] text-muted mt-0.5">Rerata</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Active TP Multi-Task Switcher */}
            {activeLo && (
              <section className="rounded-2xl border border-line bg-white p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
                      Lembar Observasi Penugasan
                    </p>
                    <h2 className="text-sm font-extrabold text-brand-950 leading-snug mt-0.5">
                      {activeLo.title}
                    </h2>
                  </div>
                  {activeLo.averageScore !== null && (
                    <div className="text-right shrink-0 bg-canvas border border-line rounded-lg px-2.5 py-1">
                      <p className="text-[9px] uppercase font-bold text-muted">
                        Rerata TP
                      </p>
                      <p
                        className={`text-sm font-extrabold font-mono tabular-nums ${
                          activeLo.evaluation?.needsFollowUp
                            ? "text-red-700"
                            : "text-brand-950"
                        }`}
                      >
                        {formatScoreDisplay(
                          activeLo.averageScore,
                          config.roundingMode
                        )}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {taskNumbers.map((num) => {
                    const hit = activeLo.tasks.find((t) => t.taskNumber === num);
                    const selected = num === activeTaskNum;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => {
                          setActiveTaskNum(num);
                          hydrateTask(activeLo, num, isFinalized);
                        }}
                        className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors border ${
                          selected
                            ? "bg-brand-900 border-brand-900 text-white"
                            : hit?.evaluation.needsFollowUp
                              ? "bg-red-50 border-red-200 text-red-800"
                              : "bg-canvas border-line text-ink"
                        }`}
                      >
                        Tugas {num}
                        {hit && (
                          <span className="ml-1 font-mono opacity-85">
                            ({formatScoreDisplay(hit.score, config.roundingMode)})
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {!isFinalized && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextNum =
                          Math.max(
                            0,
                            ...activeLo.tasks.map((t) => t.taskNumber),
                            activeTaskNum
                          ) + 1;
                        setActiveTaskNum(nextNum);
                        hydrateTask(activeLo, nextNum, isFinalized);
                      }}
                      className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-dashed border-brand-700/60 bg-brand-50/50 text-brand-900 px-3 py-2 text-xs font-bold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tugas Baru
                    </button>
                  )}
                </div>

                {existingTask?.rubricMismatch && (
                  <p className="text-[11px] rounded-lg bg-amber-50 border border-amber-200 text-amber-900 px-2.5 py-1.5">
                    <strong>Info Rubrik:</strong> Tugas {existingTask.taskNumber}{" "}
                    sebelumnya dinilai saat jumlah indikator berbeda. Indikator
                    baru berstatus <em>Belum dipilih</em> jika Anda ingin
                    menyimpan ulang.
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line text-xs">
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] font-semibold text-muted">
                      Tanggal:
                    </label>
                    <input
                      type="date"
                      disabled={isFinalized}
                      value={assessedAt}
                      onChange={(e) => {
                        setAssessedAt(e.target.value);
                        setDirty(true);
                      }}
                      className="rounded-lg border border-line px-2 py-1 text-xs bg-canvas disabled:opacity-60"
                    />
                    {existingTask && !isFinalized && (
                      <button
                        type="button"
                        onClick={handleDeleteTask}
                        className="p-1.5 rounded-lg border border-line text-muted hover:text-red-700 hover:bg-red-50"
                        title="Hapus tugas ini"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {!isFinalized && (
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          const all1: Record<string, TriValue> = {};
                          activeLo.indicators.forEach((i) => (all1[i.id] = 1));
                          setValuesMap(all1);
                          setHighlightMissing(false);
                          setDirty(true);
                        }}
                        className="rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 px-2 py-1 font-bold"
                      >
                        Semua Ya (1)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const all0: Record<string, TriValue> = {};
                          activeLo.indicators.forEach((i) => (all0[i.id] = 0));
                          setValuesMap(all0);
                          setHighlightMissing(false);
                          setDirty(true);
                        }}
                        className="rounded-md bg-red-50 border border-red-200 text-red-700 px-2 py-1 font-bold"
                      >
                        Semua 0
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const empty: Record<string, TriValue> = {};
                          activeLo.indicators.forEach((i) => (empty[i.id] = null));
                          setValuesMap(empty);
                          setDirty(true);
                        }}
                        className="rounded-md bg-slate-50 border border-line text-muted px-2 py-1 font-semibold"
                      >
                        Kosongkan
                      </button>
                    </div>
                  )}
                </div>
              </section>
            )}
            </div>

            <div className="lg:col-span-8 xl:col-span-8 space-y-4">
            {/* Full-Width Desktop Grouped Tri-State Indicator Cards */}
            {activeLo && (
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted px-0.5">
                  <span>
                    Pilih <strong className="text-emerald-800">Ya (1)</strong>{" "}
                    atau <strong className="text-red-700">Tidak (0)</strong> pada
                    setiap indikator.
                  </span>
                  <span className="font-mono font-bold text-ink shrink-0 tabular-nums">
                    Terisi: {liveAnsweredCount}/{liveTotal}
                  </span>
                </div>

                {groupedIndicators.map((group) => (
                  <div key={group.category} className="space-y-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-brand-900 bg-brand-100/70 border border-brand-800/15 rounded-lg px-3 py-1.5">
                      {group.category}
                    </h3>
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                    {group.items.map((ind) => {
                      const val = valuesMap[ind.id] ?? null;
                      const isMissing = val === null && highlightMissing;
                      const noteOpen = Boolean(openNoteIds[ind.id]);
                      return (
                        <div
                          id={`ind-card-${ind.id}`}
                          key={ind.id}
                          className={`rounded-2xl border p-4 shadow-2xs space-y-3 transition-colors ${
                            isMissing
                              ? "border-amber-400 bg-amber-50/70 ring-1 ring-amber-400"
                              : val === 1
                                ? "border-emerald-300 bg-emerald-50/35"
                                : val === 0
                                  ? "border-red-200 bg-red-50/20"
                                  : "border-line bg-white"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1">
                              <p className="text-sm text-ink leading-snug">
                                <span className="font-mono font-bold text-muted mr-1.5 tabular-nums">
                                  {ind.orderIndex}.
                                </span>
                                {ind.description}
                              </p>
                              {val === null && (
                                <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                                  Belum dipilih
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenNoteIds((prev) => ({
                                  ...prev,
                                  [ind.id]: !prev[ind.id],
                                }))
                              }
                              className={`p-1.5 rounded-lg shrink-0 ${
                                notesMap[ind.id]
                                  ? "text-brand-800 bg-brand-50"
                                  : "text-muted hover:bg-slate-100"
                              }`}
                              title="Tambah catatan indikator"
                            >
                              <MessageSquarePlus className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              disabled={isFinalized}
                              onClick={() => {
                                setValuesMap((prev) => ({
                                  ...prev,
                                  [ind.id]: 1,
                                }));
                                setDirty(true);
                              }}
                              aria-pressed={val === 1}
                              className={`min-h-[48px] rounded-xl border-2 text-sm font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] disabled:opacity-70 ${
                                val === 1
                                  ? "bg-emerald-700 border-emerald-700 text-white shadow-xs"
                                  : "bg-white border-slate-200 text-slate-700 hover:border-emerald-400"
                              }`}
                            >
                              <Check className="w-4 h-4 stroke-[2.5]" />
                              Ya (1)
                            </button>
                            <button
                              type="button"
                              disabled={isFinalized}
                              onClick={() => {
                                setValuesMap((prev) => ({
                                  ...prev,
                                  [ind.id]: 0,
                                }));
                                setDirty(true);
                              }}
                              aria-pressed={val === 0}
                              className={`min-h-[48px] rounded-xl border-2 text-sm font-extrabold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] disabled:opacity-70 ${
                                val === 0
                                  ? "bg-red-700 border-red-700 text-white shadow-xs"
                                  : "bg-white border-slate-200 text-slate-700 hover:border-red-400"
                              }`}
                            >
                              <X className="w-4 h-4 stroke-[2.5]" />
                              Tidak (0)
                            </button>
                          </div>

                          {noteOpen && (
                            <input
                              type="text"
                              disabled={isFinalized}
                              value={notesMap[ind.id] ?? ""}
                              onChange={(e) => {
                                setNotesMap((prev) => ({
                                  ...prev,
                                  [ind.id]: e.target.value,
                                }));
                                setDirty(true);
                              }}
                              placeholder="Catatan penting instruktur untuk indikator ini (opsional)..."
                              className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs disabled:opacity-60"
                            />
                          )}
                        </div>
                      );
                    })}
                    </div>
                  </div>
                ))}

                {liveEval?.needsFollowUp && (
                  <div className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-700 shrink-0" />
                      <FollowUpAlertBadge />
                    </div>
                    <p className="text-xs text-red-900">
                      Skor Tugas {activeTaskNum} saat ini{" "}
                      <strong className="font-mono">
                        {formatScoreDisplay(liveScore, config.roundingMode)}
                      </strong>{" "}
                      (di bawah batas tindak lanjut{" "}
                      <strong className="font-mono">
                        {liveEval.followUpThreshold}
                      </strong>
                      ). Lengkapi saran tindak lanjut di bawah untuk
                      dikoordinasikan dengan Guru Pembimbing.
                    </p>
                  </div>
                )}

                <div className="rounded-2xl border border-line bg-white p-4 space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Catatan Penugasan (Tugas {activeTaskNum})
                    </label>
                    <textarea
                      rows={2}
                      disabled={isFinalized}
                      value={taskNotes}
                      onChange={(e) => {
                        setTaskNotes(e.target.value);
                        setDirty(true);
                      }}
                      placeholder="Contoh: Ketelitian membaca resep meningkat, pertahankan..."
                      className="w-full rounded-xl border border-line bg-canvas focus:bg-white px-3 py-2.5 text-xs disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Saran Tindak Lanjut (otomatis jika dikosongkan)
                    </label>
                    <textarea
                      rows={2}
                      disabled={isFinalized}
                      value={taskFollowUp}
                      onChange={(e) => {
                        setTaskFollowUp(e.target.value);
                        setDirty(true);
                      }}
                      placeholder={generateDefaultFollowUp(
                        liveScore ?? 0,
                        config,
                        activeLo.defaultFollowUp,
                        "INSTRUCTOR"
                      )}
                      className="w-full rounded-xl border border-line bg-canvas focus:bg-white px-3 py-2.5 text-xs disabled:opacity-60"
                    />
                  </div>
                  <div className="rounded-xl bg-brand-50/70 border border-brand-100 p-3 text-[11px] text-brand-950">
                    <p className="font-bold text-brand-800 mb-0.5">
                      Pratinjau Auto-Deskripsi (Panduan Hal. 98):
                    </p>
                    <p className="leading-relaxed">{liveAutoDesc}</p>
                  </div>
                </div>

                {/* Isolated per-DUDI Final Note (safe for TRS!) */}
                <div
                  id="dudi-final-note-card"
                  className="rounded-2xl border border-line bg-white p-4 space-y-2.5"
                >
                  <div>
                    <label className="block text-xs font-bold text-ink">
                      Catatan Akhir Instruktur — {dudi.name} (Rotasi{" "}
                      {placement.rotationOrder})
                    </label>
                    <p className="text-[11px] text-muted mt-0.5">
                      Tersimpan khusus untuk penempatan di {dudi.name} dan tidak
                      menimpa catatan DUDI lain pada rotasi TRS.
                    </p>
                  </div>
                  <textarea
                    rows={2}
                    disabled={isFinalized}
                    value={finalNote}
                    onChange={(e) => setFinalNote(e.target.value)}
                    placeholder="Kesan umum sikap kerja, kedisiplinan, dan rekomendasi murid..."
                    className="w-full rounded-xl border border-line bg-canvas focus:bg-white px-3 py-2 text-xs disabled:opacity-60"
                  />
                  {!isFinalized && (
                    <button
                      type="button"
                      onClick={handleSaveFinalNote}
                      disabled={savingFinalNote}
                      className="rounded-xl border border-line bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-bold text-ink disabled:opacity-60"
                    >
                      {savingFinalNote
                        ? "Menyimpan catatan..."
                        : `Simpan Catatan ${dudi.name}`}
                    </button>
                  )}
                </div>
              </section>
            )}
            </div>
          </div>
        )}
      </main>

      {/* Sticky Bottom Flat Morph Mobile Action Dock & Save Bar */}
      {activeLo && (
        <div className="fixed bottom-0 inset-x-0 z-30 border-t border-line bg-white safe-bottom">
          {/* Baris pintasan TP cepat untuk mobile */}
          <div className="lg:hidden px-3 pt-2 pb-1.5 border-b border-line/70 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {objectives.map((lo, idx) => {
              const isAct = lo.id === activeLoId;
              return (
                <button
                  key={lo.id}
                  type="button"
                  onClick={() => {
                    setActiveLoId(lo.id);
                    const nextTask =
                      lo.tasks.length > 0
                        ? lo.tasks[lo.tasks.length - 1].taskNumber
                        : 1;
                    setActiveTaskNum(nextTask);
                    hydrateTask(lo, nextTask, isFinalized);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 morph-pill ${
                    isAct
                      ? "bg-brand-gradient text-white morph-pill-active"
                      : "border border-line bg-canvas text-ink hover:bg-sky-50"
                  }`}
                >
                  TP {idx + 1}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                document
                  .getElementById("dudi-final-note-card")
                  ?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
              className="px-3 py-1 rounded-full border border-line bg-canvas hover:bg-sky-50 text-[11px] font-bold text-ink shrink-0 morph-btn inline-flex items-center gap-1"
            >
              <MessageSquarePlus className="w-3 h-3 text-brand-700" />
              Catatan
            </button>
          </div>

          <div className="w-full px-3 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                href={`/dudi/${accessToken}`}
                className="lg:hidden p-2 rounded-xl border border-line bg-canvas hover:bg-sky-50 text-ink morph-btn shrink-0"
                aria-label="Kembali ke daftar murid"
                title="Daftar Murid"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-2xl font-extrabold font-mono tabular-nums leading-none ${
                      !allAnswered
                        ? "text-amber-700"
                        : liveEval?.needsFollowUp
                          ? "text-red-700"
                          : "text-emerald-800"
                    }`}
                  >
                    {allAnswered
                      ? formatScoreDisplay(liveScore, config.roundingMode)
                      : "—"}
                  </span>
                  {allAnswered ? (
                    <StatusBadge
                      predicate={liveEval?.predicate}
                      needsFollowUp={liveEval?.needsFollowUp}
                      severity={liveEval?.severity}
                      compact
                    />
                  ) : (
                    <span className="inline-flex items-center rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                      Sisa {liveUnansweredCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-muted mt-0.5 tabular-nums truncate">
                  Tugas {activeTaskNum} · <strong>{livePassed}</strong> Ya ·{" "}
                  <strong>
                    {liveAnsweredCount}/{liveTotal}
                  </strong>
                  {dirty && !isFinalized ? " · Draf lokal" : ""}
                </p>
              </div>
            </div>
            {isFinalized ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 text-emerald-900 px-4 py-2.5 text-xs font-bold shrink-0">
                <Lock className="w-4 h-4" />
                Terkunci
              </span>
            ) : (
              <button
                type="button"
                onClick={handleSaveAssessment}
                disabled={saving}
                className={`inline-flex items-center gap-1.5 rounded-xl morph-btn text-white px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-extrabold shrink-0 disabled:opacity-60 ${
                  allAnswered
                    ? "bg-brand-gradient"
                    : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                <Save className="w-4 h-4" />
                {saving
                  ? "Menyimpan..."
                  : allAnswered
                    ? `Simpan T${activeTaskNum}`
                    : `Cek (${liveUnansweredCount})`}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
