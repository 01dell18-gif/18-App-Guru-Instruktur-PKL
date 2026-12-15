"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Building2,
  Check,
  ClipboardCheck,
  Copy,
  Database,
  Download,
  Edit3,
  Eye,
  FileDown,
  KeyRound,
  LayoutGrid,
  List,
  Lock,
  Plus,
  Printer,
  RefreshCw,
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
import { buildFullPortalUrl, resolveEffectiveOrigin } from "@/lib/portal-url";
import { formatScoreDisplay } from "@/lib/scoring";
import { FollowUpAlertBadge, StatusBadge } from "@/components/StatusBadge";
import { ExcelImportModal } from "@/components/ExcelImportModal";
import { BulkDeleteModal } from "@/components/BulkDeleteModal";
import { MasterStudentPickerModal } from "@/components/MasterStudentPickerModal";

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
  const [portalBaseUrl, setPortalBaseUrl] = useState("");
  const [browserOrigin, setBrowserOrigin] = useState("");

  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [viewingStudentId, setViewingStudentId] = useState<string | null>(null);
  const [portalPinInfo, setPortalPinInfo] = useState<{
    studentId: string;
    nis: string;
    pin: string;
    customPin: string;
    loading: boolean;
    rotating: boolean;
    copied: boolean;
  } | null>(null);
  const [bulkPinOpen, setBulkPinOpen] = useState(false);
  const [bulkPinMode, setBulkPinMode] = useState<"CUSTOM" | "RANDOM">("CUSTOM");
  const [bulkPinValue, setBulkPinValue] = useState("123456");
  const [bulkPinError, setBulkPinError] = useState<string | null>(null);
  const [bulkPinSaving, setBulkPinSaving] = useState(false);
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
    portalPin: "",
    teacherId: "",
  });
  const [submitting, setSubmitting] = useState(false);

  // Import, Master Picker & Bulk Delete modals
  const [importOpen, setImportOpen] = useState(false);
  const [masterPickerOpen, setMasterPickerOpen] = useState(false);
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
        setPortalBaseUrl(sData.portalBaseUrl ?? "");
      }
      if (dRes.ok) {
        setDudis(dData.dudiPartners ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setBrowserOrigin(window.location.origin);
    }
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("sim_pkl_students_view_mode");
      if (saved === "grid" || saved === "table") setViewMode(saved);
    } catch {
      // ignore storage quota/privacy mode errors
    }
  }, []);

  useEffect(() => {
    if (!viewingStudentId) {
      setPortalPinInfo(null);
      return;
    }
    let cancelled = false;
    setPortalPinInfo({
      studentId: viewingStudentId,
      nis: "",
      pin: "",
      customPin: "",
      loading: true,
      rotating: false,
      copied: false,
    });
    fetch(`/api/students/${viewingStudentId}/portal-pin`, { cache: "no-store" })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (cancelled) return;
        if (ok) {
          setPortalPinInfo({
            studentId: viewingStudentId,
            nis: d.nis ?? "",
            pin: d.portalPin ?? "",
            customPin: "",
            loading: false,
            rotating: false,
            copied: false,
          });
        } else {
          setPortalPinInfo(null);
        }
      })
      .catch(() => {
        if (!cancelled) setPortalPinInfo(null);
      });
    return () => {
      cancelled = true;
    };
  }, [viewingStudentId]);

  async function handleRotatePortalPin(studentId: string, customPin?: string) {
    if (customPin !== undefined && !/^\d{6}$/.test(customPin.trim())) {
      setFeedback({
        type: "err",
        msg: "PIN Portal Murid harus tepat 6 digit angka.",
      });
      return;
    }
    setPortalPinInfo((prev) =>
      prev ? { ...prev, rotating: true, copied: false } : prev
    );
    try {
      const res = await fetch(`/api/students/${studentId}/portal-pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customPin ? { pinCode: customPin.trim() } : {}),
      });
      const data = await res.json();
      if (res.ok) {
        setPortalPinInfo({
          studentId,
          nis: data.nis ?? "",
          pin: data.portalPin ?? "",
          customPin: "",
          loading: false,
          rotating: false,
          copied: false,
        });
        setFeedback({
          type: "ok",
          msg: `PIN Portal Murid (NIS ${data.nis}) diperbarui ke ${data.portalPin}.`,
        });
      }
    } finally {
      setPortalPinInfo((prev) => (prev ? { ...prev, rotating: false } : prev));
    }
  }

  async function handleBulkPinSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBulkPinError(null);
    if (bulkPinMode === "CUSTOM" && !/^\d{6}$/.test(bulkPinValue.trim())) {
      setBulkPinError("PIN seragam harus tepat 6 digit angka (contoh: 123456).");
      return;
    }
    setBulkPinSaving(true);
    try {
      const targetIds = filtered.map((c) => c.student.id);
      const res = await fetch("/api/students/bulk-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: bulkPinMode,
          ...(bulkPinMode === "CUSTOM" ? { pinCode: bulkPinValue.trim() } : {}),
          ...(targetIds.length > 0 ? { studentIds: targetIds } : {}),
          ...(isAdminScope && teacherFilter !== "ALL"
            ? { teacherId: teacherFilter }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBulkPinError(data.error ?? "Gagal menyamakan PIN murid.");
        return;
      }
      setBulkPinOpen(false);
      setFeedback({ type: "ok", msg: data.message });
      await loadAll();
    } finally {
      setBulkPinSaving(false);
    }
  }

  async function handleCopyPortalPin() {
    if (!portalPinInfo || !portalPinInfo.pin) return;
    const origin = resolveEffectiveOrigin(portalBaseUrl, browserOrigin);
    const muridUrl = buildFullPortalUrl(origin, "/murid");
    const text = `Akses Portal Murid SIM-Nilai PKL\nLink: ${muridUrl}\nNIS: ${portalPinInfo.nis}\nPIN 6-Digit: ${portalPinInfo.pin}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setPortalPinInfo((prev) => (prev ? { ...prev, copied: true } : prev));
    setTimeout(() => {
      setPortalPinInfo((prev) => (prev ? { ...prev, copied: false } : prev));
    }, 2000);
  }

  function changeViewMode(mode: "grid" | "table") {
    setViewMode(mode);
    try {
      window.localStorage.setItem("sim_pkl_students_view_mode", mode);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (placementModal) {
        setPlacementModal(null);
      } else if (studentModalOpen) {
        setStudentModalOpen(false);
      } else if (viewingStudentId) {
        setViewingStudentId(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [placementModal, studentModalOpen, viewingStudentId]);

  function openAddStudentModal() {
    setEditingStudentId(null);
    setStudentModalError(null);
    const preferredTeacherId =
      isAdminScope && teacherFilter !== "ALL"
        ? teacherFilter
        : isAdminScope
          ? teacherOptions.find((t) => t.role === "TEACHER" && t.isActive)?.id ??
            teacherOptions[0]?.id ??
            ""
          : viewerId;
    setSForm((prev) => ({
      nis: "",
      name: "",
      className: "",
      programKeahlian: prev.programKeahlian || "Desain Komunikasi Visual",
      concentration: prev.concentration || "Desain Komunikasi Visual",
      portalPin: "",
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
      portalPin: "",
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
      const cleanPin = sForm.portalPin.trim();
      if (cleanPin && !/^\d{6}$/.test(cleanPin)) {
        setStudentModalError("PIN Portal Murid harus tepat 6 digit angka (atau kosongkan).");
        return;
      }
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
            ...(cleanPin ? { portalPin: cleanPin } : {}),
          }
        : {
            nis: sForm.nis,
            name: sForm.name,
            className: sForm.className,
            programKeahlian: sForm.programKeahlian,
            concentration: sForm.concentration,
            ...(cleanPin ? { portalPin: cleanPin } : {}),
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
          : `Murid "${data.student.name}" berhasil ditambahkan (PIN Portal: ${
              data.portalPin ?? (cleanPin || "Acak")
            }).`,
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
    if (viewingStudentId === id) setViewingStudentId(null);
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
      : isAdminScope
        ? teacherOptions.find((t) => t.role === "TEACHER" && t.isActive)?.id ??
          teacherOptions[0]?.id ??
          ""
        : viewerId;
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

  const viewingStudent = viewingStudentId
    ? students.find((s) => s.student.id === viewingStudentId) ?? null
    : null;

  return (
    <div className="space-y-6">
      {/* Blue -> Teal -> Green Flat Hero Header */}
      <div className="rounded-2xl bg-hero-banner p-4 sm:p-6 text-white flex flex-col lg:flex-row lg:items-end justify-between gap-4">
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
            onClick={() => setMasterPickerOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200/70 bg-emerald-500/25 hover:bg-emerald-500/35 text-white px-3.5 py-2.5 text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5" />
            Ambil dari Database
          </button>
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

      {/* Search, Admin Teacher Filter, View Toggle & Bulk Delete */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-lg">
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
                    {t.name} — {cnt} murid
                  </option>
                );
              })}
            </select>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          {/* Ringkasan jumlah hasil */}
          {!loading && students.length > 0 && (
            <span className="text-[11px] font-medium text-muted hidden xl:inline mr-1 tabular-nums">
              Menampilkan {filtered.length} dari {scopedStudents.length} murid
            </span>
          )}

          {/* Toggle mode tampilan Kartu / Tabel */}
          <div
            className="inline-flex items-center rounded-xl border border-line bg-white p-1 shadow-2xs"
            role="group"
            aria-label="Mode tampilan daftar murid"
          >
            <button
              type="button"
              onClick={() => changeViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                viewMode === "grid"
                  ? "bg-brand-gradient text-white shadow-2xs"
                  : "text-muted hover:text-brand-950 hover:bg-sky-50/70"
              }`}
              title="Tampilan kotak-kotak kartu ringkas"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Kartu
            </button>
            <button
              type="button"
              onClick={() => changeViewMode("table")}
              aria-pressed={viewMode === "table"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                viewMode === "table"
                  ? "bg-brand-gradient text-white shadow-2xs"
                  : "text-muted hover:text-brand-950 hover:bg-sky-50/70"
              }`}
              title="Tampilan tabel ringkas 1 baris per murid"
            >
              <List className="w-3.5 h-3.5" />
              Tabel
            </button>
          </div>

          {scopedStudents.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setBulkPinError(null);
                setBulkPinOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
              title="Buat atau samakan PIN akses Portal Murid secara cepat"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Atur / Samakan PIN
            </button>
          )}

          {scopedStudents.length > 0 && (
            <button
              type="button"
              onClick={() => setBulkDeleteOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-red-800 px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
              title="Hapus seluruh data murid pada cakupan aktif (dengan konfirmasi 2-langkah)"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Semua ({scopedStudents.length})
            </button>
          )}
        </div>
      </div>

      {/* Compact Student Grid or Table */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-48 rounded-2xl bg-white/80 border border-line"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-line card-glass p-10 text-center text-sm text-muted">
          {students.length === 0
            ? "Belum ada data murid PKL. Klik tombol Tambah Murid di kanan atas untuk memulai."
            : "Tidak ada murid yang cocok dengan pencarian atau filter Anda."}
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filtered.map((c) => {
            const firstPlacementDudiId = c.placements[0]?.dudiId;
            const activePlacement =
              c.placements.find((p) => p.status === "ACTIVE") ?? c.placements[0];
            const extraPlacementCount = Math.max(0, c.placements.length - 1);
            const needsInstructorTp =
              c.placements.length > 0 && c.progress.instructorTotal === 0;
            const needsTeacherTp = c.progress.teacherTotal === 0;
            const totalTp =
              c.progress.instructorTotal + c.progress.teacherTotal;
            const assessedTp =
              c.progress.instructorAssessed + c.progress.teacherAssessed;
            const progressPct =
              totalTp > 0 ? Math.min(100, Math.round((assessedTp / totalTp) * 100)) : 0;

            return (
              <div
                key={c.student.id}
                className={`rounded-2xl border card-glass p-4 flex flex-col justify-between gap-3 transition-all hover:shadow-sm ${
                  c.hasBelowPassingTp
                    ? "border-red-300 ring-1 ring-red-200/60"
                    : c.isFinalized
                      ? "border-emerald-300/90 hover:border-emerald-400"
                      : "border-line hover:border-brand-700/45"
                }`}
              >
                {/* Top: Identity + Compact Score */}
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => setViewingStudentId(c.student.id)}
                        className="text-left text-sm font-extrabold text-brand-950 hover:text-brand-700 transition-colors line-clamp-1 block w-full"
                        title={`Klik untuk melihat detail ${c.student.name}`}
                      >
                        {c.student.name}
                      </button>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="font-mono text-[10px] font-semibold text-sky-900 bg-sky-50 border border-sky-200/80 px-1.5 py-0.5 rounded">
                          {c.student.nis}
                        </span>
                        <span className="text-[10px] font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.5 rounded">
                          {c.student.className}
                        </span>
                        {c.isTrsRotation && (
                          <span
                            className="inline-flex items-center gap-0.5 rounded bg-brand-gradient text-white px-1.5 py-0.5 text-[10px] font-bold"
                            title={`Rotasi TRS: ${c.placements.length} mitra DUDI`}
                          >
                            <Repeat2 className="w-2.5 h-2.5" />
                            TRS ×{c.placements.length}
                          </span>
                        )}
                        {c.isFinalized && (
                          <span
                            className="inline-flex items-center gap-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300 px-1.5 py-0.5 text-[10px] font-bold"
                            title="Nilai sudah difinalisasi dan dikunci"
                          >
                            <Lock className="w-2.5 h-2.5" />
                            Final
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0 rounded-xl bg-soft-gradient border border-line/80 px-2.5 py-1.5 min-w-[66px]">
                      <p className="text-[9px] uppercase font-bold tracking-wide text-muted leading-none">
                        {c.isComplete ? "Akhir" : "Nilai"}
                      </p>
                      <p
                        className={`text-base font-extrabold font-mono tabular-nums leading-tight mt-0.5 ${
                          c.finalEvaluation?.needsFollowUp
                            ? "text-red-700"
                            : "text-brand-950"
                        }`}
                      >
                        {formatScoreDisplay(c.finalScore, c.config.roundingMode)}
                      </p>
                    </div>
                  </div>

                  {/* Jurusan & Admin guru badge */}
                  <p
                    className="text-[11px] text-muted truncate"
                    title={`${c.student.programKeahlian} · ${c.student.concentration}`}
                  >
                    <strong className="text-ink/90 font-semibold">
                      {c.student.concentration}
                    </strong>
                    {isAdminScope && (
                      <span className="text-muted"> · {c.teacher.name}</span>
                    )}
                  </p>

                  {/* Compact 1-line DUDI summary (click opens detail/TRS modal) */}
                  <button
                    type="button"
                    onClick={() => setViewingStudentId(c.student.id)}
                    className="w-full text-left rounded-xl border border-line/90 bg-soft-gradient hover:border-brand-700/40 px-2.5 py-1.5 flex items-center justify-between gap-2 transition-colors group"
                    title="Klik untuk melihat riwayat & kelola penempatan DUDI"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[11px] min-w-0">
                      <Building2 className="w-3.5 h-3.5 text-brand-700 shrink-0" />
                      {activePlacement ? (
                        <span className="font-semibold text-brand-950 truncate">
                          {activePlacement.dudiName}
                          {extraPlacementCount > 0 && (
                            <span className="text-muted font-medium">
                              {" "}
                              +{extraPlacementCount} DUDI
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="italic text-muted">
                          Belum ditempatkan di DUDI
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] font-semibold text-brand-700 group-hover:underline shrink-0">
                      Detail
                    </span>
                  </button>

                  {/* Status + Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        predicate={c.finalEvaluation?.predicate}
                        needsFollowUp={c.finalEvaluation?.needsFollowUp}
                        severity={c.finalEvaluation?.severity}
                        compact
                      />
                      {c.hasBelowPassingTp && <FollowUpAlertBadge compact />}
                      {(needsInstructorTp || needsTeacherTp) && (
                        <Link
                          href={
                            firstPlacementDudiId
                              ? `/dashboard/rubrics?dudiId=${firstPlacementDudiId}&concentration=${encodeURIComponent(c.student.concentration)}&openPreset=1`
                              : `/dashboard/rubrics?concentration=${encodeURIComponent(c.student.concentration)}&openPreset=1`
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 px-2 py-0.5 text-[10px] font-semibold transition-colors"
                          title="Rubrik TP belum tersedia — klik untuk memuat template TP"
                        >
                          <Sparkles className="w-2.5 h-2.5 text-amber-700" />
                          Muat TP
                        </Link>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            c.hasBelowPassingTp
                              ? "bg-red-500"
                              : progressPct === 100
                                ? "bg-emerald-500"
                                : "bg-brand-gradient"
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-muted tabular-nums">
                        <span>
                          DUDI {c.progress.instructorAssessed}/
                          {c.progress.instructorTotal} · Guru{" "}
                          {c.progress.teacherAssessed}/{c.progress.teacherTotal}
                        </span>
                        <span className="font-mono font-semibold text-ink/75">
                          {progressPct}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Compact Footer Action Bar */}
                <div className="pt-2.5 border-t border-line/80 flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setViewingStudentId(c.student.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50/80 hover:bg-sky-100 text-sky-900 px-2.5 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap"
                      title="Lihat detail biodata & kelola rotasi penempatan TRS"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Lihat
                    </button>
                    <Link
                      href={`/dashboard/students/${c.student.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-gradient text-white px-2.5 py-1.5 text-[11px] font-bold shadow-2xs whitespace-nowrap transition-all"
                      title="Buka halaman input nilai TP Guru & konsolidasi"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Nilai
                    </Link>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <a
                      href={`/api/reports/${c.student.id}/export-word`}
                      className="inline-flex items-center justify-center rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 p-1.5 transition-colors"
                      title="Unduh Daftar Nilai Akhir ke Word (.doc)"
                      aria-label={`Unduh Word ${c.student.name}`}
                    >
                      <FileDown className="w-3.5 h-3.5" />
                    </a>
                    <Link
                      href={`/reports/${c.student.id}`}
                      className="inline-flex items-center justify-center rounded-lg border border-line bg-white hover:bg-sky-50 hover:border-sky-300 text-brand-700 p-1.5 transition-colors"
                      title="Cetak Daftar Nilai Akhir PKL (PDF A4)"
                      aria-label={`Cetak PDF ${c.student.name}`}
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditStudentModal(c)}
                      className={`inline-flex items-center justify-center rounded-lg border p-1.5 transition-colors ${
                        c.isFinalized
                          ? "border-line bg-slate-50 text-muted cursor-not-allowed opacity-60"
                          : "border-line bg-white hover:bg-sky-50 hover:border-sky-300 text-sky-900"
                      }`}
                      title={
                        c.isFinalized
                          ? "Buka kunci finalisasi di halaman Nilai untuk mengedit"
                          : "Edit biodata murid"
                      }
                      aria-label={`Edit murid ${c.student.name}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteStudent(c.student.id, c.student.name)
                      }
                      className="inline-flex items-center justify-center rounded-lg border border-line bg-white hover:bg-red-50 hover:border-red-300 text-muted hover:text-red-700 p-1.5 transition-colors"
                      title="Hapus murid"
                      aria-label={`Hapus murid ${c.student.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Tabel Ringkas 1 baris per murid */
        <div className="rounded-2xl border border-line bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-soft-gradient border-b border-line text-[11px] uppercase tracking-wider text-muted font-bold">
                  <th className="py-3 px-3 w-10 text-center">No</th>
                  <th className="py-3 px-3">Murid &amp; NIS</th>
                  <th className="py-3 px-3">Kelas &amp; Konsentrasi</th>
                  <th className="py-3 px-3">Mitra DUDI (TRS)</th>
                  <th className="py-3 px-3">Progres TP</th>
                  <th className="py-3 px-3 text-right">Nilai</th>
                  <th className="py-3 px-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80">
                {filtered.map((c, idx) => {
                  const activePlacement =
                    c.placements.find((p) => p.status === "ACTIVE") ??
                    c.placements[0];
                  const extraCount = Math.max(0, c.placements.length - 1);
                  const needsTp =
                    (c.placements.length > 0 &&
                      c.progress.instructorTotal === 0) ||
                    c.progress.teacherTotal === 0;
                  const firstPlacementDudiId = c.placements[0]?.dudiId;

                  return (
                    <tr
                      key={c.student.id}
                      className={`hover:bg-sky-50/40 transition-colors ${
                        c.hasBelowPassingTp ? "bg-red-50/30" : ""
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center font-mono text-muted tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 min-w-[180px]">
                        <button
                          type="button"
                          onClick={() => setViewingStudentId(c.student.id)}
                          className="font-bold text-brand-950 hover:text-brand-700 text-left block"
                        >
                          {c.student.name}
                        </button>
                        <div className="flex flex-wrap items-center gap-1 mt-0.5">
                          <span className="font-mono text-[10px] text-sky-900 bg-sky-50 border border-sky-200/70 px-1.5 rounded">
                            NIS {c.student.nis}
                          </span>
                          {c.isFinalized && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-900 bg-emerald-100 border border-emerald-300 px-1.5 rounded">
                              <Lock className="w-2.5 h-2.5" />
                              Final
                            </span>
                          )}
                          {isAdminScope && (
                            <span className="text-[10px] text-muted">
                              · {c.teacher.name}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 min-w-[160px]">
                        <span className="inline-block text-[10px] font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.5 rounded">
                          {c.student.className}
                        </span>
                        <p className="text-[11px] text-muted mt-0.5 line-clamp-1">
                          {c.student.concentration}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 min-w-[160px]">
                        {activePlacement ? (
                          <button
                            type="button"
                            onClick={() => setViewingStudentId(c.student.id)}
                            className="text-left hover:underline"
                          >
                            <span className="font-semibold text-brand-950">
                              {activePlacement.dudiName}
                            </span>
                            {extraCount > 0 && (
                              <span className="ml-1 inline-flex items-center gap-0.5 rounded bg-brand-gradient text-white px-1.5 py-0.5 text-[9px] font-bold">
                                <Repeat2 className="w-2.5 h-2.5" />+{extraCount}
                              </span>
                            )}
                            <p className="text-[10px] text-muted">
                              {activePlacement.instructorName}
                            </p>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setViewingStudentId(c.student.id)}
                            className="text-[11px] italic text-muted hover:text-brand-700"
                          >
                            Belum ditempatkan →
                          </button>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <p className="font-mono text-[11px] text-ink/85 tabular-nums">
                          D {c.progress.instructorAssessed}/
                          {c.progress.instructorTotal} · G{" "}
                          {c.progress.teacherAssessed}/{c.progress.teacherTotal}
                        </p>
                        <div className="flex flex-wrap items-center gap-1 mt-0.5">
                          <StatusBadge
                            predicate={c.finalEvaluation?.predicate}
                            needsFollowUp={c.finalEvaluation?.needsFollowUp}
                            severity={c.finalEvaluation?.severity}
                            compact
                          />
                          {needsTp && (
                            <Link
                              href={
                                firstPlacementDudiId
                                  ? `/dashboard/rubrics?dudiId=${firstPlacementDudiId}&concentration=${encodeURIComponent(c.student.concentration)}&openPreset=1`
                                  : `/dashboard/rubrics?concentration=${encodeURIComponent(c.student.concentration)}&openPreset=1`
                              }
                              className="text-[10px] font-semibold text-amber-800 hover:underline"
                            >
                              Muat TP
                            </Link>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <span
                          className={`text-sm font-extrabold font-mono tabular-nums ${
                            c.finalEvaluation?.needsFollowUp
                              ? "text-red-700"
                              : "text-brand-950"
                          }`}
                        >
                          {formatScoreDisplay(
                            c.finalScore,
                            c.config.roundingMode
                          )}
                        </span>
                        <p className="text-[9px] uppercase text-muted font-semibold">
                          {c.isComplete ? "Akhir" : "Sementara"}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingStudentId(c.student.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50/80 hover:bg-sky-100 text-sky-900 px-2 py-1 text-[11px] font-bold transition-colors"
                            title="Lihat detail & kelola penempatan TRS"
                          >
                            <Eye className="w-3 h-3" />
                            Lihat
                          </button>
                          <Link
                            href={`/dashboard/students/${c.student.id}`}
                            className="rounded-lg bg-brand-gradient text-white px-2.5 py-1 text-[11px] font-bold"
                            title="Input nilai TP Guru & konsolidasi"
                          >
                            Nilai
                          </Link>
                          <a
                            href={`/api/reports/${c.student.id}/export-word`}
                            className="rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 p-1.5"
                            title="Unduh Word (.doc)"
                            aria-label={`Unduh Word ${c.student.name}`}
                          >
                            <FileDown className="w-3 h-3" />
                          </a>
                          <Link
                            href={`/reports/${c.student.id}`}
                            className="rounded-lg border border-line bg-white hover:bg-sky-50 text-brand-700 p-1.5"
                            title="Cetak PDF A4"
                            aria-label={`Cetak PDF ${c.student.name}`}
                          >
                            <Printer className="w-3 h-3" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditStudentModal(c)}
                            className={`rounded-lg border p-1.5 ${
                              c.isFinalized
                                ? "border-line bg-slate-50 text-muted cursor-not-allowed opacity-60"
                                : "border-line bg-white hover:bg-sky-50 text-sky-900"
                            }`}
                            title="Edit biodata murid"
                            aria-label={`Edit murid ${c.student.name}`}
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteStudent(c.student.id, c.student.name)
                            }
                            className="rounded-lg border border-line bg-white hover:bg-red-50 text-muted hover:text-red-700 p-1.5"
                            title="Hapus murid"
                            aria-label={`Hapus murid ${c.student.name}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Lihat Detail Murid & Kelola Penempatan TRS */}
      {viewingStudent && (() => {
        const c = viewingStudent;
        const eligibleDudiCount = dudis.filter(
          (d) => d.teacherId === c.teacher.id
        ).length;
        const firstPlacementDudiId = c.placements[0]?.dudiId;
        const needsInstructorTp =
          c.placements.length > 0 && c.progress.instructorTotal === 0;
        const needsTeacherTp = c.progress.teacherTotal === 0;

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setViewingStudentId(null);
            }}
          >
            <div className="bg-white rounded-2xl border border-line max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
              <div className="h-1.5 w-full bg-accent-strip shrink-0" />
              <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-brand-950">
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
                    </div>
                    <p className="text-xs text-muted">
                      Program: {c.student.programKeahlian} · Konsentrasi:{" "}
                      <strong className="text-ink">
                        {c.student.concentration}
                      </strong>
                    </p>
                    {isAdminScope && (
                      <p className="text-xs text-muted inline-flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-brand-700" />
                        Guru Pembimbing:{" "}
                        <strong className="text-brand-950">
                          {c.teacher.name}
                        </strong>
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingStudentId(null)}
                    className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-slate-100 shrink-0"
                    aria-label="Tutup detail murid"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Summary strip */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-line bg-soft-gradient p-3">
                    <p className="text-[10px] uppercase font-bold text-muted">
                      {c.isComplete ? "Nilai Akhir" : "Nilai Sementara"}
                    </p>
                    <p
                      className={`text-2xl font-extrabold font-mono tabular-nums mt-0.5 ${
                        c.finalEvaluation?.needsFollowUp
                          ? "text-red-700"
                          : "text-brand-950"
                      }`}
                    >
                      {formatScoreDisplay(c.finalScore, c.config.roundingMode)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-white p-3">
                    <p className="text-[10px] uppercase font-bold text-muted">
                      Progres Asesmen
                    </p>
                    <p className="text-xs font-bold text-brand-950 mt-1 tabular-nums">
                      DUDI: {c.progress.instructorAssessed}/
                      {c.progress.instructorTotal} TP
                    </p>
                    <p className="text-xs font-bold text-brand-950 tabular-nums">
                      Guru: {c.progress.teacherAssessed}/
                      {c.progress.teacherTotal} TP
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1 rounded-xl border border-line bg-white p-3 space-y-1">
                    <p className="text-[10px] uppercase font-bold text-muted">
                      Status Capaian
                    </p>
                    <div className="flex flex-wrap items-center gap-1">
                      <StatusBadge
                        predicate={c.finalEvaluation?.predicate}
                        needsFollowUp={c.finalEvaluation?.needsFollowUp}
                        severity={c.finalEvaluation?.severity}
                        compact
                      />
                      {c.hasBelowPassingTp && <FollowUpAlertBadge compact />}
                    </div>
                  </div>
                </div>

                {(needsInstructorTp || needsTeacherTp) && (
                  <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Sparkles className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      {needsInstructorTp && needsTeacherTp
                        ? "TP Instruktur DUDI dan TP Guru belum dimuat."
                        : needsInstructorTp
                          ? "TP khusus Instruktur DUDI belum dimuat."
                          : "TP khusus Guru Pembimbing belum dimuat."}
                    </span>
                    <Link
                      href={
                        firstPlacementDudiId
                          ? `/dashboard/rubrics?dudiId=${firstPlacementDudiId}&concentration=${encodeURIComponent(c.student.concentration)}&openPreset=1`
                          : `/dashboard/rubrics?concentration=${encodeURIComponent(c.student.concentration)}&openPreset=1`
                      }
                      className="rounded-lg bg-amber-200/80 hover:bg-amber-200 px-2.5 py-1 text-[11px] font-bold text-amber-950 transition-colors"
                    >
                      Muat Template TP →
                    </Link>
                  </div>
                )}

                {/* Akses Portal Murid */}
                <div className="rounded-xl border border-sky-200 bg-gradient-to-r from-sky-50/80 via-white to-emerald-50/70 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 rounded-lg bg-white border border-sky-200 text-brand-700">
                      <KeyRound className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-brand-950">
                        Akses Portal Murid (
                        {buildFullPortalUrl(
                          resolveEffectiveOrigin(portalBaseUrl, browserOrigin),
                          "/murid"
                        )}
                        )
                      </p>
                      <p className="text-xs text-muted">
                        NIS:{" "}
                        <strong className="font-mono text-ink">{c.student.nis}</strong>{" "}
                        · PIN 6-Digit:{" "}
                        <strong className="font-mono tracking-widest text-brand-950 bg-white border border-line rounded px-1.5 py-0.5">
                          {portalPinInfo?.loading
                            ? "••••••"
                            : portalPinInfo?.pin || "—"}
                        </strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!portalPinInfo?.pin || portalPinInfo.loading}
                      onClick={handleCopyPortalPin}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-sky-50 px-2.5 py-1.5 text-[11px] font-bold text-ink disabled:opacity-50"
                    >
                      {portalPinInfo?.copied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-brand-700" />
                      )}
                      {portalPinInfo?.copied ? "Tersalin" : "Salin Akses"}
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={portalPinInfo?.customPin ?? ""}
                      onChange={(e) =>
                        setPortalPinInfo((prev) =>
                          prev
                            ? {
                                ...prev,
                                customPin: e.target.value.replace(/\D/g, "").slice(0, 6),
                              }
                            : prev
                        )
                      }
                      placeholder="PIN 6-digit"
                      className="w-24 rounded-lg border border-line bg-white px-2 py-1 text-[11px] font-mono tracking-wider"
                    />
                    <button
                      type="button"
                      disabled={
                        portalPinInfo?.rotating ||
                        portalPinInfo?.loading ||
                        (portalPinInfo?.customPin?.length ?? 0) !== 6
                      }
                      onClick={() =>
                        handleRotatePortalPin(
                          c.student.id,
                          portalPinInfo?.customPin
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 px-2.5 py-1.5 text-[11px] font-bold text-sky-900 disabled:opacity-50"
                      title="Terapkan PIN 6-digit buatan Anda untuk murid ini"
                    >
                      Set PIN
                    </button>
                    <button
                      type="button"
                      disabled={portalPinInfo?.rotating || portalPinInfo?.loading}
                      onClick={() => handleRotatePortalPin(c.student.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 py-1.5 text-[11px] font-bold text-amber-950 disabled:opacity-50"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      {portalPinInfo?.rotating ? "Mereset..." : "Acak Baru"}
                    </button>
                  </div>
                </div>

                {/* Placements / TRS full list */}
                <div className="rounded-xl bg-soft-gradient border border-line p-4 space-y-3">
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
                    <div className="space-y-2">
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
                                <span className="font-bold text-brand-950">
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

                {/* Footer actions */}
                <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/dashboard/students/${c.student.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-2xs"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Nilai Guru &amp; Konsolidasi
                    </Link>
                    <a
                      href={`/api/reports/${c.student.id}/export-word`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3.5 py-2 text-xs font-bold"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Word (.doc)
                    </a>
                    <Link
                      href={`/reports/${c.student.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white hover:bg-sky-50 text-ink px-3.5 py-2 text-xs font-semibold"
                    >
                      <Printer className="w-3.5 h-3.5 text-brand-700" />
                      Cetak PDF A4
                    </Link>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditStudentModal(c)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                        c.isFinalized
                          ? "border-line bg-slate-50 text-muted cursor-not-allowed opacity-60"
                          : "border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900"
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit Biodata
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteStudent(c.student.id, c.student.name)
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 px-3 py-2 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal Tambah / Edit Murid */}
      {studentModalOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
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
                {isAdminScope && !editingStudentId && (
                  teacherOptions.length > 0 ? (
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
                            {!t.isActive ? " — Nonaktif" : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                      Belum ada akun <strong>Guru Pembimbing</strong> aktif. Buat akun guru terlebih dahulu di menu{" "}
                      <Link href="/dashboard/admin" className="underline font-bold">
                        Kelola Sekolah → Akun Guru &amp; Rekap
                      </Link>
                      .
                    </div>
                  )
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
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    PIN Portal Murid (6-Digit, Opsional)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={sForm.portalPin}
                    onChange={(e) =>
                      setSForm({
                        ...sForm,
                        portalPin: e.target.value.replace(/\D/g, "").slice(0, 6),
                      })
                    }
                    placeholder={
                      editingStudentId
                        ? "Kosongkan bila tidak ingin mengubah PIN"
                        : "Kosongkan = acak otomatis, atau isi mis. 123456"
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm font-mono tracking-widest focus:outline-none focus:border-brand-700"
                  />
                  <p className="text-[11px] text-muted mt-1">
                    {editingStudentId
                      ? "Isi 6 angka jika ingin mengatur ulang PIN murid ini; kosongkan agar PIN lama tetap."
                      : "Anda dapat membuatkan PIN seragam (mis. 123456) agar mudah dibagikan di awal. Murid tetap bisa mengganti PIN sendiri di Portal Murid."}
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
        <div className="fixed inset-0 z-[60] bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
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
        subtitle="Tambah puluhan murid (termasuk penempatan DUDI, rotasi TRS, & PIN Portal opsional) sekaligus."
        templateUrl="/api/students/export?template=1"
        importUrl="/api/students/import"
        duplicateKeyLabel="NIS"
        columnHint="Kolom wajib: NIS, Nama Lengkap Murid, Kelas, Konsentrasi Keahlian (opsional: PIN Portal 6-Digit). Sheet 2 memuat daftar jurusan resmi."
        isAdminScope={isAdminScope}
        teacherOptions={teacherOptions}
        defaultTeacherId={defaultImportTeacherId}
        allowDefaultStudentPin={true}
        onSuccess={async (msg) => {
          setFeedback({ type: "ok", msg });
          await loadAll();
        }}
      />

      {/* Modal Atur / Samakan PIN Massal */}
      {bulkPinOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-md w-full overflow-hidden shadow-2xl">
            <div className="h-1.5 w-full bg-accent-strip" />
            <form onSubmit={handleBulkPinSubmit} className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-brand-950 flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-brand-700" />
                    Atur / Samakan PIN Portal Murid
                  </h2>
                  <p className="text-[11px] text-muted mt-0.5">
                    Berlaku untuk {filtered.length} murid pada daftar aktif saat ini.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBulkPinOpen(false)}
                  className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {bulkPinError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {bulkPinError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBulkPinMode("CUSTOM")}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                    bulkPinMode === "CUSTOM"
                      ? "bg-brand-900 text-white border-brand-900"
                      : "bg-white text-muted border-line hover:text-ink"
                  }`}
                >
                  Samakan PIN (Kustom)
                </button>
                <button
                  type="button"
                  onClick={() => setBulkPinMode("RANDOM")}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                    bulkPinMode === "RANDOM"
                      ? "bg-brand-900 text-white border-brand-900"
                      : "bg-white text-muted border-line hover:text-ink"
                  }`}
                >
                  Acak Berbeda Semua
                </button>
              </div>

              {bulkPinMode === "CUSTOM" ? (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-brand-950">
                    PIN Seragam 6-Digit *
                  </label>
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={bulkPinValue}
                    onChange={(e) =>
                      setBulkPinValue(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="Contoh: 123456"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm font-mono tracking-widest"
                  />
                  <p className="text-[11px] text-muted leading-relaxed">
                    Murid login menggunakan <strong>NIS masing-masing</strong> + PIN awal ini, dan dapat mengganti ke PIN pribadi di menu <strong>6. Profil &amp; TTD</strong> Portal Murid.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-muted bg-canvas border border-line rounded-xl p-3">
                  Setiap murid akan mendapat PIN 6-digit acak yang unik. Sesi login lama murid akan diminta login ulang memakai PIN baru.
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setBulkPinOpen(false)}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-semibold hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={bulkPinSaving}
                  className="rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
                >
                  {bulkPinSaving
                    ? "Menerapkan..."
                    : `Terapkan ke ${filtered.length} Murid`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MasterStudentPickerModal
        open={masterPickerOpen}
        onClose={() => setMasterPickerOpen(false)}
        isAdminScope={isAdminScope}
        defaultTeacherId={defaultImportTeacherId}
        onClaimed={async (msg) => {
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
