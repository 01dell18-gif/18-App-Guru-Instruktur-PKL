"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CalendarRange,
  CheckCircle2,
  Cpu,
  Edit3,
  Eye,
  FileDown,
  FileText,
  KeyRound,
  Maximize2,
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
import { isBrandingDisabled } from "@/lib/branding";
import {
  ModuleDocumentView,
  type ModuleDocumentData,
} from "@/components/ModuleDocumentView";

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
  teacherNip: string;
  teacherSignatureUrl?: string | null;
  schoolName: string;
  schoolAddress: string;
  academicYear: string;
  cityName: string;
  headmasterName?: string;
  headmasterNip?: string;
  kkm: number;
  letterheadUrl: string;
  name: string;
  address: string;
  instructorName: string;
  instructorSignatureUrl?: string | null;
  concentration: string;
  sectorLabel?: string;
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
  dudi: {
    id: string;
    name: string;
    instructorName: string;
    concentration: string;
  };
}

interface EditableDraft {
  id?: string;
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
  updatedAtIso?: string;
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
    durasiOrientasi:
      (c.durasiOrientasi ?? "").trim() || "8 JP (Minggu 1 — Bulan 1)",
    rencanaEnamBulan: (c.rencanaEnamBulan ?? [])
      .map((m, idx) => ({
        bulanKe: m.bulanKe.trim() || `Bulan ${idx + 1}`,
        fokusTahap: m.fokusTahap.trim(),
        keterkaitanTp: (m.keterkaitanTp ?? "").trim(),
        kegiatanUtama: m.kegiatanUtama.trim(),
        targetBukti: (m.targetBukti ?? "").trim(),
      }))
      .filter((m) => m.fokusTahap.length >= 3 && m.kegiatanUtama.length >= 5),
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
  }>({
    configured: false,
    model: "gemini-3-flash-preview",
    lastStatus: "UNTESTED",
  });

  // Generator controls
  const [selectedDudiId, setSelectedDudiId] = useState("");
  const [selectedObjIds, setSelectedObjIds] = useState<string[]>([]);
  const [customTitle, setCustomTitle] = useState("");
  const [classSemester, setClassSemester] = useState("XII / Semester 1–2");
  const [duration, setDuration] = useState(
    "6 Bulan (24 Minggu · Orientasi 8 JP + Praktik Kerja DUDI)"
  );
  const [focusTopic, setFocusTopic] = useState("");
  const [generatingMode, setGeneratingMode] = useState<
    null | "TEMPLATE" | "AI_GEMINI"
  >(null);

  // Active editor draft + Live Preview controls
  const [draft, setDraft] = useState<EditableDraft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mobilePane, setMobilePane] = useState<"editor" | "preview">("editor");
  const [previewKop, setPreviewKop] = useState(true);
  const [previewAttachments, setPreviewAttachments] = useState(true);
  const [previewAnswerKey, setPreviewAnswerKey] = useState(false);
  const [previewRubrics, setPreviewRubrics] = useState(true);
  const [fullscreenPreview, setFullscreenPreview] = useState(false);
  const [showSixMonthEditor, setShowSixMonthEditor] = useState(false);
  const [showJobStepsEditor, setShowJobStepsEditor] = useState(false);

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
            if (
              prev &&
              data.dudiOptions.some((d: DudiModuleOption) => d.id === prev)
            ) {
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

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && fullscreenPreview) {
        setFullscreenPreview(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fullscreenPreview]);

  const activeDudi = useMemo(
    () => dudis.find((d) => d.id === selectedDudiId) ?? null,
    [dudis, selectedDudiId]
  );

  const draftDudi = useMemo(
    () =>
      draft
        ? dudis.find((d) => d.id === draft.dudiId) ?? activeDudi
        : activeDudi,
    [draft, dudis, activeDudi]
  );

  const activeInstructorObjectives = useMemo(
    () =>
      (activeDudi?.objectives ?? []).filter(
        (o) => o.assessorRole === "INSTRUCTOR"
      ),
    [activeDudi]
  );

  const activeTeacherObjectives = useMemo(
    () =>
      (activeDudi?.objectives ?? []).filter(
        (o) => o.assessorRole === "TEACHER"
      ),
    [activeDudi]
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
    if (
      activeDudi &&
      activeDudi.objectives.length > 0 &&
      selectedObjIds.length === 0
    ) {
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
          classSemester: classSemester.trim() || "XII / Semester 1–2",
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
      setDraft({
        ...data.draft,
        updatedAtIso: new Date().toISOString(),
      });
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
              ? `Draf modul 6 bulan berhasil dibuat oleh AI Gemini (${data.draft.aiModelUsed}). Tinjau Preview Dokumen di sebelah kanan, edit bila perlu, lalu klik Simpan Modul.`
              : "Draf modul 6 bulan berhasil dirakit dari data DUDI + TP DUDI & TP Guru sesuai Panduan 2026. Tinjau Preview Dokumen di sebelah kanan, lalu klik Simpan Modul.",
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
      setFeedback({
        type: "err",
        text: "Isi minimal 1 baris Kemitraan Pembelajaran (min. 3 karakter).",
      });
      return;
    }
    if (cleanedContent.pemanfaatanDigital.length === 0) {
      setFeedback({
        type: "err",
        text: "Isi minimal 1 baris Pemanfaatan Digital (min. 3 karakter).",
      });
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
      setFeedback({
        type: "err",
        text: "Isi minimal 1 butir Asesmen Mandiri.",
      });
      return;
    }
    if (cleanedContent.jurnalRefleksi.length === 0) {
      setFeedback({
        type: "err",
        text: "Isi minimal 1 pertanyaan Jurnal Refleksi (min. 5 karakter).",
      });
      return;
    }
    if (cleanedContent.jobSheet.ketentuanK3lh.length === 0) {
      setFeedback({
        type: "err",
        text: "Isi minimal 1 ketentuan K3LH pada Job Sheet.",
      });
      return;
    }
    if (cleanedContent.jobSheet.langkahKerja.length === 0) {
      setFeedback({
        type: "err",
        text: "Isi minimal 1 langkah kerja pada Job Sheet.",
      });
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
        prev
          ? {
              ...prev,
              id: savedId,
              updatedAtIso: new Date().toISOString(),
              content: cleanedContent,
            }
          : null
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

  async function handleOpenSaved(id: string, focusPreview = false) {
    if (
      dirty &&
      !window.confirm(
        "Draf modul saat ini memiliki perubahan yang belum disimpan. Buka modul lain tanpa menyimpan?"
      )
    ) {
      return;
    }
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
      updatedAtIso: m.updatedAt,
      content: m.content,
    });
    setDirty(false);
    setMobilePane(focusPreview ? "preview" : "editor");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDeleteModule(row: SavedModuleRow) {
    if (!window.confirm(`Hapus modul ajar "${row.title}"?`)) return;
    const res = await fetch(`/api/modules/${row.id}`, { method: "DELETE" });
    if (res.ok) {
      if (draft?.id === row.id) {
        setDraft(null);
        setDirty(false);
      }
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
        isAdminScope && teacherFilter !== "ALL"
          ? d.teacherId === teacherFilter
          : true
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
    setMobilePane("editor");
  }

  function updateDraftMeta(patch: Partial<EditableDraft>) {
    setDirty(true);
    setDraft((prev) => (prev ? { ...prev, ...patch } : null));
  }

  function updateContent(patch: Partial<TeachingModuleContent>) {
    setDirty(true);
    setDraft((prev) =>
      prev ? { ...prev, content: { ...prev.content, ...patch } } : null
    );
  }

  const filteredModules = modules.filter((m) => {
    if (
      isAdminScope &&
      teacherFilter !== "ALL" &&
      m.teacherId !== teacherFilter
    ) {
      return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [m.title, m.dudi.name, m.concentration, m.teacher.name]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  // Susun objek dokumen lengkap untuk Live Preview A4
  const previewDocData: ModuleDocumentData | null = useMemo(() => {
    if (!draft) return null;
    const dudiMeta = draftDudi;
    return {
      title: draft.title || "Modul Ajar PKL 6 Bulan",
      programKeahlian:
        draft.programKeahlian || dudiMeta?.programKeahlian || "-",
      concentration: draft.concentration || dudiMeta?.concentration || "-",
      phase: draft.phase || "F",
      classSemester: draft.classSemester || "XII / Semester 1–2",
      duration:
        draft.duration ||
        "6 Bulan (24 Minggu · Orientasi 8 JP + Praktik Kerja DUDI)",
      sourceMode: draft.sourceMode,
      aiModelUsed: draft.aiModelUsed,
      updatedAtIso: draft.updatedAtIso || new Date().toISOString(),
      schoolName: dudiMeta?.schoolName || "SMK Negeri 1 Klungkung",
      schoolAddress: dudiMeta?.schoolAddress || "",
      teacherName: dudiMeta?.teacherName || "Guru Pembimbing PKL",
      teacherNip: dudiMeta?.teacherNip || "",
      teacherSignatureUrl: dudiMeta?.teacherSignatureUrl ?? null,
      dudiName: dudiMeta?.name || "Mitra Dunia Kerja",
      dudiAddress: dudiMeta?.address || "",
      instructorName: dudiMeta?.instructorName || "Instruktur DUDI",
      instructorSignatureUrl: dudiMeta?.instructorSignatureUrl ?? null,
      headmasterName: dudiMeta?.headmasterName || draft.content.headmasterName,
      headmasterNip: dudiMeta?.headmasterNip || draft.content.headmasterNip,
      academicYear: dudiMeta?.academicYear || "2026/2027",
      cityName: dudiMeta?.cityName || "Klungkung",
      kkm: dudiMeta?.kkm ?? 70,
      letterheadUrl: dudiMeta?.letterheadUrl ?? "",
      content: draft.content,
    };
  }, [draft, draftDudi]);

  const hasKopImage = Boolean(
    previewDocData && !isBrandingDisabled(previewDocData.letterheadUrl)
  );

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-hero-banner p-6 text-white shadow-md flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100/90">
            Perencanaan Pembelajaran Mendalam 6 Bulan · Panduan PKL SMK Revisi 27/8/2026
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Generator Modul Ajar PKL (6 Bulan)
          </h1>
          <p className="text-xs text-emerald-50/90 max-w-2xl">
            Susun modul ajar resmi 6 bulan (Identifikasi + 8 Dimensi Profil Lulusan,
            Desain + TP DUDI &amp; TP Guru, Matriks 6 Bulan, Memahami–Mengaplikasi–Merefleksi,
            Asesmen Mandiri, Job Sheet, Refleksi &amp; Ceklis Biner 0/1) lengkap dengan{" "}
            <strong>Preview Dokumen A4 Live</strong> di sebelah editor.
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

      {/* Mobile / Tablet Pane Switcher */}
      <div className="xl:hidden flex items-center gap-1.5 rounded-xl border border-line bg-white p-1 shadow-2xs w-fit">
        <button
          type="button"
          onClick={() => setMobilePane("editor")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
            mobilePane === "editor"
              ? "bg-brand-gradient text-white shadow-2xs"
              : "text-muted hover:text-ink"
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" />
          {draft ? "Editor Draf Modul" : "Setup Generator"}
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("preview")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
            mobilePane === "preview"
              ? "bg-brand-gradient text-white shadow-2xs"
              : "text-muted hover:text-ink"
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          Preview Dokumen A4
        </button>
      </div>

      {/* Main Side-by-Side Split Layout: Left (Setup / Editor) + Right (Live A4 Document Preview) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Generator Setup OR Structured Draft Editor */}
        <div
          className={`xl:col-span-6 space-y-4 ${
            mobilePane === "preview" ? "hidden xl:block" : "block"
          }`}
        >
          {!draft ? (
            <section className="rounded-2xl border border-line card-glass p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2 pb-3 border-b border-line">
                <BookOpen className="w-4 h-4 text-brand-700" />
                <div>
                  <h2 className="text-sm font-extrabold text-brand-950">
                    Buat Modul Ajar 6 Bulan dari Data DUDI &amp; TP
                  </h2>
                  <p className="text-[11px] text-muted">
                    Pilih mitra DUDI — sistem otomatis memuat{" "}
                    <strong>TP Instruktur DUDI</strong> dan{" "}
                    <strong>TP Guru Pembimbing</strong> yang relevan.
                  </p>
                </div>
              </div>

              {loading ? (
                <div className="h-40 rounded-xl bg-slate-100 animate-pulse" />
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
                  <div className="grid sm:grid-cols-2 gap-3.5">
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
                        {scopedDudis.map((d) => {
                          const dudiTpCnt = d.objectives.filter(
                            (o) => o.assessorRole === "INSTRUCTOR"
                          ).length;
                          const guruTpCnt = d.objectives.filter(
                            (o) => o.assessorRole === "TEACHER"
                          ).length;
                          return (
                            <option key={d.id} value={d.id}>
                              {d.name} — {d.concentration || "Jurusan belum diisi"}
                              {d.sectorLabel ? ` (${d.sectorLabel})` : ""} ·{" "}
                              {dudiTpCnt} TP DUDI + {guruTpCnt} TP Guru ·{" "}
                              {d.studentCount} murid
                              {isAdminScope ? ` · ${d.teacherName}` : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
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
                        Alokasi Waktu (Standar 6 Bulan)
                      </label>
                      <input
                        type="text"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        placeholder="6 Bulan (24 Minggu · Orientasi 8 JP + Praktik Kerja DUDI)"
                        className="w-full rounded-xl bg-white px-3 py-2 text-xs"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-ink mb-1">
                        Fokus Pekerjaan / SOP Khusus DUDI (opsional)
                      </label>
                      <input
                        type="text"
                        value={focusTopic}
                        onChange={(e) => setFocusTopic(e.target.value)}
                        placeholder="Mis: Pemotretan produk UMKM & editing video Reels; atau SOP cetak digital & finishing..."
                        className="w-full rounded-xl bg-white px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  {/* Checklist TP Lengkap: TP Instruktur DUDI + TP Guru Pembimbing */}
                  {activeDudi && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-brand-950">
                          2. Tujuan Pembelajaran (Terpilih {selectedObjIds.length}/
                          {activeDudi.objectives.length} ·{" "}
                          <span className="text-sky-800">
                            {activeInstructorObjectives.length} DUDI
                          </span>{" "}
                          +{" "}
                          <span className="text-emerald-800">
                            {activeTeacherObjectives.length} Guru
                          </span>
                          )
                        </p>
                        {activeDudi.objectives.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedObjIds(
                                  activeDudi.objectives.map((o) => o.id)
                                )
                              }
                              className="rounded-lg border border-line bg-white hover:bg-sky-50 px-2 py-1 font-semibold"
                            >
                              Semua (DUDI + Guru)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedObjIds(
                                  activeInstructorObjectives.map((o) => o.id)
                                )
                              }
                              className="rounded-lg border border-line bg-white hover:bg-slate-50 px-2 py-1 font-semibold"
                            >
                              TP DUDI Saja
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedObjIds(
                                  activeTeacherObjectives.map((o) => o.id)
                                )
                              }
                              className="rounded-lg border border-line bg-white hover:bg-slate-50 px-2 py-1 font-semibold"
                            >
                              TP Guru Saja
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
                        <div className="space-y-3">
                          {/* Grup 1: TP Instruktur DUDI */}
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-900 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-sky-600" />
                              TP Instruktur DUDI ({activeInstructorObjectives.length})
                            </p>
                            {activeInstructorObjectives.length === 0 ? (
                              <p className="text-[11px] text-amber-800 italic bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                                Belum ada TP khusus Instruktur untuk {activeDudi.name}.
                              </p>
                            ) : (
                              <div className="space-y-1.5">
                                {activeInstructorObjectives.map((o) => {
                                  const checked = selectedObjIds.includes(o.id);
                                  return (
                                    <label
                                      key={o.id}
                                      className={`rounded-xl border p-2.5 flex items-start gap-2.5 cursor-pointer transition-colors text-xs ${
                                        checked
                                          ? "border-sky-400/70 bg-sky-50/60"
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
                                        <span className="inline-block rounded px-1.5 py-0.5 text-[10px] font-bold mr-1.5 bg-sky-100 text-sky-900">
                                          DUDI
                                        </span>
                                        <span className="font-mono text-[10px] text-muted">
                                          {o.indicatorCount} ind · bobot {o.weight}
                                        </span>
                                        <p className="font-semibold text-brand-950 leading-snug mt-0.5">
                                          {o.title}
                                        </p>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* Grup 2: TP Guru Pembimbing */}
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-600" />
                              TP Guru Pembimbing ({activeTeacherObjectives.length})
                            </p>
                            {activeTeacherObjectives.length === 0 ? (
                              <p className="text-[11px] text-amber-800 italic bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                                Belum ada TP Guru Pembimbing yang cocok untuk{" "}
                                {activeDudi.concentration || activeDudi.name}. Muat
                                template 4 TP di Rubric Builder.
                              </p>
                            ) : (
                              <div className="space-y-1.5">
                                {activeTeacherObjectives.map((o) => {
                                  const checked = selectedObjIds.includes(o.id);
                                  return (
                                    <label
                                      key={o.id}
                                      className={`rounded-xl border p-2.5 flex items-start gap-2.5 cursor-pointer transition-colors text-xs ${
                                        checked
                                          ? "border-emerald-400/70 bg-emerald-50/60"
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
                                        <span className="inline-block rounded px-1.5 py-0.5 text-[10px] font-bold mr-1.5 bg-emerald-100 text-emerald-900">
                                          GURU
                                        </span>
                                        <span className="font-mono text-[10px] text-muted">
                                          {o.indicatorCount} ind · bobot {o.weight}
                                        </span>
                                        <p className="font-semibold text-brand-950 leading-snug mt-0.5">
                                          {o.title}
                                        </p>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="pt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-line">
                    <div className="text-[11px]">
                      {activeDudi &&
                        activeDudi.objectives.length > 0 &&
                        selectedObjIds.length === 0 && (
                          <span className="text-red-700 font-semibold">
                            Pilih minimal 1 TP di atas sebelum men-generate modul.
                          </span>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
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
                        className="inline-flex items-center gap-1.5 rounded-xl border border-brand-800 bg-white hover:bg-brand-50 text-brand-950 px-3.5 py-2.5 text-xs font-bold transition-colors disabled:opacity-50"
                      >
                        <FileText className="w-4 h-4 text-brand-700" />
                        {generatingMode === "TEMPLATE"
                          ? "Merakit Draf..."
                          : "Generate Lokal (Offline)"}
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
                            ? `Generate modul 6 bulan kontekstual dengan Google Gemini (${aiStatus.model})`
                            : "Admin perlu menyetel Gemini API Key di menu API Key AI terlebih dahulu"
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-4 py-2.5 text-xs font-bold shadow-sm transition-all disabled:opacity-50"
                      >
                        <Sparkles
                          className={`w-4 h-4 ${
                            generatingMode === "AI_GEMINI" ? "animate-spin" : ""
                          }`}
                        />
                        {generatingMode === "AI_GEMINI"
                          ? "AI Gemini Menyusun..."
                          : "Generate dengan AI Gemini"}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>
          ) : (
            /* STRUCTURED DRAFT EDITOR (Left Pane when draft is open) */
            <section className="rounded-2xl border-2 border-brand-700/40 card-glass p-5 space-y-4 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="rounded-full bg-brand-gradient text-white px-2.5 py-0.5 text-[10px] font-bold">
                      {draft.id ? "Edit Modul Tersimpan" : "Draf Modul 6 Bulan"}
                    </span>
                    <span className="rounded-full border border-line bg-slate-50 text-ink px-2 py-0.5 text-[10px] font-mono font-semibold">
                      {draft.sourceMode === "AI_GEMINI"
                        ? `AI: ${draft.aiModelUsed}`
                        : "Template 2026"}
                    </span>
                    <span className="text-[10px] font-mono text-muted">
                      {draft.content.objectives.length} TP terkunci
                    </span>
                  </div>
                  <h2 className="text-sm font-extrabold text-brand-950 leading-snug line-clamp-2">
                    {draft.title}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveDraft}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-3.5 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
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
              <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">Judul Modul Ajar</label>
                  <input
                    value={draft.title}
                    onChange={(e) => updateDraftMeta({ title: e.target.value })}
                    className="w-full rounded-xl bg-white px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Program Keahlian
                  </label>
                  <input
                    value={draft.programKeahlian}
                    onChange={(e) =>
                      updateDraftMeta({ programKeahlian: e.target.value })
                    }
                    className="w-full rounded-xl bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Konsentrasi Keahlian
                  </label>
                  <input
                    value={draft.concentration}
                    onChange={(e) =>
                      updateDraftMeta({ concentration: e.target.value })
                    }
                    className="w-full rounded-xl bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Kelas / Semester
                  </label>
                  <input
                    value={draft.classSemester}
                    onChange={(e) =>
                      updateDraftMeta({ classSemester: e.target.value })
                    }
                    className="w-full rounded-xl bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Alokasi Waktu (6 Bulan)
                  </label>
                  <input
                    value={draft.duration}
                    onChange={(e) =>
                      updateDraftMeta({ duration: e.target.value })
                    }
                    className="w-full rounded-xl bg-white px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              {/* A. Identifikasi */}
              <div className="rounded-xl border border-line bg-canvas/60 p-3.5 space-y-2.5 text-xs">
                <h3 className="font-extrabold text-brand-950 uppercase text-[11px] tracking-wider">
                  A. Identifikasi (8 Dimensi Profil Lulusan &amp; Kesiapan)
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
                            ? draft.content.dimensiProfilLulusan.filter(
                                (x) => x !== dim
                              )
                            : [...draft.content.dimensiProfilLulusan, dim];
                          if (next.length > 0) {
                            updateContent({ dimensiProfilLulusan: next });
                          }
                        }}
                        className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold border transition-all ${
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
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1">
                      Kesiapan Murid
                    </label>
                    <textarea
                      rows={3}
                      value={draft.content.kesiapanMurid}
                      onChange={(e) =>
                        updateContent({ kesiapanMurid: e.target.value })
                      }
                      className="w-full rounded-xl bg-white p-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Karakteristik Materi
                    </label>
                    <textarea
                      rows={3}
                      value={draft.content.karakteristikMateri}
                      onChange={(e) =>
                        updateContent({ karakteristikMateri: e.target.value })
                      }
                      className="w-full rounded-xl bg-white p-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* B. Desain Pembelajaran */}
              <div className="rounded-xl border border-line bg-canvas/60 p-3.5 space-y-2.5 text-xs">
                <h3 className="font-extrabold text-brand-950 uppercase text-[11px] tracking-wider">
                  B. Desain Pembelajaran &amp; Program 6 Bulan
                </h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1">
                      Praktik Pedagogis
                    </label>
                    <textarea
                      rows={2}
                      value={draft.content.praktikPedagogis}
                      onChange={(e) =>
                        updateContent({ praktikPedagogis: e.target.value })
                      }
                      className="w-full rounded-xl bg-white p-2 text-xs"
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
                        updateContent({
                          lingkunganPembelajaran: e.target.value,
                        })
                      }
                      className="w-full rounded-xl bg-white p-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Kemitraan (Enter = baris baru)
                    </label>
                    <textarea
                      rows={3}
                      value={draft.content.kemitraanPembelajaran.join("\n")}
                      onChange={(e) =>
                        updateContent({
                          kemitraanPembelajaran: rawLines(e.target.value),
                        })
                      }
                      className="w-full rounded-xl bg-white p-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Pemanfaatan Digital (Enter = baris baru)
                    </label>
                    <textarea
                      rows={3}
                      value={draft.content.pemanfaatanDigital.join("\n")}
                      onChange={(e) =>
                        updateContent({
                          pemanfaatanDigital: rawLines(e.target.value),
                        })
                      }
                      className="w-full rounded-xl bg-white p-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold mb-1">
                      Lintas Disiplin Ilmu (1 per baris)
                    </label>
                    <textarea
                      rows={2}
                      value={draft.content.lintasDisiplin.join("\n")}
                      onChange={(e) =>
                        updateContent({
                          lintasDisiplin: rawLines(e.target.value),
                        })
                      }
                      className="w-full rounded-xl bg-white p-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold mb-1">
                      Deskripsi Pelaksanaan Pembelajaran (6 Bulan)
                    </label>
                    <textarea
                      rows={3}
                      value={draft.content.deskripsiPelaksanaan}
                      onChange={(e) =>
                        updateContent({
                          deskripsiPelaksanaan: e.target.value,
                        })
                      }
                      className="w-full rounded-xl bg-white p-2 text-xs"
                    />
                  </div>
                </div>

                {/* Matriks Program 6 Bulan (Collapsible Editor) */}
                <div className="pt-1 border-t border-line/70">
                  <button
                    type="button"
                    onClick={() => setShowSixMonthEditor((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-900 hover:underline"
                  >
                    <CalendarRange className="w-3.5 h-3.5 text-brand-700" />
                    {showSixMonthEditor
                      ? "Sembunyikan Editor Matriks 6 Bulan"
                      : `Edit Matriks Program PKL 6 Bulan (${
                          (draft.content.rencanaEnamBulan ?? []).length
                        } tahap)`}
                  </button>
                  {showSixMonthEditor && (
                    <div className="mt-2 space-y-2">
                      {(draft.content.rencanaEnamBulan ?? []).map((m, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-line bg-white p-2.5 space-y-1.5"
                        >
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              value={m.bulanKe}
                              onChange={(e) => {
                                const next = [
                                  ...(draft.content.rencanaEnamBulan ?? []),
                                ];
                                next[idx] = {
                                  ...next[idx],
                                  bulanKe: e.target.value,
                                };
                                updateContent({ rencanaEnamBulan: next });
                              }}
                              placeholder="Bulan 1 (Minggu 1–4)"
                              className="rounded-lg px-2 py-1 text-[11px] font-bold"
                            />
                            <input
                              value={m.fokusTahap}
                              onChange={(e) => {
                                const next = [
                                  ...(draft.content.rencanaEnamBulan ?? []),
                                ];
                                next[idx] = {
                                  ...next[idx],
                                  fokusTahap: e.target.value,
                                };
                                updateContent({ rencanaEnamBulan: next });
                              }}
                              placeholder="Fokus tahap..."
                              className="rounded-lg px-2 py-1 text-[11px] font-semibold"
                            />
                          </div>
                          <input
                            value={m.keterkaitanTp ?? ""}
                            onChange={(e) => {
                              const next = [
                                ...(draft.content.rencanaEnamBulan ?? []),
                              ];
                              next[idx] = {
                                ...next[idx],
                                keterkaitanTp: e.target.value,
                              };
                              updateContent({ rencanaEnamBulan: next });
                            }}
                            placeholder="Keterkaitan TP DUDI & TP Guru..."
                            className="w-full rounded-lg px-2 py-1 text-[11px]"
                          />
                          <textarea
                            rows={2}
                            value={m.kegiatanUtama}
                            onChange={(e) => {
                              const next = [
                                ...(draft.content.rencanaEnamBulan ?? []),
                              ];
                              next[idx] = {
                                ...next[idx],
                                kegiatanUtama: e.target.value,
                              };
                              updateContent({ rencanaEnamBulan: next });
                            }}
                            placeholder="Kegiatan utama bulan ini..."
                            className="w-full rounded-lg p-1.5 text-[11px]"
                          />
                          <input
                            value={m.targetBukti ?? ""}
                            onChange={(e) => {
                              const next = [
                                ...(draft.content.rencanaEnamBulan ?? []),
                              ];
                              next[idx] = {
                                ...next[idx],
                                targetBukti: e.target.value,
                              };
                              updateContent({ rencanaEnamBulan: next });
                            }}
                            placeholder="Target bukti / luaran..."
                            className="w-full rounded-lg px-2 py-1 text-[11px]"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* C. Langkah-langkah Pembelajaran */}
              <div className="rounded-xl border border-line bg-canvas/60 p-3.5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-extrabold text-brand-950 uppercase text-[11px] tracking-wider">
                    C. Langkah Pembelajaran (1 langkah per baris)
                  </h3>
                  <input
                    value={
                      draft.content.durasiOrientasi ??
                      "8 JP (Minggu 1 — Bulan 1)"
                    }
                    onChange={(e) =>
                      updateContent({ durasiOrientasi: e.target.value })
                    }
                    className="rounded-lg bg-white px-2 py-1 text-[11px] w-48"
                    title="Alokasi waktu Orientasi"
                  />
                </div>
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
                    className="w-full rounded-xl bg-white p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    2. Mengaplikasi — {draft.content.aktivitasMengaplikasi.judul}
                  </label>
                  <textarea
                    rows={4}
                    value={draft.content.aktivitasMengaplikasi.langkah.join(
                      "\n"
                    )}
                    onChange={(e) =>
                      updateContent({
                        aktivitasMengaplikasi: {
                          ...draft.content.aktivitasMengaplikasi,
                          langkah: rawLines(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-xl bg-white p-2 text-xs"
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
                    className="w-full rounded-xl bg-white p-2 text-xs"
                  />
                </div>
              </div>

              {/* D. Strategi Asesmen */}
              <div className="rounded-xl border border-line bg-canvas/60 p-3.5 space-y-2.5 text-xs">
                <h3 className="font-extrabold text-brand-950 uppercase text-[11px] tracking-wider">
                  D. Strategi Asesmen (Awal, Proses &amp; Akhir)
                </h3>
                <div className="grid sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">
                      Asesmen Awal
                    </label>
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
                      className="w-full rounded-xl bg-white p-2 text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Asesmen Proses
                    </label>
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
                      className="w-full rounded-xl bg-white p-2 text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Asesmen Akhir
                    </label>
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
                      className="w-full rounded-xl bg-white p-2 text-[11px]"
                    />
                  </div>
                </div>
              </div>

              {/* Lampiran Editor: Asesmen Mandiri, Job Sheet (incl. Langkah Kerja), Refleksi, Kepala Sekolah */}
              <div className="rounded-xl border border-line bg-canvas/60 p-3.5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-brand-950 text-[11px] uppercase">
                    Lampiran: Asesmen Mandiri ({draft.content.asesmenMandiri.length}{" "}
                    butir)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateContent({
                        asesmenMandiri: [
                          ...draft.content.asesmenMandiri,
                          {
                            category: "Umum",
                            statement: "Pernyataan baru...",
                            expectedAnswer: "Benar",
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-brand-800 hover:underline"
                  >
                    <Plus className="w-3 h-3" />
                    Tambah Butir
                  </button>
                </div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {draft.content.asesmenMandiri.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-1.5 bg-white p-1.5 rounded-lg border border-line"
                    >
                      <span className="font-mono text-[10px] text-muted mt-1">
                        {idx + 1}.
                      </span>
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

                <div className="pt-2 border-t border-line/70 space-y-2">
                  <div className="grid sm:grid-cols-3 gap-2">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold mb-1">
                        Nama Pekerjaan (Job Sheet)
                      </label>
                      <input
                        value={draft.content.jobSheet.namaPekerjaan}
                        onChange={(e) =>
                          updateContent({
                            jobSheet: {
                              ...draft.content.jobSheet,
                              namaPekerjaan: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-lg bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        Estimasi Durasi
                      </label>
                      <input
                        value={draft.content.jobSheet.estimasiDurasi}
                        onChange={(e) =>
                          updateContent({
                            jobSheet: {
                              ...draft.content.jobSheet,
                              estimasiDurasi: e.target.value,
                            },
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
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setShowJobStepsEditor((v) => !v)}
                        className="text-[11px] font-bold text-brand-900 hover:underline"
                      >
                        {showJobStepsEditor
                          ? "Sembunyikan Langkah Kerja Job Sheet"
                          : `Edit Langkah Kerja Job Sheet (${draft.content.jobSheet.langkahKerja.length} tahap)`}
                      </button>
                      {showJobStepsEditor && (
                        <button
                          type="button"
                          onClick={() =>
                            updateContent({
                              jobSheet: {
                                ...draft.content.jobSheet,
                                langkahKerja: [
                                  ...draft.content.jobSheet.langkahKerja,
                                  {
                                    title: "Tahap Baru",
                                    instruction: "Tuliskan panduan kerja murid...",
                                  },
                                ],
                              },
                            })
                          }
                          className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-brand-800 hover:underline"
                        >
                          <Plus className="w-3 h-3" />
                          Tahap
                        </button>
                      )}
                    </div>
                    {showJobStepsEditor && (
                      <div className="mt-2 space-y-1.5">
                        {draft.content.jobSheet.langkahKerja.map((st, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg border border-line bg-white p-2 space-y-1"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] text-muted">
                                {idx + 1}.
                              </span>
                              <input
                                value={st.title}
                                onChange={(e) => {
                                  const next = [
                                    ...draft.content.jobSheet.langkahKerja,
                                  ];
                                  next[idx] = { ...next[idx], title: e.target.value };
                                  updateContent({
                                    jobSheet: {
                                      ...draft.content.jobSheet,
                                      langkahKerja: next,
                                    },
                                  });
                                }}
                                className="flex-1 rounded px-2 py-1 text-[11px] font-bold"
                              />
                              {draft.content.jobSheet.langkahKerja.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateContent({
                                      jobSheet: {
                                        ...draft.content.jobSheet,
                                        langkahKerja:
                                          draft.content.jobSheet.langkahKerja.filter(
                                            (_, i) => i !== idx
                                          ),
                                      },
                                    })
                                  }
                                  className="p-1 text-muted hover:text-red-700"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                            <textarea
                              rows={2}
                              value={st.instruction}
                              onChange={(e) => {
                                const next = [
                                  ...draft.content.jobSheet.langkahKerja,
                                ];
                                next[idx] = {
                                  ...next[idx],
                                  instruction: e.target.value,
                                };
                                updateContent({
                                  jobSheet: {
                                    ...draft.content.jobSheet,
                                    langkahKerja: next,
                                  },
                                });
                              }}
                              className="w-full rounded p-1.5 text-[11px]"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Pertanyaan Jurnal Refleksi (1 per baris)
                    </label>
                    <textarea
                      rows={3}
                      value={draft.content.jurnalRefleksi.join("\n")}
                      onChange={(e) =>
                        updateContent({
                          jurnalRefleksi: rawLines(e.target.value),
                        })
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
        </div>

        {/* RIGHT COLUMN: Side-by-Side Live A4 Document Preview */}
        <aside
          className={`xl:col-span-6 xl:sticky xl:top-4 ${
            mobilePane === "editor" ? "hidden xl:block" : "block"
          }`}
        >
          <div className="rounded-2xl border border-line card-glass overflow-hidden shadow-sm">
            {/* Preview Toolbar */}
            <div className="bg-soft-gradient border-b border-line px-4 py-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-brand-700" />
                  <h2 className="text-xs sm:text-sm font-extrabold text-brand-950">
                    Preview Dokumen Modul Ajar (A4)
                  </h2>
                  {draft && (
                    <span className="rounded-full bg-emerald-100 border border-emerald-300 text-emerald-900 px-2 py-0.5 text-[10px] font-bold">
                      Live
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {draft && (
                    <button
                      type="button"
                      onClick={() => setFullscreenPreview(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-sky-50 text-brand-950 px-2.5 py-1.5 text-[11px] font-bold"
                      title="Buka preview dokumen layar penuh"
                    >
                      <Maximize2 className="w-3 h-3 text-brand-700" />
                      Layar Penuh
                    </button>
                  )}
                  {draft?.id && (
                    <>
                      <Link
                        href={`/reports/module/${draft.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-gradient text-white px-2.5 py-1.5 text-[11px] font-bold"
                      >
                        <Printer className="w-3 h-3" />
                        Cetak PDF
                      </Link>
                      <a
                        href={`/api/modules/${draft.id}/export-word`}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 px-2.5 py-1.5 text-[11px] font-bold"
                      >
                        <FileDown className="w-3 h-3" />
                        .doc
                      </a>
                    </>
                  )}
                </div>
              </div>

              {draft && (
                <div className="flex flex-wrap items-center gap-3 pt-1.5 border-t border-line/70 text-[11px]">
                  {hasKopImage && (
                    <label className="inline-flex items-center gap-1 font-semibold text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={previewKop}
                        onChange={(e) => setPreviewKop(e.target.checked)}
                      />
                      Kop Gambar
                    </label>
                  )}
                  <label className="inline-flex items-center gap-1 font-semibold text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={previewAttachments}
                      onChange={(e) => setPreviewAttachments(e.target.checked)}
                    />
                    Lampiran 1–3
                  </label>
                  {previewAttachments && (
                    <label className="inline-flex items-center gap-1 font-semibold text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={previewAnswerKey}
                        onChange={(e) => setPreviewAnswerKey(e.target.checked)}
                      />
                      Kunci B/S
                    </label>
                  )}
                  <label className="inline-flex items-center gap-1 font-semibold text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={previewRubrics}
                      onChange={(e) => setPreviewRubrics(e.target.checked)}
                    />
                    Ceklis 0/1 ({draft.content.objectives.length} TP)
                  </label>
                </div>
              )}
            </div>

            {/* Preview Body */}
            <div className="p-3.5 bg-slate-100/80 max-h-[calc(100vh-11rem)] overflow-y-auto">
              {previewDocData ? (
                <ModuleDocumentView
                  data={previewDocData}
                  useImageKop={previewKop && hasKopImage}
                  showAttachments={previewAttachments}
                  showAnswerKey={previewAnswerKey}
                  showRubricTables={previewRubrics}
                  compactPreview
                />
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 space-y-4 text-center">
                  <div className="w-11 h-11 rounded-2xl bg-soft-gradient border border-line text-brand-700 flex items-center justify-center mx-auto">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 max-w-md mx-auto">
                    <p className="text-sm font-extrabold text-brand-950">
                      Pratinjau Dokumen A4 Akan Tampil Otomatis di Sini
                    </p>
                    <p className="text-xs text-muted leading-relaxed">
                      Pilih Mitra DUDI dan TP di panel kiri lalu klik{" "}
                      <strong>Generate Lokal</strong> atau{" "}
                      <strong>Generate dengan AI Gemini</strong> (atau klik{" "}
                      <strong>Preview</strong> pada modul tersimpan di bawah).
                    </p>
                  </div>
                  {activeDudi && (
                    <div className="text-left rounded-xl bg-soft-gradient border border-line p-3.5 text-xs space-y-1.5 max-w-md mx-auto">
                      <p className="font-bold text-brand-950">
                        Ringkasan Siap Generate:
                      </p>
                      <p className="text-muted">
                        Mitra DUDI:{" "}
                        <strong className="text-ink">{activeDudi.name}</strong>
                      </p>
                      <p className="text-muted">
                        Konsentrasi:{" "}
                        <strong className="text-ink">
                          {activeDudi.concentration || "-"}
                        </strong>
                      </p>
                      <p className="text-muted">
                        Alokasi Waktu:{" "}
                        <strong className="text-ink">{duration}</strong>
                      </p>
                      <p className="text-muted">
                        TP Terpilih:{" "}
                        <strong className="text-sky-900">
                          {
                            activeInstructorObjectives.filter((o) =>
                              selectedObjIds.includes(o.id)
                            ).length
                          }{" "}
                          TP DUDI
                        </strong>{" "}
                        +{" "}
                        <strong className="text-emerald-900">
                          {
                            activeTeacherObjectives.filter((o) =>
                              selectedObjIds.includes(o.id)
                            ).length
                          }{" "}
                          TP Guru
                        </strong>
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Fullscreen A4 Preview Modal */}
      {fullscreenPreview && previewDocData && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex flex-col p-3 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFullscreenPreview(false);
          }}
        >
          <div className="max-w-[225mm] w-full mx-auto bg-white rounded-2xl border border-line shadow-2xl flex flex-col max-h-full overflow-hidden">
            <div className="px-4 py-3 bg-soft-gradient border-b border-line flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-brand-700" />
                <span className="text-xs sm:text-sm font-extrabold text-brand-950">
                  Preview Layar Penuh — {previewDocData.title}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {draft?.id && (
                  <Link
                    href={`/reports/module/${draft.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-gradient text-white px-3 py-1.5 text-xs font-bold"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Buka Halaman Cetak PDF
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setFullscreenPreview(false)}
                  className="p-1.5 rounded-lg border border-line bg-white hover:bg-slate-50 text-ink"
                  aria-label="Tutup preview layar penuh"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 sm:p-6 bg-slate-100 overflow-y-auto flex-1">
              <ModuleDocumentView
                data={previewDocData}
                useImageKop={previewKop && hasKopImage}
                showAttachments={previewAttachments}
                showAnswerKey={previewAnswerKey}
                showRubricTables={previewRubrics}
              />
            </div>
          </div>
        </div>
      )}

      {/* Saved Modules Library */}
      <section className="space-y-3 pt-2">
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
              <div
                key={i}
                className="h-36 rounded-2xl bg-white border border-line"
              />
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
                  <button
                    type="button"
                    onClick={() => handleOpenSaved(m.id, true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-2.5 py-1.5 text-[11px] font-bold"
                    title="Lihat preview dokumen di panel kanan"
                  >
                    <Eye className="w-3 h-3" />
                    Preview
                  </button>
                  <Link
                    href={`/reports/module/${m.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-gradient text-white px-2.5 py-1.5 text-[11px] font-bold flex-1 justify-center"
                  >
                    <Printer className="w-3 h-3" />
                    PDF
                  </Link>
                  <a
                    href={`/api/modules/${m.id}/export-word`}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 px-2 py-1.5 text-[11px] font-semibold"
                    title="Unduh file Word (.doc) siap edit"
                  >
                    <FileDown className="w-3 h-3" />
                    .doc
                  </a>
                  <button
                    type="button"
                    onClick={() => handleOpenSaved(m.id, false)}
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
