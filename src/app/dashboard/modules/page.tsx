"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  Cpu,
  Edit3,
  FileDown,
  FileText,
  KeyRound,
  Plus,
  Printer,
  Save,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import {
  PROFIL_LULUSAN_OPTIONS,
  type TeachingModuleContent,
} from "@/lib/module-types";
import { formatDateShortId } from "@/lib/format";

interface DudiObjectiveItem {
  id: string;
  title: string;
  assessorRole: "INSTRUCTOR" | "TEACHER";
  weight: number;
  indicatorCount: number;
}

interface DudiModuleOption {
  id: string;
  teacherId: string;
  teacherName: string;
  name: string;
  address: string;
  instructorName: string;
  concentration: string;
  programKeahlian: string;
  studentCount: number;
  suggestedDuration: string;
  suggestedClass: string;
  objectives: DudiObjectiveItem[];
}

interface SavedModuleRow {
  id: string;
  teacherId: string;
  dudiId: string;
  title: string;
  programKeahlian: string;
  concentration: string;
  phase: string;
  classSemester: string;
  duration: string;
  sourceMode: string;
  aiModelUsed: string | null;
  objectiveCount: number;
  createdAt: string;
  updatedAt: string;
  teacher: { id: string; name: string };
  dudi: { id: string; name: string; instructorName: string; concentration: string };
}

interface EditableDraft {
  id?: string; // ada jika sedang mengedit modul tersimpan
  dudiId: string;
  title: string;
  programKeahlian: string;
  concentration: string;
  phase: string;
  classSemester: string;
  duration: string;
  sourceMode: "TEMPLATE" | "AI_GEMINI";
  aiModelUsed: string | null;
  objectiveIds: string[];
  content: TeachingModuleContent;
}

function rawLines(text: string): string[] {
  return text.split(/\r?\n/);
}

function cleanLines(lines: string[], minLen = 2): string[] {
  return lines
    .map((s) => s.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, "").trim())
    .filter((s) => s.length >= minLen);
}

function sanitizeDraftContent(c: TeachingModuleContent): TeachingModuleContent {
  return {
    ...c,
    lintasDisiplin: cleanLines(c.lintasDisiplin, 2),
    kemitraanPembelajaran: cleanLines(c.kemitraanPembelajaran, 3),
    pemanfaatanDigital: cleanLines(c.pemanfaatanDigital, 3),
    aktivitasMemahami: {
      ...c.aktivitasMemahami,
      langkah: cleanLines(c.aktivitasMemahami.langkah, 3),
    },
    aktivitasMengaplikasi: {
      ...c.aktivitasMengaplikasi,
      langkah: cleanLines(c.aktivitasMengaplikasi.langkah, 3),
    },
    aktivitasMerefleksi: {
      ...c.aktivitasMerefleksi,
      langkah: cleanLines(c.aktivitasMerefleksi.langkah, 3),
    },
    jurnalRefleksi: cleanLines(c.jurnalRefleksi, 5),
    asesmenMandiri: c.asesmenMandiri
      .map((item) => ({ ...item, statement: item.statement.trim() }))
      .filter((item) => item.statement.length >= 3),
    jobSheet: {
      ...c.jobSheet,
      namaPekerjaan: c.jobSheet.namaPekerjaan.trim(),
      estimasiDurasi: c.jobSheet.estimasiDurasi.trim(),
      ketentuanK3lh: cleanLines(c.jobSheet.ketentuanK3lh, 3),
      langkahKerja: c.jobSheet.langkahKerja
        .map((st) => ({
          title: st.title.trim(),
          instruction: st.instruction.trim(),
        }))
        .filter((st) => st.title.length >= 2 && st.instruction.length >= 3),
    },
  };
}

export default function ModulesPage() {
  const [loading, setLoading] = useState(true);
  const [modules, setModules] = useState<SavedModuleRow[]>([]);
  const [dudis, setDudis] = useState<DudiModuleOption[]>([]);
  const [isAdminScope, setIsAdminScope] = useState(false);
  const [teacherOptions, setTeacherOptions] = useState<
    Array<{ id: string; name: string; role: string; isActive: boolean }>
  >([]);
  const [teacherFilter, setTeacherFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [aiStatus, setAiStatus] = useState<{
    configured: boolean;
    model: string;
    lastStatus: string;
  }>({ configured: false, model: "gemini-3-flash-preview", lastStatus: "UNTESTED" });

  // Generator controls
  const [selectedDudiId, setSelectedDudiId] = useState("");
  const [selectedObjIds, setSelectedObjIds] = useState<string[]>([]);
  const [customTitle, setCustomTitle] = useState("");
  const [classSemester, setClassSemester] = useState("XII / 1–2");
  const [duration, setDuration] = useState("");
  const [focusTopic, setFocusTopic] = useState("");
  const [generatingMode, setGeneratingMode] = useState<
    null | "TEMPLATE" | "AI_GEMINI"
  >(null);

  // Active editor draft
  const [draft, setDraft] = useState<EditableDraft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "warn" | "err";
    text: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/modules", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setModules(data.modules ?? []);
        setDudis(data.dudiOptions ?? []);
        setIsAdminScope(Boolean(data.isAdminScope));
        setTeacherOptions(data.teacherOptions ?? []);
        if (data.aiStatus) setAiStatus(data.aiStatus);
        if (data.dudiOptions?.length > 0) {
          const urlDudiId =
            typeof window !== "undefined"
              ? new URLSearchParams(window.location.search).get("dudiId")
              : null;
          setSelectedDudiId((prev) => {
            if (prev && data.dudiOptions.some((d: DudiModuleOption) => d.id === prev)) {
              return prev;
            }
            const preferred: DudiModuleOption =
              (urlDudiId &&
                data.dudiOptions.find(
                  (d: DudiModuleOption) => d.id === urlDudiId
                )) ||
              data.dudiOptions[0];
            setSelectedObjIds(preferred.objectives.map((o) => o.id));
            setClassSemester(preferred.suggestedClass);
            setDuration(preferred.suggestedDuration);
            return preferred.id;
          });
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeDudi = useMemo(
    () => dudis.find((d) => d.id === selectedDudiId) ?? null,
    [dudis, selectedDudiId]
  );

  function handleDudiChange(nextId: string) {
    setSelectedDudiId(nextId);
    const found = dudis.find((d) => d.id === nextId);
    if (found) {
      setSelectedObjIds(found.objectives.map((o) => o.id));
      setClassSemester(found.suggestedClass);
      setDuration(found.suggestedDuration);
    } else {
      setSelectedObjIds([]);
    }
  }

  async function handleGenerate(mode: "TEMPLATE" | "AI_GEMINI") {
    if (!selectedDudiId) {
      setFeedback({ type: "err", text: "Pilih mitra DUDI terlebih dahulu." });
      return;
    }
    if (activeDudi && activeDudi.objectives.length > 0 && selectedObjIds.length === 0) {
      setFeedback({
        type: "err",
        text: "Pilih minimal 1 Tujuan Pembelajaran (TP) yang akan dimasukkan ke modul ajar.",
      });
      return;
    }
    setGeneratingMode(mode);
    setFeedback(null);
    try {
      const res = await fetch("/api/modules/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dudiId: selectedDudiId,
          objectiveIds: selectedObjIds,
          mode,
          customTitle: customTitle.trim() || undefined,
          classSemester: classSemester.trim() || "XII / 1–2",
          duration: duration.trim() || undefined,
          focusTopic: focusTopic.trim() || undefined,
          includeTeacherTps: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error ?? "Gagal men-generate modul ajar.",
        });
        return;
      }
      setDraft(data.draft);
      setDirty(true);
      if (data.warning) {
        setFeedback({ type: "warn", text: data.warning });
      } else if (data.zeroObjectivesNotice) {
        setFeedback({ type: "warn", text: data.zeroObjectivesNotice });
      } else {
        setFeedback({
          type: "ok",
          text:
            data.draft.sourceMode === "AI_GEMINI"
              ? `Draf modul berhasil dibuat oleh AI Gemini (${data.draft.aiModelUsed}). Periksa & sesuaikan sebelum menekan Simpan Modul.`
              : "Draf modul berhasil dirakit dari data DUDI & TP resmi Panduan 2026. Tinjau, edit bila perlu, lalu klik Simpan Modul.",
        });
      }
    } catch {
      setFeedback({
        type: "err",
        text: "Koneksi ke server gagal saat men-generate modul.",
      });
    } finally {
      setGeneratingMode(null);
    }
  }

  async function handleSaveDraft() {
    if (!draft) return;
    const cleanedContent = sanitizeDraftContent(draft.content);
    if (cleanedContent.kemitraanPembelajaran.length === 0) {
      setFeedback({ type: "err", text: "Isi minimal 1 baris Kemitraan Pembelajaran (min. 3 karakter)." });
      return;
    }
    if (cleanedContent.pemanfaatanDigital.length === 0) {
      setFeedback({ type: "err", text: "Isi minimal 1 baris Pemanfaatan Digital (min. 3 karakter)." });
      return;
    }
    if (
      cleanedContent.aktivitasMemahami.langkah.length === 0 ||
      cleanedContent.aktivitasMengaplikasi.langkah.length === 0 ||
      cleanedContent.aktivitasMerefleksi.langkah.length === 0
    ) {
      setFeedback({
        type: "err",
        text: "Setiap tahapan pembelajaran (Memahami, Mengaplikasi, Merefleksi) wajib memiliki minimal 1 langkah (min. 3 karakter).",
      });
      return;
    }
    if (cleanedContent.asesmenMandiri.length === 0) {
      setFeedback({ type: "err", text: "Isi minimal 1 butir Asesmen Mandiri." });
      return;
    }
    if (cleanedContent.jurnalRefleksi.length === 0) {
      setFeedback({ type: "err", text: "Isi minimal 1 pertanyaan Jurnal Refleksi (min. 5 karakter)." });
      return;
    }
    if (cleanedContent.jobSheet.ketentuanK3lh.length === 0) {
      setFeedback({ type: "err", text: "Isi minimal 1 ketentuan K3LH pada Job Sheet." });
      return;
    }
    if (cleanedContent.jobSheet.langkahKerja.length === 0) {
      setFeedback({ type: "err", text: "Isi minimal 1 langkah kerja pada Job Sheet." });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const isUpdate = Boolean(draft.id);
      const url = isUpdate ? `/api/modules/${draft.id}` : "/api/modules";
      const method = isUpdate ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dudiId: draft.dudiId,
          title: draft.title.trim(),
          programKeahlian: draft.programKeahlian.trim(),
          concentration: draft.concentration.trim(),
          phase: draft.phase.trim(),
          classSemester: draft.classSemester.trim(),
          duration: draft.duration.trim(),
          sourceMode: draft.sourceMode,
          aiModelUsed: draft.aiModelUsed,
          objectiveIds: draft.objectiveIds,
          content: cleanedContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error ?? "Gagal menyimpan modul ajar.",
        });
        return;
      }
      const savedId = data.module?.id ?? draft.id;
      setDraft((prev) =>
        prev ? { ...prev, id: savedId, content: cleanedContent } : null
      );
      setDirty(false);
      setFeedback({
        type: "ok",
        text: isUpdate
          ? "Perubahan modul ajar berhasil disimpan."
          : "Modul ajar berhasil disimpan ke database! Kini siap dicetak PDF A4 atau diunduh ke Word (.doc).",
      });
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleEditSaved(id: string) {
    setFeedback(null);
    const res = await fetch(`/api/modules/${id}`, { cache: "no-store" });
    const data = await res.json();
    if (!res.ok || !data.module?.content) {
      setFeedback({
        type: "err",
        text: data.error ?? "Gagal membuka modul ajar.",
      });
      return;
    }
    const m = data.module;
    setDraft({
      id: m.id,
      dudiId: m.dudiId,
      title: m.title,
      programKeahlian: m.programKeahlian,
      concentration: m.concentration,
      phase: m.phase,
      classSemester: m.classSemester,
      duration: m.duration,
      sourceMode: m.sourceMode === "AI_GEMINI" ? "AI_GEMINI" : "TEMPLATE",
      aiModelUsed: m.aiModelUsed,
      objectiveIds: m.objectiveIds ?? [],
      content: m.content,
    });
    setDirty(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDeleteModule(row: SavedModuleRow) {
    if (!window.confirm(`Hapus modul ajar "${row.title}"?`)) return;
    const res = await fetch(`/api/modules/${row.id}`, { method: "DELETE" });
    if (res.ok) {
      if (draft?.id === row.id) setDraft(null);
      setFeedback({ type: "ok", text: `Modul "${row.title}" dihapus.` });
      await loadData();
    } else {
      const data = await res.json().catch(() => ({}));
      setFeedback({
        type: "err",
        text: data.error ?? "Gagal menghapus modul ajar.",
      });
    }
  }

  const scopedDudis = useMemo(
    () =>
      dudis.filter((d) =>
        isAdminScope && teacherFilter !== "ALL" ? d.teacherId === teacherFilter : true
      ),
    [dudis, isAdminScope, teacherFilter]
  );

  // Pastikan pilihan DUDI sinkron ketika Admin mengganti filter guru
  useEffect(() => {
    if (scopedDudis.length === 0) return;
    if (!scopedDudis.some((d) => d.id === selectedDudiId)) {
      const next = scopedDudis[0];
      setSelectedDudiId(next.id);
      setSelectedObjIds(next.objectives.map((o) => o.id));
      setClassSemester(next.suggestedClass);
      setDuration(next.suggestedDuration);
    }
  }, [scopedDudis, selectedDudiId]);

  function requestCloseDraft() {
    if (
      dirty &&
      !window.confirm(
        "Draf modul ini memiliki perubahan yang belum disimpan. Tutup tanpa menyimpan?"
      )
    ) {
      return;
    }
    setDraft(null);
    setDirty(false);
  }

  function updateDraftMeta(patch: Partial<EditableDraft>) {
    setDirty(true);
    setDraft((prev) => (prev ? { ...prev, ...patch } : null));
  }

  const filteredModules = modules.filter((m) => {
    if (isAdminScope && teacherFilter !== "ALL" && m.teacherId !== teacherFilter) {
      return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [m.title, m.dudi.name, m.concentration, m.teacher.name]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  function updateContent(patch: Partial<TeachingModuleContent>) {
    setDirty(true);
    setDraft((prev) =>
      prev ? { ...prev, content: { ...prev.content, ...patch } } : null
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-hero-banner p-6 text-white shadow-md flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100/90">
            Perencanaan Pembelajaran Mendalam · Panduan PKL SMK 2026 (Hal. 51–63 &amp; 79–97)
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Generator Modul Ajar PKL
          </h1>
          <p className="text-xs text-emerald-50/90 max-w-2xl">
            Susun modul ajar resmi lengkap (Identifikasi, Desain, Memahami–Mengaplikasi–Merefleksi,
            Asesmen Mandiri, Job Sheet, Jurnal Refleksi &amp; Ceklis Biner 0/1) langsung dari data
            DUDI &amp; TP Anda — tersedia mode <strong>Template Lokal (Offline)</strong> dan{" "}
            <strong>AI Gemini</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold border ${
              aiStatus.configured
                ? "bg-emerald-500/20 border-emerald-200/40 text-emerald-50"
                : "bg-amber-500/20 border-amber-200/40 text-amber-50"
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            {aiStatus.configured
              ? `AI Siap (${aiStatus.model})`
              : "AI Belum Disetel (Mode Lokal Aktif)"}
          </span>
          {isAdminScope && (
            <Link
              href="/dashboard/admin/ai-settings"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-sky-50 text-brand-950 px-3.5 py-2 text-xs font-bold shadow-xs"
            >
              <KeyRound className="w-3.5 h-3.5 text-brand-700" />
              Atur API Key AI
            </Link>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-start justify-between gap-2 ${
            feedback.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : feedback.type === "warn"
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          <div className="flex items-start gap-2">
            {feedback.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Generator Setup Card */}
      {!draft && (
        <section className="rounded-2xl border border-line card-glass p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-line">
            <BookOpen className="w-4 h-4 text-brand-700" />
            <div>
              <h2 className="text-sm font-extrabold text-brand-950">
                Buat Modul Ajar Baru dari Data DUDI &amp; TP
              </h2>
              <p className="text-[11px] text-muted">
                Pilih mitra DUDI dan Tujuan Pembelajaran yang akan dimasukkan ke modul.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="h-32 rounded-xl bg-slate-100 animate-pulse" />
          ) : scopedDudis.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-canvas p-6 text-center space-y-2">
              <p className="text-xs font-semibold text-ink">
                Belum ada data mitra DUDI untuk dibuatkan modul ajar.
              </p>
              <Link
                href="/dashboard/dudi"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold"
              >
                <Building2 className="w-3.5 h-3.5" />
                Tambah Mitra DUDI
              </Link>
            </div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="modDudi"
                    className="block text-xs font-bold text-brand-950 mb-1.5"
                  >
                    1. Pilih Mitra DUDI *
                  </label>
                  <select
                    id="modDudi"
                    value={selectedDudiId}
                    onChange={(e) => handleDudiChange(e.target.value)}
                    className="w-full rounded-xl bg-white px-3 py-2.5 text-xs sm:text-sm font-semibold text-ink"
                  >
                    {scopedDudis.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} — {d.concentration || "Jurusan belum diisi"} (
                        {d.objectives.length} TP · {d.studentCount} murid
                        {isAdminScope ? ` · Pembimbing: ${d.teacherName}` : ""})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Judul Modul (opsional — otomatis jika kosong)
                  </label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder={
                      activeDudi
                        ? `Perencanaan Pembelajaran PKL ${activeDudi.concentration || ""} — ${activeDudi.name}`
                        : "Otomatis dari DUDI & Jurusan"
                    }
                    className="w-full rounded-xl bg-white px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Kelas / Semester
                    </label>
                    <input
                      type="text"
                      value={classSemester}
                      onChange={(e) => setClassSemester(e.target.value)}
                      className="w-full rounded-xl bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Alokasi Waktu
                    </label>
                    <input
                      type="text"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      placeholder="± 6 Bulan"
                      className="w-full rounded-xl bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Fokus Pekerjaan / Catatan Tambahan untuk DUDI ini (opsional)
                  </label>
                  <input
                    type="text"
                    value={focusTopic}
                    onChange={(e) => setFocusTopic(e.target.value)}
                    placeholder="Contoh: Fokus pemotretan produk UMKM & editing video Reels dengan Adobe Premiere; atau SOP khusus instansi..."
                    className="w-full rounded-xl bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Checklist TP milik DUDI */}
              {activeDudi && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-brand-950">
                      2. Tujuan Pembelajaran (TP) yang Dimasukkan ({selectedObjIds.length}/
                      {activeDudi.objectives.length})
                    </p>
                    {activeDudi.objectives.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedObjIds(activeDudi.objectives.map((o) => o.id))
                          }
                          className="rounded-lg border border-line bg-white hover:bg-slate-50 px-2 py-1 font-semibold"
                        >
                          Pilih Semua
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedObjIds(
                              activeDudi.objectives
                                .filter((o) => o.assessorRole === "INSTRUCTOR")
                                .map((o) => o.id)
                            )
                          }
                          className="rounded-lg border border-line bg-white hover:bg-slate-50 px-2 py-1 font-semibold"
                        >
                          Hanya TP DUDI
                        </button>
                      </div>
                    )}
                  </div>

                  {activeDudi.objectives.length === 0 ? (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        DUDI ini belum memiliki TP di database. Anda tetap bisa
                        men-generate modul (khususnya lewat AI Gemini), atau muat
                        template 4 TP resmi terlebih dahulu.
                      </span>
                      <Link
                        href={`/dashboard/rubrics?dudiId=${activeDudi.id}&openPreset=1`}
                        className="rounded-lg bg-amber-900 text-white px-2.5 py-1 text-[11px] font-bold shrink-0"
                      >
                        Muat Template TP
                      </Link>
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-2">
                      {activeDudi.objectives.map((o) => {
                        const checked = selectedObjIds.includes(o.id);
                        return (
                          <label
                            key={o.id}
                            className={`rounded-xl border p-3 flex items-start gap-2.5 cursor-pointer transition-colors text-xs ${
                              checked
                                ? "border-brand-700/50 bg-brand-50/50"
                                : "border-line bg-white hover:bg-slate-50"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setSelectedObjIds((prev) =>
                                  e.target.checked
                                    ? [...prev, o.id]
                                    : prev.filter((id) => id !== o.id)
                                )
                              }
                              className="mt-0.5 rounded"
                            />
                            <div className="min-w-0">
                              <span
                                className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold mr-1.5 ${
                                  o.assessorRole === "INSTRUCTOR"
                                    ? "bg-sky-100 text-sky-900"
                                    : "bg-emerald-100 text-emerald-900"
                                }`}
                              >
                                {o.assessorRole === "INSTRUCTOR" ? "DUDI" : "GURU"}
                              </span>
                              <span className="font-mono text-[10px] text-muted">
                                {o.indicatorCount} ind · bobot {o.weight}
                              </span>
                              <p className="font-semibold text-brand-950 leading-snug mt-1">
                                {o.title}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-2.5 border-t border-line">
                <div className="text-[11px]">
                  {activeDudi &&
                    activeDudi.objectives.length > 0 &&
                    selectedObjIds.length === 0 && (
                      <span className="text-red-700 font-semibold">
                        Pilih minimal 1 TP di atas sebelum men-generate modul.
                      </span>
                    )}
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={
                      generatingMode !== null ||
                      !selectedDudiId ||
                      Boolean(
                        activeDudi &&
                          activeDudi.objectives.length > 0 &&
                          selectedObjIds.length === 0
                      )
                    }
                    onClick={() => handleGenerate("TEMPLATE")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-800 bg-white hover:bg-brand-50 text-brand-950 px-4 py-2.5 text-xs font-bold transition-colors disabled:opacity-50"
                  >
                    <FileText className="w-4 h-4 text-brand-700" />
                    {generatingMode === "TEMPLATE"
                      ? "Merakit Draf..."
                      : "Generate Lokal (Instan / Offline)"}
                  </button>
                  <button
                    type="button"
                    disabled={
                      generatingMode !== null ||
                      !selectedDudiId ||
                      !aiStatus.configured ||
                      Boolean(
                        activeDudi &&
                          activeDudi.objectives.length > 0 &&
                          selectedObjIds.length === 0
                      )
                    }
                    onClick={() => handleGenerate("AI_GEMINI")}
                    title={
                      aiStatus.configured
                        ? `Generate modul kontekstual menggunakan Google Gemini (${aiStatus.model})`
                        : "Admin perlu menyetel Gemini API Key di menu API Key AI terlebih dahulu"
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-5 py-2.5 text-xs font-bold shadow-sm transition-all disabled:opacity-50"
                  >
                    <Sparkles
                      className={`w-4 h-4 ${
                        generatingMode === "AI_GEMINI" ? "animate-spin" : ""
                      }`}
                    />
                    {generatingMode === "AI_GEMINI"
                      ? "AI Gemini Menyusun Modul..."
                      : "Generate dengan AI Gemini"}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* Structured Draft Editor */}
      {draft && (
        <section className="rounded-2xl border-2 border-brand-700/40 card-glass p-6 space-y-5 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line">
            <div>
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span className="rounded-full bg-brand-gradient text-white px-2.5 py-0.5 text-[10px] font-bold">
                  {draft.id ? "Edit Modul Tersimpan" : "Pratinjau & Edit Draf Baru"}
                </span>
                <span className="rounded-full border border-line bg-slate-50 text-ink px-2 py-0.5 text-[10px] font-mono font-semibold">
                  {draft.sourceMode === "AI_GEMINI"
                    ? `AI: ${draft.aiModelUsed}`
                    : "Template Lokal 2026"}
                </span>
                <span className="text-[10px] font-mono text-muted">
                  {draft.content.objectives.length} TP terkunci dr DB
                </span>
              </div>
              <h2 className="text-base font-extrabold text-brand-950">
                {draft.title}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {draft.id && (
                <>
                  <Link
                    href={`/reports/module/${draft.id}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-line bg-white hover:bg-sky-50 px-3 py-2 text-xs font-bold text-brand-950"
                  >
                    <Printer className="w-3.5 h-3.5 text-brand-700" />
                    Cetak PDF A4
                  </Link>
                  <a
                    href={`/api/modules/${draft.id}/export-word`}
                    className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-2 text-xs font-bold text-sky-900"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Word (.doc)
                  </a>
                </>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? "Menyimpan..." : "Simpan Modul"}
              </button>
              <button
                type="button"
                onClick={requestCloseDraft}
                className="rounded-xl border border-line bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-muted"
              >
                Tutup
              </button>
            </div>
          </div>

          {/* Identitas */}
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-bold mb-1">Judul Modul Ajar</label>
              <input
                value={draft.title}
                onChange={(e) => updateDraftMeta({ title: e.target.value })}
                className="w-full rounded-xl bg-white px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Program Keahlian</label>
              <input
                value={draft.programKeahlian}
                onChange={(e) =>
                  updateDraftMeta({ programKeahlian: e.target.value })
                }
                className="w-full rounded-xl bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Konsentrasi Keahlian</label>
              <input
                value={draft.concentration}
                onChange={(e) =>
                  updateDraftMeta({ concentration: e.target.value })
                }
                className="w-full rounded-xl bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Kelas / Semester</label>
              <input
                value={draft.classSemester}
                onChange={(e) =>
                  updateDraftMeta({ classSemester: e.target.value })
                }
                className="w-full rounded-xl bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Alokasi Waktu</label>
              <input
                value={draft.duration}
                onChange={(e) => updateDraftMeta({ duration: e.target.value })}
                className="w-full rounded-xl bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* A. Identifikasi */}
          <div className="rounded-xl border border-line bg-canvas/60 p-4 space-y-3 text-xs">
            <h3 className="font-extrabold text-brand-950 uppercase text-[11px] tracking-wider">
              A. Identifikasi (Dimensi Profil Lulusan &amp; Kesiapan)
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {PROFIL_LULUSAN_OPTIONS.map((dim) => {
                const on = draft.content.dimensiProfilLulusan.includes(dim);
                return (
                  <button
                    key={dim}
                    type="button"
                    onClick={() => {
                      const next = on
                        ? draft.content.dimensiProfilLulusan.filter((x) => x !== dim)
                        : [...draft.content.dimensiProfilLulusan, dim];
                      if (next.length > 0) {
                        updateContent({ dimensiProfilLulusan: next });
                      }
                    }}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-all ${
                      on
                        ? "bg-brand-gradient text-white border-transparent"
                        : "bg-white text-muted border-line hover:text-ink"
                    }`}
                  >
                    {on ? "✓ " : "+ "}
                    {dim}
                  </button>
                );
              })}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Kesiapan Murid</label>
                <textarea
                  rows={3}
                  value={draft.content.kesiapanMurid}
                  onChange={(e) => updateContent({ kesiapanMurid: e.target.value })}
                  className="w-full rounded-xl bg-white p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Karakteristik Materi</label>
                <textarea
                  rows={3}
                  value={draft.content.karakteristikMateri}
                  onChange={(e) =>
                    updateContent({ karakteristikMateri: e.target.value })
                  }
                  className="w-full rounded-xl bg-white p-2.5 text-xs"
                />
              </div>
            </div>
          </div>

          {/* B. Desain Pembelajaran */}
          <div className="rounded-xl border border-line bg-canvas/60 p-4 space-y-3 text-xs">
            <h3 className="font-extrabold text-brand-950 uppercase text-[11px] tracking-wider">
              B. Desain Pembelajaran (Hal. 51–53)
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Praktik Pedagogis</label>
                <textarea
                  rows={2}
                  value={draft.content.praktikPedagogis}
                  onChange={(e) =>
                    updateContent({ praktikPedagogis: e.target.value })
                  }
                  className="w-full rounded-xl bg-white p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Lingkungan Pembelajaran
                </label>
                <textarea
                  rows={2}
                  value={draft.content.lingkunganPembelajaran}
                  onChange={(e) =>
                    updateContent({ lingkunganPembelajaran: e.target.value })
                  }
                  className="w-full rounded-xl bg-white p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Kemitraan Pembelajaran (tekan Enter untuk baris baru)
                </label>
                <textarea
                  rows={3}
                  value={draft.content.kemitraanPembelajaran.join("\n")}
                  onChange={(e) =>
                    updateContent({
                      kemitraanPembelajaran: rawLines(e.target.value),
                    })
                  }
                  className="w-full rounded-xl bg-white p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Pemanfaatan Digital (tekan Enter untuk baris baru)
                </label>
                <textarea
                  rows={3}
                  value={draft.content.pemanfaatanDigital.join("\n")}
                  onChange={(e) =>
                    updateContent({
                      pemanfaatanDigital: rawLines(e.target.value),
                    })
                  }
                  className="w-full rounded-xl bg-white p-2.5 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">
                  Lintas Disiplin Ilmu (opsional, 1 mapel/topik per baris)
                </label>
                <textarea
                  rows={2}
                  value={draft.content.lintasDisiplin.join("\n")}
                  onChange={(e) =>
                    updateContent({
                      lintasDisiplin: rawLines(e.target.value),
                    })
                  }
                  className="w-full rounded-xl bg-white p-2.5 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">
                  Deskripsi Pelaksanaan Pembelajaran
                </label>
                <textarea
                  rows={3}
                  value={draft.content.deskripsiPelaksanaan}
                  onChange={(e) =>
                    updateContent({ deskripsiPelaksanaan: e.target.value })
                  }
                  className="w-full rounded-xl bg-white p-2.5 text-xs"
                />
              </div>
            </div>
          </div>

          {/* C. Langkah-langkah Pembelajaran */}
          <div className="rounded-xl border border-line bg-canvas/60 p-4 space-y-3 text-xs">
            <h3 className="font-extrabold text-brand-950 uppercase text-[11px] tracking-wider">
              C. Langkah-langkah Pembelajaran (1 langkah per baris)
            </h3>
            <div>
              <label className="block font-semibold mb-1">
                1. Memahami — {draft.content.aktivitasMemahami.judul}
              </label>
              <textarea
                rows={4}
                value={draft.content.aktivitasMemahami.langkah.join("\n")}
                onChange={(e) =>
                  updateContent({
                    aktivitasMemahami: {
                      ...draft.content.aktivitasMemahami,
                      langkah: rawLines(e.target.value),
                    },
                  })
                }
                className="w-full rounded-xl bg-white p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                2. Mengaplikasi — {draft.content.aktivitasMengaplikasi.judul}
              </label>
              <textarea
                rows={5}
                value={draft.content.aktivitasMengaplikasi.langkah.join("\n")}
                onChange={(e) =>
                  updateContent({
                    aktivitasMengaplikasi: {
                      ...draft.content.aktivitasMengaplikasi,
                      langkah: rawLines(e.target.value),
                    },
                  })
                }
                className="w-full rounded-xl bg-white p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                3. Merefleksi — {draft.content.aktivitasMerefleksi.judul}
              </label>
              <textarea
                rows={3}
                value={draft.content.aktivitasMerefleksi.langkah.join("\n")}
                onChange={(e) =>
                  updateContent({
                    aktivitasMerefleksi: {
                      ...draft.content.aktivitasMerefleksi,
                      langkah: rawLines(e.target.value),
                    },
                  })
                }
                className="w-full rounded-xl bg-white p-2.5 text-xs"
              />
            </div>
          </div>

          {/* D. Strategi Asesmen */}
          <div className="rounded-xl border border-line bg-canvas/60 p-4 space-y-3 text-xs">
            <h3 className="font-extrabold text-brand-950 uppercase text-[11px] tracking-wider">
              D. Strategi Asesmen (Awal, Proses &amp; Akhir — Hal. 58–63)
            </h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1">Asesmen Awal (Mandiri)</label>
                <textarea
                  rows={2}
                  value={draft.content.strategiAsesmen.awal}
                  onChange={(e) =>
                    updateContent({
                      strategiAsesmen: {
                        ...draft.content.strategiAsesmen,
                        awal: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-xl bg-white p-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Asesmen Proses (Formatif)</label>
                <textarea
                  rows={2}
                  value={draft.content.strategiAsesmen.proses}
                  onChange={(e) =>
                    updateContent({
                      strategiAsesmen: {
                        ...draft.content.strategiAsesmen,
                        proses: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-xl bg-white p-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Asesmen Akhir (Sumatif)</label>
                <textarea
                  rows={2}
                  value={draft.content.strategiAsesmen.akhir}
                  onChange={(e) =>
                    updateContent({
                      strategiAsesmen: {
                        ...draft.content.strategiAsesmen,
                        akhir: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-xl bg-white p-2 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Lampiran Ringkas: Asesmen Mandiri, Job Sheet, Refleksi & Kepala Sekolah */}
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-line bg-canvas/60 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-brand-950 text-[11px] uppercase">
                  Asesmen Mandiri ({draft.content.asesmenMandiri.length} butir)
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      asesmenMandiri: [
                        ...draft.content.asesmenMandiri,
                        { category: "Umum", statement: "Pernyataan baru...", expectedAnswer: "Benar" },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-brand-800 hover:underline"
                >
                  <Plus className="w-3 h-3" />
                  Butir
                </button>
              </div>
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {draft.content.asesmenMandiri.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-1.5 bg-white p-2 rounded-lg border border-line">
                    <span className="font-mono text-[10px] text-muted mt-1">{idx + 1}.</span>
                    <input
                      value={item.statement}
                      onChange={(e) => {
                        const next = [...draft.content.asesmenMandiri];
                        next[idx] = { ...next[idx], statement: e.target.value };
                        updateContent({ asesmenMandiri: next });
                      }}
                      className="flex-1 min-w-0 rounded px-2 py-1 text-[11px]"
                    />
                    <select
                      value={item.expectedAnswer}
                      onChange={(e) => {
                        const next = [...draft.content.asesmenMandiri];
                        next[idx] = {
                          ...next[idx],
                          expectedAnswer: e.target.value as "Benar" | "Salah",
                        };
                        updateContent({ asesmenMandiri: next });
                      }}
                      className="rounded px-1.5 py-1 text-[10.5px] font-bold"
                    >
                      <option value="Benar">B</option>
                      <option value="Salah">S</option>
                    </select>
                    {draft.content.asesmenMandiri.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateContent({
                            asesmenMandiri: draft.content.asesmenMandiri.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        className="p-1 text-muted hover:text-red-700"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-canvas/60 p-4 space-y-2.5">
              <h3 className="font-extrabold text-brand-950 text-[11px] uppercase">
                Job Sheet, Jurnal Refleksi &amp; Pengesahan
              </h3>
              <div className="grid sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Nama Pekerjaan (Job Sheet)</label>
                  <input
                    value={draft.content.jobSheet.namaPekerjaan}
                    onChange={(e) =>
                      updateContent({
                        jobSheet: { ...draft.content.jobSheet, namaPekerjaan: e.target.value },
                      })
                    }
                    className="w-full rounded-lg bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Estimasi Durasi</label>
                  <input
                    value={draft.content.jobSheet.estimasiDurasi}
                    onChange={(e) =>
                      updateContent({
                        jobSheet: { ...draft.content.jobSheet, estimasiDurasi: e.target.value },
                      })
                    }
                    className="w-full rounded-lg bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Ketentuan K3LH Job Sheet (1 per baris)
                </label>
                <textarea
                  rows={2}
                  value={draft.content.jobSheet.ketentuanK3lh.join("\n")}
                  onChange={(e) =>
                    updateContent({
                      jobSheet: {
                        ...draft.content.jobSheet,
                        ketentuanK3lh: rawLines(e.target.value),
                      },
                    })
                  }
                  className="w-full rounded-lg bg-white p-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Pertanyaan Jurnal Refleksi (1 per baris)
                </label>
                <textarea
                  rows={3}
                  value={draft.content.jurnalRefleksi.join("\n")}
                  onChange={(e) =>
                    updateContent({ jurnalRefleksi: rawLines(e.target.value) })
                  }
                  className="w-full rounded-lg bg-white p-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1 text-[11px]">
                    Nama Kepala Sekolah (opsional)
                  </label>
                  <input
                    value={draft.content.headmasterName ?? ""}
                    onChange={(e) =>
                      updateContent({ headmasterName: e.target.value })
                    }
                    placeholder="Kosongkan jika tidak perlu"
                    className="w-full rounded-lg bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[11px]">
                    NIP Kepala Sekolah
                  </label>
                  <input
                    value={draft.content.headmasterNip ?? ""}
                    onChange={(e) =>
                      updateContent({ headmasterNip: e.target.value })
                    }
                    placeholder="Opsional"
                    className="w-full rounded-lg bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={requestCloseDraft}
              className="rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-ink"
            >
              Tutup Draf
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-5 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Menyimpan..." : "Simpan Modul ke Database"}
            </button>
          </div>
        </section>
      )}

      {/* Saved Modules Library */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-extrabold text-brand-950">
            Arsip Modul Ajar Tersimpan ({filteredModules.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul, DUDI, jurusan..."
                className="w-full rounded-xl bg-white pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
            {isAdminScope && teacherOptions.length > 0 && (
              <select
                value={teacherFilter}
                onChange={(e) => setTeacherFilter(e.target.value)}
                className="rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-brand-950"
              >
                <option value="ALL">Semua Guru ({modules.length})</option>
                {teacherOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-white border border-line" />
            ))}
          </div>
        ) : filteredModules.length === 0 ? (
          <div className="rounded-2xl border border-line card-glass p-8 text-center text-xs text-muted">
            Belum ada modul ajar tersimpan. Pilih DUDI di atas lalu klik{" "}
            <strong>Generate Lokal</strong> atau{" "}
            <strong>Generate dengan AI Gemini</strong>.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredModules.map((m) => (
              <article
                key={m.id}
                className="rounded-2xl border border-line card-glass p-4 flex flex-col justify-between gap-3 hover:border-brand-700/40 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                        m.sourceMode === "AI_GEMINI"
                          ? "bg-violet-50 border-violet-200 text-violet-900"
                          : "bg-sky-50 border-sky-200 text-sky-900"
                      }`}
                    >
                      {m.sourceMode === "AI_GEMINI" ? (
                        <>
                          <Sparkles className="w-2.5 h-2.5" />
                          AI Gemini
                        </>
                      ) : (
                        "Template 2026"
                      )}
                    </span>
                    <span className="text-[10px] font-mono text-muted">
                      {formatDateShortId(m.updatedAt)}
                    </span>
                  </div>
                  <h3 className="text-xs font-extrabold text-brand-950 leading-snug line-clamp-2">
                    {m.title}
                  </h3>
                  <p className="text-[11px] text-muted truncate">
                    <strong className="text-ink">{m.dudi.name}</strong> ·{" "}
                    {m.concentration}
                  </p>
                  <p className="text-[10.5px] font-mono text-muted tabular-nums">
                    {m.objectiveCount} TP · {m.classSemester}
                    {isAdminScope ? (
                      <span className="font-sans inline-flex items-center gap-1 ml-2">
                        <UserCheck className="w-2.5 h-2.5 text-brand-700" />
                        {m.teacher.name}
                      </span>
                    ) : null}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-line/80">
                  <Link
                    href={`/reports/module/${m.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-gradient text-white px-2.5 py-1.5 text-[11px] font-bold flex-1 justify-center"
                  >
                    <Printer className="w-3 h-3" />
                    Cetak PDF
                  </Link>
                  <a
                    href={`/api/modules/${m.id}/export-word`}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 px-2.5 py-1.5 text-[11px] font-semibold"
                    title="Unduh file Word (.doc) siap edit"
                  >
                    <FileDown className="w-3 h-3" />
                    .doc
                  </a>
                  <button
                    type="button"
                    onClick={() => handleEditSaved(m.id)}
                    className="rounded-lg border border-line bg-white hover:bg-slate-50 p-1.5 text-ink"
                    title="Edit modul"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteModule(m)}
                    className="rounded-lg border border-line bg-white hover:bg-red-50 hover:border-red-300 text-muted hover:text-red-700 p-1.5"
                    title="Hapus modul"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
