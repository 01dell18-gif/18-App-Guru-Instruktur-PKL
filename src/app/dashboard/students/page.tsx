"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Building2,
  Download,
  Edit3,
  Lock,
  Plus,
  Printer,
  Repeat2,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import type { StudentConsolidation } from "@/lib/consolidation";
import { CONCENTRATION_OPTIONS } from "@/lib/concentrations";
import { formatDateShortId, toIsoDateInput } from "@/lib/format";
import { formatScoreDisplay } from "@/lib/scoring";
import { FollowUpAlertBadge, StatusBadge } from "@/components/StatusBadge";
import { ExcelImportModal } from "@/components/ExcelImportModal";
import { BulkDeleteModal } from "@/components/BulkDeleteModal";

interface DudiOption {
  id: string;
  teacherId: string;
  name: string;
  instructorName: string;
  concentration: string;
  teacher?: { id: string; name: string };
}

interface TeacherOption {
  id: string;
  name: string;
  role: "ADMIN" | "TEACHER";
  isActive: boolean;
}

function getDefaultPlacementDates() {
  const start = new Date();
  const end = new Date(start);
  end.setMonth(end.getMonth() + 5);
  return {
    startDate: toIsoDateInput(start),
    endDate: toIsoDateInput(end),
  };
}

function formatPlacementStatus(status: string): {
  label: string;
  className: string;
} {
  switch (status) {
    case "COMPLETED":
      return {
        label: "Tuntas",
        className: "bg-emerald-50 text-emerald-800 border border-emerald-200",
      };
    case "ROTATED":
      return {
        label: "Selesai Rotasi",
        className: "bg-amber-50 text-amber-800 border border-amber-200",
      };
    default:
      return {
        label: "Aktif",
        className: "bg-sky-50 text-sky-800 border border-sky-200",
      };
  }
}

function cleanJobTitleDisplay(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  // Hide accidental legacy trailing dash like "Rotasi 1 —"
  if (/^rotasi\s+\d+\s*[—–-]\s*$/i.test(trimmed)) return "";
  return trimmed;
}

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentConsolidation[]>([]);
  const [dudis, setDudis] = useState<DudiOption[]>([]);
  const [isAdminScope, setIsAdminScope] = useState(false);
  const [viewerId, setViewerId] = useState("");
  const [teacherOptions, setTeacherOptions] = useState<TeacherOption[]>([]);
  const [teacherFilter, setTeacherFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  // Create / Edit student modal
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [studentModalError, setStudentModalError] = useState<string | null>(null);
  const [sForm, setSForm] = useState({
    nis: "",
    name: "",
    className: "",
    programKeahlian: "Desain Komunikasi Visual",
    concentration: "Desain Komunikasi Visual",
    teacherId: "",
  });
  const [submitting, setSubmitting] = useState(false);

  // Import & Bulk Delete modals
  const [importOpen, setImportOpen] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  // Create / Edit placement (TRS) modal
  const [placementModal, setPlacementModal] = useState<{
    mode: "create" | "edit";
    placementId?: string;
    studentId: string;
    studentName: string;
    ownerTeacherId: string;
    originalDudiId?: string;
  } | null>(null);
  const [placementModalError, setPlacementModalError] = useState<string | null>(
    null
  );
  const [pForm, setPForm] = useState(() => ({
    dudiId: "",
    jobTitle: "",
    ...getDefaultPlacementDates(),
    status: "ACTIVE" as "ACTIVE" | "COMPLETED" | "ROTATED",
    rotationOrder: 1,
  }));

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, dRes] = await Promise.all([
        fetch("/api/students", { cache: "no-store" }),
        fetch("/api/dudi-partners", { cache: "no-store" }),
      ]);
      const sData = await sRes.json();
      const dData = await dRes.json();
      if (sRes.ok) {
        setStudents(sData.students ?? []);
        setIsAdminScope(Boolean(sData.isAdminScope));
        setViewerId(sData.viewerId ?? "");
        setTeacherOptions(sData.teacherOptions ?? []);
      }
      if (dRes.ok) {
        setDudis(dData.dudiPartners ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openAddStudentModal() {
    setEditingStudentId(null);
    setStudentModalError(null);
    const preferredTeacherId =
      isAdminScope && teacherFilter !== "ALL"
        ? teacherFilter
        : isAdminScope
          ? teacherOptions.find((t) => t.role === "TEACHER" && t.isActive)?.id ??
            viewerId
          : viewerId;
    setSForm((prev) => ({
      nis: "",
      name: "",
      className: "",
      programKeahlian: prev.programKeahlian || "Desain Komunikasi Visual",
      concentration: prev.concentration || "Desain Komunikasi Visual",
      teacherId: preferredTeacherId,
    }));
    setStudentModalOpen(true);
  }

  function openEditStudentModal(c: StudentConsolidation) {
    if (c.isFinalized) {
      setFeedback({
        type: "err",
        msg: `Rapor "${c.student.name}" sudah difinalisasi dan terkunci. Buka kunci finalisasi di halaman Detail Murid sebelum mengedit biodata.`,
      });
      return;
    }
    setEditingStudentId(c.student.id);
    setStudentModalError(null);
    setSForm({
      nis: c.student.nis,
      name: c.student.name,
      className: c.student.className,
      programKeahlian: c.student.programKeahlian,
      concentration: c.student.concentration,
      teacherId: c.teacher.id,
    });
    setStudentModalOpen(true);
  }

  async function handleSaveStudent(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStudentModalError(null);
    setFeedback(null);
    try {
      const isEdit = Boolean(editingStudentId);
      const url = isEdit ? `/api/students/${editingStudentId}` : "/api/students";
      const method = isEdit ? "PATCH" : "POST";
      const payload = isEdit
        ? {
            nis: sForm.nis,
            name: sForm.name,
            className: sForm.className,
            programKeahlian: sForm.programKeahlian,
            concentration: sForm.concentration,
          }
        : {
            nis: sForm.nis,
            name: sForm.name,
            className: sForm.className,
            programKeahlian: sForm.programKeahlian,
            concentration: sForm.concentration,
            ...(isAdminScope && sForm.teacherId
              ? { teacherId: sForm.teacherId }
              : {}),
          };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setStudentModalError(
          data.error ??
            (isEdit ? "Gagal memperbarui data murid." : "Gagal menambah murid.")
        );
        return;
      }
      setStudentModalOpen(false);
      setEditingStudentId(null);
      setFeedback({
        type: "ok",
        msg: isEdit
          ? `Data murid "${data.student.name}" berhasil diperbarui.`
          : `Murid "${data.student.name}" berhasil ditambahkan.`,
      });
      await loadAll();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteStudent(id: string, name: string) {
    if (
      !window.confirm(
        `Hapus murid "${name}" beserta seluruh penempatan dan riwayat nilainya?`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/students/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setFeedback({
        type: "err",
        msg: data.error ?? `Gagal menghapus murid ${name}.`,
      });
      return;
    }
    setFeedback({ type: "ok", msg: `Murid ${name} telah dihapus.` });
    await loadAll();
  }

  function openAddPlacementModal(c: StudentConsolidation) {
    if (c.isFinalized) {
      setFeedback({
        type: "err",
        msg: `Rapor "${c.student.name}" sudah difinalisasi. Buka kunci finalisasi di Detail Murid terlebih dahulu.`,
      });
      return;
    }
    const eligibleDudis = dudis.filter((d) => d.teacherId === c.teacher.id);
    if (eligibleDudis.length === 0) {
      setFeedback({
        type: "err",
        msg: `Belum ada mitra DUDI di bawah pembimbing ${c.teacher.name}. Tambahkan DUDI terlebih dahulu di menu Mitra DUDI & PIN.`,
      });
      return;
    }
    const nextRot =
      c.placements.length > 0
        ? Math.max(...c.placements.map((p) => p.rotationOrder)) + 1
        : 1;
    const defaults = getDefaultPlacementDates();
    setPlacementModalError(null);
    setPlacementModal({
      mode: "create",
      studentId: c.student.id,
      studentName: c.student.name,
      ownerTeacherId: c.teacher.id,
    });
    setPForm({
      dudiId: eligibleDudis[0].id,
      jobTitle: "",
      startDate: defaults.startDate,
      endDate: defaults.endDate,
      status: "ACTIVE",
      rotationOrder: nextRot,
    });
  }

  function openEditPlacementModal(
    c: StudentConsolidation,
    p: StudentConsolidation["placements"][number]
  ) {
    if (c.isFinalized) {
      setFeedback({
        type: "err",
        msg: `Rapor "${c.student.name}" sudah difinalisasi. Buka kunci finalisasi di Detail Murid sebelum mengedit penempatan.`,
      });
      return;
    }
    setPlacementModalError(null);
    setPlacementModal({
      mode: "edit",
      placementId: p.id,
      studentId: c.student.id,
      studentName: c.student.name,
      ownerTeacherId: c.teacher.id,
      originalDudiId: p.dudiId,
    });
    setPForm({
      dudiId: p.dudiId,
      jobTitle: cleanJobTitleDisplay(p.jobTitle),
      startDate: toIsoDateInput(p.startDate),
      endDate: toIsoDateInput(p.endDate),
      status:
        p.status === "COMPLETED" || p.status === "ROTATED" ? p.status : "ACTIVE",
      rotationOrder: p.rotationOrder,
    });
  }

  async function handleSavePlacement(e: React.FormEvent) {
    e.preventDefault();
    if (!placementModal) return;
    setSubmitting(true);
    setPlacementModalError(null);
    setFeedback(null);
    try {
      const isEdit = placementModal.mode === "edit" && placementModal.placementId;
      const url = isEdit
        ? `/api/placements/${placementModal.placementId}`
        : "/api/placements";
      const method = isEdit ? "PATCH" : "POST";
      const payload = isEdit
        ? {
            ...(pForm.dudiId !== placementModal.originalDudiId
              ? { dudiId: pForm.dudiId }
              : {}),
            jobTitle: pForm.jobTitle.trim(),
            startDate: pForm.startDate,
            endDate: pForm.endDate,
            status: pForm.status,
            rotationOrder: pForm.rotationOrder,
          }
        : {
            ...pForm,
            jobTitle: pForm.jobTitle.trim(),
            studentId: placementModal.studentId,
          };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setPlacementModalError(
          data.error ??
            (isEdit
              ? "Gagal memperbarui penempatan DUDI."
              : "Gagal menambah penempatan DUDI.")
        );
        return;
      }
      setPlacementModal(null);
      setFeedback({
        type: "ok",
        msg: isEdit
          ? `Penempatan rotasi ${placementModal.studentName} di ${data.placement?.dudi?.name ?? "DUDI"} diperbarui.`
          : `Penempatan rotasi ke ${data.placement.dudi.name} ditambahkan.`,
      });
      await loadAll();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeletePlacement(
    c: StudentConsolidation,
    id: string,
    dudiName: string
  ) {
    if (c.isFinalized) {
      setFeedback({
        type: "err",
        msg: `Rapor "${c.student.name}" sudah difinalisasi dan terkunci. Buka kunci finalisasi terlebih dahulu.`,
      });
      return;
    }
    if (
      !window.confirm(
        `Hapus penempatan di "${dudiName}"? Nilai Instruktur pada penempatan ini juga akan terhapus.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/placements/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setFeedback({
        type: "err",
        msg: data.error ?? `Gagal menghapus penempatan di ${dudiName}.`,
      });
      return;
    }
    setFeedback({ type: "ok", msg: `Penempatan di ${dudiName} dihapus.` });
    await loadAll();
  }

  const scopedStudents = students.filter((c) =>
    isAdminScope && teacherFilter !== "ALL" ? c.teacher.id === teacherFilter : true
  );
  const filtered = scopedStudents.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.student.name.toLowerCase().includes(q) ||
      c.student.nis.toLowerCase().includes(q) ||
      c.student.className.toLowerCase().includes(q) ||
      c.student.concentration.toLowerCase().includes(q) ||
      c.teacher.name.toLowerCase().includes(q) ||
      c.placements.some((p) => p.dudiName.toLowerCase().includes(q))
    );
  });

  const exportQuery =
    isAdminScope && teacherFilter !== "ALL"
      ? `?teacherId=${encodeURIComponent(teacherFilter)}`
      : "";
  const defaultImportTeacherId =
    isAdminScope && teacherFilter !== "ALL"
      ? teacherFilter
      : teacherOptions.find((t) => t.role === "TEACHER" && t.isActive)?.id ??
        viewerId;
  const bulkScopeLabel = isAdminScope
    ? teacherFilter === "ALL"
      ? "SELURUH SEKOLAH (semua guru)"
      : `Guru: ${teacherOptions.find((t) => t.id === teacherFilter)?.name ?? "Terpilih"}`
    : "Seluruh murid binaan Anda";
  const scopedFinalizedCount = scopedStudents.filter((s) => s.isFinalized).length;

  const matchedConcentrationIdx = CONCENTRATION_OPTIONS.findIndex(
    (item) =>
      item.concentration.toLowerCase() ===
      sForm.concentration.trim().toLowerCase()
  );

  const modalEligibleDudis = placementModal
    ? dudis.filter((d) => d.teacherId === placementModal.ownerTeacherId)
    : [];

  return (
    <div className="space-y-6">
      {/* Blue -> Teal -> Green Hero Header */}
      <div className="rounded-2xl bg-hero-banner p-6 text-white shadow-md flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100/90">
            {isAdminScope
              ? "Mode Admin · Seluruh Guru Pembimbing"
              : "Manajemen Peserta Didik PKL"}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Data Murid &amp; Penempatan TRS
          </h1>
          <p className="text-xs text-emerald-50/90 max-w-2xl">
            Kelola biodata murid, impor/ekspor Excel, edit penempatan multi-DUDI
            (Training Rotation System), input nilai TP Guru, dan cetak Daftar
            Nilai Akhir PKL.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/35 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Impor Excel
          </button>
          <a
            href={`/api/students/export${exportQuery}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/35 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor .xlsx
          </a>
          <button
            type="button"
            onClick={openAddStudentModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-sky-50 text-brand-950 px-4 py-2.5 text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 text-brand-700" />
            Tambah Murid
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 shadow-2xs ${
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

      {/* Search, Admin Teacher Filter & Bulk Delete */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-brand-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama murid, NIS, kelas, jurusan, atau DUDI..."
              className="w-full rounded-xl bg-white pl-10 pr-3 py-2.5 text-sm shadow-2xs"
            />
          </div>
          {isAdminScope && teacherOptions.length > 0 && (
            <select
              value={teacherFilter}
              onChange={(e) => setTeacherFilter(e.target.value)}
              className="rounded-xl bg-white px-3.5 py-2.5 text-xs font-semibold text-brand-950 shadow-2xs"
              aria-label="Filter berdasarkan Guru Pembimbing"
            >
              <option value="ALL">
                Semua Guru Pembimbing ({students.length} murid)
              </option>
              {teacherOptions.map((t) => {
                const cnt = students.filter((s) => s.teacher.id === t.id).length;
                return (
                  <option key={t.id} value={t.id}>
                    {t.name}
                    {t.role === "ADMIN" ? " (Admin)" : ""} — {cnt} murid
                  </option>
                );
              })}
            </select>
          )}
        </div>
        {scopedStudents.length > 0 && (
          <button
            type="button"
            onClick={() => setBulkDeleteOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-red-800 px-3.5 py-2.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            title="Hapus seluruh data murid pada cakupan aktif (dengan konfirmasi 2-langkah)"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Hapus Semua ({scopedStudents.length})
          </button>
        )}
      </div>

      {/* Cards */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-white/80 border border-line" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-line card-glass p-10 text-center text-sm text-muted">
          {students.length === 0
            ? "Belum ada data murid PKL. Klik tombol Tambah Murid di kanan atas untuk memulai."
            : "Tidak ada murid yang cocok dengan pencarian atau filter Anda."}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((c) => {
            const eligibleDudiCount = dudis.filter(
              (d) => d.teacherId === c.teacher.id
            ).length;
            const firstPlacementDudiId = c.placements[0]?.dudiId;
            const needsInstructorTp =
              c.placements.length > 0 && c.progress.instructorTotal === 0;
            const needsTeacherTp = c.progress.teacherTotal === 0;

            return (
              <div
                key={c.student.id}
                className={`rounded-2xl border card-glass p-5 space-y-4 transition-all ${
                  c.hasBelowPassingTp
                    ? "border-red-300 ring-1 ring-red-200/60"
                    : "border-line hover:border-brand-700/40"
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-extrabold text-brand-950">
                        {c.student.name}
                      </h2>
                      <span className="font-mono text-xs text-sky-900 bg-sky-50 border border-sky-200/80 px-2 py-0.5 rounded-md">
                        NIS {c.student.nis}
                      </span>
                      <span className="text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md">
                        {c.student.className}
                      </span>
                      {c.isTrsRotation && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-brand-gradient text-white px-2 py-0.5 text-[11px] font-semibold">
                          <Repeat2 className="w-3 h-3" />
                          Rotasi TRS ({c.placements.length} DUDI)
                        </span>
                      )}
                      {c.isFinalized && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 text-emerald-900 border border-emerald-300 px-2 py-0.5 text-[10px] font-bold">
                          <Lock className="w-2.5 h-2.5" />
                          Final · Terkunci
                        </span>
                      )}
                      {isAdminScope && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-white border border-line text-muted px-2 py-0.5 text-[11px] font-medium">
                          <UserCheck className="w-3 h-3 text-brand-700" />
                          {c.teacher.name}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted">
                      Program: {c.student.programKeahlian} · Konsentrasi:{" "}
                      <strong className="text-ink">{c.student.concentration}</strong>
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <StatusBadge
                        predicate={c.finalEvaluation?.predicate}
                        needsFollowUp={c.finalEvaluation?.needsFollowUp}
                        severity={c.finalEvaluation?.severity}
                        compact
                      />
                      {c.hasBelowPassingTp && <FollowUpAlertBadge compact />}
                      <span className="text-xs text-muted tabular-nums">
                        Progres: DUDI {c.progress.instructorAssessed}/
                        {c.progress.instructorTotal} · Guru{" "}
                        {c.progress.teacherAssessed}/{c.progress.teacherTotal}
                      </span>
                      {(needsInstructorTp || needsTeacherTp) && (
                        <Link
                          href={
                            firstPlacementDudiId
                              ? `/dashboard/rubrics?dudiId=${firstPlacementDudiId}&concentration=${encodeURIComponent(c.student.concentration)}&openPreset=1`
                              : `/dashboard/rubrics?concentration=${encodeURIComponent(c.student.concentration)}&openPreset=1`
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 px-2.5 py-0.5 text-[11px] font-semibold transition-colors"
                        >
                          <Sparkles className="w-3 h-3 text-amber-700" />
                          {needsInstructorTp && needsTeacherTp
                            ? "Belum ada TP → Muat Template TP"
                            : needsInstructorTp
                              ? "TP DUDI belum ada → Muat Template"
                              : "TP Guru belum ada → Muat Template"}
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="text-right pr-3 border-r border-line">
                      <p className="text-[10px] uppercase font-bold text-muted">
                        {c.isComplete ? "Nilai Akhir" : "Sementara"}
                      </p>
                      <p
                        className={`text-xl font-extrabold font-mono tabular-nums leading-none mt-0.5 ${
                          c.finalEvaluation?.needsFollowUp
                            ? "text-red-700"
                            : "text-brand-950"
                        }`}
                      >
                        {formatScoreDisplay(c.finalScore, c.config.roundingMode)}
                      </p>
                    </div>
                    <Link
                      href={`/dashboard/students/${c.student.id}`}
                      className="rounded-xl bg-brand-gradient text-white px-3.5 py-2 text-xs font-semibold shadow-2xs whitespace-nowrap transition-all"
                    >
                      Nilai Guru &amp; Konsolidasi
                    </Link>
                    <Link
                      href={`/reports/${c.student.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-line bg-white hover:bg-sky-50 hover:border-sky-300 text-ink px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5 text-brand-700" />
                      Cetak PDF
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditStudentModal(c)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                        c.isFinalized
                          ? "border-line bg-slate-50 text-muted cursor-not-allowed opacity-65"
                          : "border-sky-200 bg-sky-50/80 hover:bg-sky-100 text-sky-900"
                      }`}
                      title={
                        c.isFinalized
                          ? "Buka kunci finalisasi di Detail Murid untuk mengedit"
                          : "Edit biodata murid"
                      }
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteStudent(c.student.id, c.student.name)}
                      className="rounded-xl border border-line bg-white hover:bg-red-50 hover:border-red-300 text-muted hover:text-red-700 p-2 transition-colors"
                      title="Hapus murid"
                      aria-label={`Hapus murid ${c.student.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Placements / TRS Section */}
                <div className="rounded-xl bg-soft-gradient border border-line p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-brand-950 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-brand-700" />
                      Riwayat Penempatan DUDI (Dukungan Rotasi TRS)
                    </p>
                    <button
                      type="button"
                      disabled={eligibleDudiCount === 0 || c.isFinalized}
                      onClick={() => openAddPlacementModal(c)}
                      className="inline-flex items-center gap-1 rounded-lg border border-teal-300/70 bg-white hover:bg-emerald-50 text-brand-950 px-2.5 py-1 text-[11px] font-semibold disabled:opacity-50 transition-colors"
                    >
                      <Plus className="w-3 h-3 text-brand-700" />
                      Tambah Penempatan / Rotasi
                    </button>
                  </div>

                  {c.placements.length === 0 ? (
                    <p className="text-xs text-muted italic">
                      Belum ada penempatan DUDI.{" "}
                      {eligibleDudiCount === 0 ? (
                        <Link
                          href="/dashboard/dudi"
                          className="text-brand-900 font-semibold underline not-italic"
                        >
                          Tambahkan mitra DUDI terlebih dahulu →
                        </Link>
                      ) : (
                        "Klik tombol di atas untuk menempatkan murid."
                      )}
                    </p>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-2.5">
                      {c.placements.map((p) => {
                        const st = formatPlacementStatus(p.status);
                        const cleanedJob = cleanJobTitleDisplay(p.jobTitle);
                        return (
                          <div
                            key={p.id}
                            className="rounded-xl border border-line bg-white px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs shadow-2xs"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono text-[10px] font-bold bg-sky-50 border border-sky-200 text-sky-900 px-1.5 py-0.5 rounded">
                                  R{p.rotationOrder}
                                </span>
                                <span className="font-bold text-brand-950 truncate">
                                  {p.dudiName}
                                </span>
                                <span
                                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${st.className}`}
                                >
                                  {st.label}
                                </span>
                              </div>
                              {cleanedJob && (
                                <p className="text-ink/80 text-[11px] mt-1 font-medium">
                                  {cleanedJob}
                                </p>
                              )}
                              <p className="text-[11px] text-muted mt-0.5">
                                {formatDateShortId(p.startDate)} –{" "}
                                {formatDateShortId(p.endDate)} · Instruktur:{" "}
                                {p.instructorName}
                              </p>
                            </div>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditPlacementModal(c, p)}
                                disabled={c.isFinalized}
                                className="p-1.5 rounded-lg text-muted hover:text-sky-800 hover:bg-sky-50 disabled:opacity-40 transition-colors"
                                title="Edit penempatan / tanggal / posisi"
                                aria-label={`Edit penempatan di ${p.dudiName}`}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeletePlacement(c, p.id, p.dudiName)
                                }
                                disabled={c.isFinalized}
                                className="p-1.5 rounded-lg text-muted hover:text-red-700 hover:bg-red-50 disabled:opacity-40 transition-colors"
                                title="Hapus penempatan"
                                aria-label={`Hapus penempatan di ${p.dudiName}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Murid */}
      {studentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="h-1.5 w-full bg-accent-strip" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-brand-950">
                    {editingStudentId
                      ? "Edit Biodata Murid PKL"
                      : "Tambah Murid PKL Baru"}
                  </h2>
                  <p className="text-[11px] text-muted mt-0.5">
                    {editingStudentId
                      ? "Riwayat penempatan dan nilai yang sudah masuk tetap tersimpan."
                      : "Lengkapi identitas murid sesuai buku induk / e-Rapor."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(false)}
                  className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {studentModalError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 flex items-center justify-between gap-2">
                  <span>{studentModalError}</span>
                  <button
                    type="button"
                    onClick={() => setStudentModalError(null)}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSaveStudent} className="space-y-3.5">
                {isAdminScope && !editingStudentId && teacherOptions.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-brand-950 mb-1">
                      Guru Pembimbing *
                    </label>
                    <select
                      required
                      value={sForm.teacherId}
                      onChange={(e) =>
                        setSForm({ ...sForm, teacherId: e.target.value })
                      }
                      className="w-full rounded-xl border border-line bg-sky-50/40 px-3 py-2 text-xs font-semibold text-brand-950"
                    >
                      {teacherOptions.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                          {t.role === "ADMIN" ? " (Admin)" : ""}
                          {!t.isActive ? " — Nonaktif" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      NIS *
                    </label>
                    <input
                      required
                      value={sForm.nis}
                      onChange={(e) => setSForm({ ...sForm, nis: e.target.value })}
                      placeholder="13769"
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm font-mono focus:outline-none focus:border-brand-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Kelas *
                    </label>
                    <input
                      required
                      value={sForm.className}
                      onChange={(e) =>
                        setSForm({ ...sForm, className: e.target.value })
                      }
                      placeholder="XII DKV 1"
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm focus:outline-none focus:border-brand-700"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nama Lengkap Murid *
                  </label>
                  <input
                    required
                    value={sForm.name}
                    onChange={(e) => setSForm({ ...sForm, name: e.target.value })}
                    placeholder="Nama sesuai rapor"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm focus:outline-none focus:border-brand-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Pilih Cepat Jurusan (opsional)
                  </label>
                  <select
                    value={matchedConcentrationIdx >= 0 ? String(matchedConcentrationIdx) : ""}
                    onChange={(e) => {
                      const hit =
                        CONCENTRATION_OPTIONS[Number(e.target.value)];
                      if (hit) {
                        setSForm({
                          ...sForm,
                          programKeahlian: hit.program,
                          concentration: hit.concentration,
                        });
                      }
                    }}
                    className="w-full rounded-xl px-3 py-2 text-xs bg-white font-medium text-brand-950"
                  >
                    <option value="">-- Isi otomatis dari daftar jurusan --</option>
                    {CONCENTRATION_OPTIONS.map((item, idx) => (
                      <option key={item.concentration} value={idx}>
                        {item.concentration} ({item.program})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Program Keahlian *
                  </label>
                  <input
                    required
                    value={sForm.programKeahlian}
                    onChange={(e) =>
                      setSForm({ ...sForm, programKeahlian: e.target.value })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm focus:outline-none focus:border-brand-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Konsentrasi Keahlian *
                  </label>
                  <input
                    required
                    value={sForm.concentration}
                    onChange={(e) =>
                      setSForm({ ...sForm, concentration: e.target.value })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm focus:outline-none focus:border-brand-700"
                  />
                  <p className="text-[11px] text-muted mt-1">
                    Harus sama persis dengan konsentrasi TP Guru Pembimbing agar
                    otomatis cocok (mis.{" "}
                    <span className="font-mono text-ink">
                      Desain Komunikasi Visual
                    </span>
                    ).
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setStudentModalOpen(false)}
                    className="rounded-xl border border-line px-4 py-2 text-xs font-semibold hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
                  >
                    {submitting
                      ? "Menyimpan..."
                      : editingStudentId
                        ? "Simpan Perubahan"
                        : "Simpan Murid"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Penempatan / Rotasi TRS */}
      {placementModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="h-1.5 w-full bg-accent-strip" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-brand-950">
                    {placementModal.mode === "edit"
                      ? "Edit Penempatan / Rotasi TRS"
                      : "Tambah Penempatan / Rotasi TRS"}
                  </h2>
                  <p className="text-xs text-muted">
                    Murid: <strong className="text-ink">{placementModal.studentName}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPlacementModal(null)}
                  className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {placementModalError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 flex items-center justify-between gap-2">
                  <span>{placementModalError}</span>
                  <button
                    type="button"
                    onClick={() => setPlacementModalError(null)}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSavePlacement} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Mitra DUDI *
                  </label>
                  <select
                    required
                    value={pForm.dudiId}
                    onChange={(e) =>
                      setPForm({ ...pForm, dudiId: e.target.value })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm bg-white focus:outline-none focus:border-brand-700"
                  >
                    {modalEligibleDudis.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} — {d.instructorName}
                      </option>
                    ))}
                  </select>
                  {placementModal.mode === "edit" && (
                    <p className="text-[11px] text-muted mt-1">
                      Penggantian DUDI hanya diizinkan bila penempatan ini belum
                      memiliki rekaman nilai dari Instruktur.
                    </p>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Urutan Rotasi
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      required
                      value={pForm.rotationOrder}
                      onChange={(e) =>
                        setPForm({
                          ...pForm,
                          rotationOrder: Number(e.target.value) || 1,
                        })
                      }
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm font-mono focus:outline-none focus:border-brand-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Status
                    </label>
                    <select
                      value={pForm.status}
                      onChange={(e) =>
                        setPForm({
                          ...pForm,
                          status: e.target.value as
                            | "ACTIVE"
                            | "COMPLETED"
                            | "ROTATED",
                        })
                      }
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm bg-white focus:outline-none focus:border-brand-700"
                    >
                      <option value="ACTIVE">Aktif (Berjalan)</option>
                      <option value="ROTATED">Selesai Rotasi (TRS)</option>
                      <option value="COMPLETED">Tuntas</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Posisi / Bidang Kerja (opsional)
                  </label>
                  <input
                    value={pForm.jobTitle}
                    onChange={(e) =>
                      setPForm({ ...pForm, jobTitle: e.target.value })
                    }
                    placeholder="Contoh: Asisten Fotografer & Retoucher"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm focus:outline-none focus:border-brand-700"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Tanggal Mulai *
                    </label>
                    <input
                      type="date"
                      required
                      value={pForm.startDate}
                      onChange={(e) =>
                        setPForm({ ...pForm, startDate: e.target.value })
                      }
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm focus:outline-none focus:border-brand-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Tanggal Selesai *
                    </label>
                    <input
                      type="date"
                      required
                      value={pForm.endDate}
                      onChange={(e) =>
                        setPForm({ ...pForm, endDate: e.target.value })
                      }
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm focus:outline-none focus:border-brand-700"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPlacementModal(null)}
                    className="rounded-xl border border-line px-4 py-2 text-xs font-semibold hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
                  >
                    {submitting
                      ? "Menyimpan..."
                      : placementModal.mode === "edit"
                        ? "Simpan Perubahan"
                        : "Simpan Penempatan"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      <ExcelImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Impor Data Murid PKL dari Excel / CSV"
        subtitle="Tambah puluhan murid (termasuk penempatan DUDI & rotasi TRS opsional) sekaligus."
        templateUrl="/api/students/export?template=1"
        importUrl="/api/students/import"
        duplicateKeyLabel="NIS"
        columnHint="Kolom wajib: NIS, Nama Lengkap Murid, Kelas, Konsentrasi Keahlian. Sheet 2 memuat daftar jurusan resmi."
        isAdminScope={isAdminScope}
        teacherOptions={teacherOptions}
        defaultTeacherId={defaultImportTeacherId}
        onSuccess={async (msg) => {
          setFeedback({ type: "ok", msg });
          await loadAll();
        }}
      />

      <BulkDeleteModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        title="Hapus Semua Data Murid"
        entityLabel="murid"
        scopeLabel={bulkScopeLabel}
        totalCount={scopedStudents.length}
        cascadeWarning="Seluruh riwayat penempatan DUDI, nilai tugas (Guru & Instruktur), absensi S/I/A, dan catatan akhir murid terkait akan terhapus permanen."
        protectedHint={
          scopedFinalizedCount > 0
            ? `Perlindungan aktif: ${scopedFinalizedCount} murid dengan rapor berstatus Final akan OTOMATIS dilewati (tidak terhapus).`
            : "Perlindungan aktif: murid dengan rapor berstatus Final (terkunci) selalu otomatis dilindungi."
        }
        confirmPhrase="HAPUS MURID"
        endpointUrl="/api/students/bulk-delete"
        teacherId={isAdminScope ? teacherFilter : undefined}
        onDeleted={async (msg) => {
          setFeedback({ type: "ok", msg });
          await loadAll();
        }}
      />
    </div>
  );
}
