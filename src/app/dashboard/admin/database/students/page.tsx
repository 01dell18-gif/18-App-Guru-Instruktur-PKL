"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  CheckSquare,
  Database,
  Download,
  Edit3,
  Filter,
  RefreshCw,
  RotateCcw,
  Search,
  Square,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { CONCENTRATION_OPTIONS } from "@/lib/concentrations";
import { ExcelImportModal } from "@/components/ExcelImportModal";
import { TeacherSingleSearchPicker } from "@/components/TeacherSearchPicker";

interface TeacherOption {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "TEACHER";
  isActive: boolean;
}

interface MasterStudentRow {
  id: string;
  nis: string;
  name: string;
  className: string;
  programKeahlian: string;
  concentration: string;
  phone: string;
  email: string;
  assignedTeacherId: string | null;
  notes: string;
  assignedTeacher: {
    id: string;
    name: string;
    email: string;
    isActive: boolean;
  } | null;
  activeLinks: Array<{ id: string; teacherId: string; teacherName: string }>;
  isSyncedToAssigned: boolean;
}

interface MasterStudentsPayload {
  students: MasterStudentRow[];
  filterOptions: {
    classes: string[];
    concentrations: string[];
    teachers: TeacherOption[];
  };
  stats: {
    total: number;
    filtered: number;
    assigned: number;
    unassigned: number;
    syncedActive: number;
  };
}

export default function AdminDatabaseStudentsPage() {
  const [data, setData] = useState<MasterStudentsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const [q, setQ] = useState("");
  const [className, setClassName] = useState("");
  const [concentration, setConcentration] = useState("");
  const [assignedTeacherId, setAssignedTeacherId] = useState("ALL");
  const [syncStatus, setSyncStatus] = useState("ALL");

  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [pullingLive, setPullingLive] = useState(false);

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    nis: "",
    name: "",
    className: "",
    programKeahlian: "Desain Komunikasi Visual",
    concentration: "Desain Komunikasi Visual",
    phone: "",
    email: "",
    assignedTeacherId: "",
    notes: "",
    syncToActive: false,
    defaultPortalPin: "",
  });

  // Bulk Plot Modal
  const [bulkPlotOpen, setBulkPlotOpen] = useState(false);
  const [bulkTeacherId, setBulkTeacherId] = useState("");
  const [bulkSyncActive, setBulkSyncActive] = useState(true);
  const [bulkPin, setBulkPin] = useState("");
  const [bulkSaving, setBulkSaving] = useState(false);

  const [importOpen, setImportOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (className) sp.set("className", className);
      if (concentration) sp.set("concentration", concentration);
      if (assignedTeacherId && assignedTeacherId !== "ALL") {
        sp.set("assignedTeacherId", assignedTeacherId);
      }
      if (syncStatus && syncStatus !== "ALL") sp.set("syncStatus", syncStatus);

      const res = await fetch(`/api/admin/database/students?${sp.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: json.error ?? "Gagal memuat Database Murid." });
        return;
      }
      setData(json as MasterStudentsPayload);
    } finally {
      setLoading(false);
    }
  }, [q, className, concentration, assignedTeacherId, syncStatus]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const students = data?.students ?? [];
  const teachers = data?.filterOptions.teachers ?? [];
  const selectedList = students.filter((s) => selectedIds[s.id]).map((s) => s.id);
  const allVisibleSelected =
    students.length > 0 && students.every((s) => selectedIds[s.id]);

  function toggleSelectAll() {
    if (allVisibleSelected) {
      setSelectedIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const s of students) next[s.id] = true;
      setSelectedIds(next);
    }
  }

  function resetFilters() {
    setQ("");
    setClassName("");
    setConcentration("");
    setAssignedTeacherId("ALL");
    setSyncStatus("ALL");
  }

  function openCreateModal() {
    setEditingId(null);
    setModalError(null);
    setForm({
      nis: "",
      name: "",
      className: "",
      programKeahlian: "Desain Komunikasi Visual",
      concentration: "Desain Komunikasi Visual",
      phone: "",
      email: "",
      assignedTeacherId:
        assignedTeacherId !== "ALL" && assignedTeacherId !== "UNASSIGNED"
          ? assignedTeacherId
          : "",
      notes: "",
      syncToActive: false,
      defaultPortalPin: "",
    });
    setModalOpen(true);
  }

  function openEditModal(s: MasterStudentRow) {
    setEditingId(s.id);
    setModalError(null);
    setForm({
      nis: s.nis,
      name: s.name,
      className: s.className,
      programKeahlian: s.programKeahlian,
      concentration: s.concentration,
      phone: s.phone,
      email: s.email,
      assignedTeacherId: s.assignedTeacherId ?? "",
      notes: s.notes,
      syncToActive: false,
      defaultPortalPin: "",
    });
    setModalOpen(true);
  }

  async function handleSaveStudent(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    if (!editingId && form.syncToActive && form.defaultPortalPin.trim() && !/^\d{6}$/.test(form.defaultPortalPin.trim())) {
      setModalError("PIN Portal awal harus 6 digit angka (atau kosongkan).");
      return;
    }
    setSaving(true);
    try {
      const isEdit = Boolean(editingId);
      const res = await fetch(
        isEdit ? `/api/admin/database/students/${editingId}` : "/api/admin/database/students",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nis: form.nis,
            name: form.name,
            className: form.className,
            programKeahlian: form.programKeahlian,
            concentration: form.concentration,
            phone: form.phone,
            email: form.email,
            assignedTeacherId: form.assignedTeacherId || null,
            notes: form.notes,
            ...(!isEdit
              ? {
                  syncToActive: form.syncToActive,
                  ...(form.defaultPortalPin.trim()
                    ? { defaultPortalPin: form.defaultPortalPin.trim() }
                    : {}),
                }
              : {}),
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setModalError(json.error ?? "Gagal menyimpan data murid master.");
        return;
      }
      setModalOpen(false);
      setFeedback({
        type: "ok",
        msg: isEdit
          ? `Data Murid "${json.student.name}" diperbarui.`
          : `Murid "${json.student.name}" ditambahkan ke Database Master.`,
      });
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickAssignTeacher(studentId: string, nextTeacherId: string) {
    setFeedback(null);
    const res = await fetch(`/api/admin/database/students/${studentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignedTeacherId: nextTeacherId || null }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", msg: json.error ?? "Gagal mengubah plotting guru." });
      return;
    }
    setFeedback({
      type: "ok",
      msg: `Plotting guru untuk "${json.student.name}" diperbarui.`,
    });
    await loadData();
  }

  async function handleDeleteOne(s: MasterStudentRow) {
    if (
      !window.confirm(
        `Hapus "${s.name}" (NIS ${s.nis}) dari Database Murid Master? (Data nilai aktif di Data Murid & Nilai tidak ikut terhapus).`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/database/students/${s.id}`, { method: "DELETE" });
    if (res.ok) {
      setFeedback({ type: "ok", msg: `Murid "${s.name}" dihapus dari Database Master.` });
      await loadData();
    }
  }

  async function handlePullFromLive() {
    setPullingLive(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/database/students/bulk-assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "PULL_FROM_LIVE" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: json.error ?? "Gagal menarik data murid aktif." });
        return;
      }
      setFeedback({ type: "ok", msg: json.message });
      await loadData();
    } finally {
      setPullingLive(false);
    }
  }

  async function handleBulkPlotSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedList.length === 0) return;
    if (bulkSyncActive && bulkPin.trim() && !/^\d{6}$/.test(bulkPin.trim())) {
      setFeedback({ type: "err", msg: "PIN Portal awal harus 6 digit angka." });
      return;
    }
    setBulkSaving(true);
    try {
      const res = await fetch("/api/admin/database/students/bulk-assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ASSIGN",
          ids: selectedList,
          assignedTeacherId: bulkTeacherId || null,
          syncToActive: Boolean(bulkTeacherId && bulkSyncActive),
          ...(bulkPin.trim() ? { defaultPortalPin: bulkPin.trim() } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: json.error ?? "Gagal plotting massal." });
        return;
      }
      setBulkPlotOpen(false);
      setSelectedIds({});
      setBulkPin("");
      setFeedback({ type: "ok", msg: json.message });
      await loadData();
    } finally {
      setBulkSaving(false);
    }
  }

  async function handleBulkDeleteSelected() {
    if (selectedList.length === 0) return;
    if (
      !window.confirm(
        `Hapus ${selectedList.length} murid terpilih dari Database Murid Master? Data nilai yang sudah dipegang guru tetap aman.`
      )
    ) {
      return;
    }
    const res = await fetch("/api/admin/database/students/bulk-assign", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: selectedList }),
    });
    const json = await res.json();
    if (res.ok) {
      setSelectedIds({});
      setFeedback({ type: "ok", msg: json.message });
      await loadData();
    } else {
      setFeedback({ type: "err", msg: json.error ?? "Gagal menghapus terpilih." });
    }
  }

  const matchedConcIdx = CONCENTRATION_OPTIONS.findIndex(
    (c) => c.concentration.toLowerCase() === form.concentration.trim().toLowerCase()
  );

  const exportParams = new URLSearchParams();
  if (className) exportParams.set("className", className);
  if (concentration) exportParams.set("concentration", concentration);
  if (assignedTeacherId && assignedTeacherId !== "ALL") {
    exportParams.set("assignedTeacherId", assignedTeacherId);
  }

  return (
    <div className="w-full space-y-5">
      {/* Pintasan Tab Database di Mobile */}
      <div className="lg:hidden grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-white p-1.5">
        <span className="rounded-xl bg-brand-gradient text-white py-2 text-center text-xs font-bold">
          Data Murid
        </span>
        <Link
          href="/dashboard/admin/database/teachers"
          className="rounded-xl py-2 text-center text-xs font-semibold text-muted hover:bg-sky-50 morph-btn"
        >
          Data Guru
        </Link>
        <Link
          href="/dashboard/admin/database/dudi"
          className="rounded-xl py-2 text-center text-xs font-semibold text-muted hover:bg-sky-50 morph-btn"
        >
          Data Dudi
        </Link>
      </div>

      <div className="rounded-2xl bg-hero-banner text-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100">
            Database Induk Sekolah · Khusus Admin
          </p>
          <h1 className="text-xl sm:text-2xl font-extrabold mt-0.5 flex items-center gap-2">
            <Database className="w-6 h-6 text-emerald-300 shrink-0" />
            Database Data Murid &amp; Plotting Pembimbing
          </h1>
          <p className="text-xs text-sky-100/90 mt-1 max-w-2xl">
            Simpan induk data murid beserta penentuan Guru Pembimbingnya. Guru Pembimbing tinggal menekan{" "}
            <strong>Ambil dari Database</strong> pada menu Data Murid &amp; Nilai tanpa mengetik ulang satu per satu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={pullingLive}
            onClick={handlePullFromLive}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/35 bg-white/15 hover:bg-white/25 text-white px-3 py-2 text-xs font-semibold"
            title="Salin murid yang sudah ada di Data Murid & Nilai ke Database Master"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${pullingLive ? "animate-spin" : ""}`} />
            Tarik Data Aktif
          </button>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/35 bg-white/15 hover:bg-white/25 text-white px-3 py-2 text-xs font-semibold"
          >
            <Upload className="w-3.5 h-3.5" />
            Impor Excel
          </button>
          <a
            href={`/api/admin/database/students/export?${exportParams.toString()}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/35 bg-white/15 hover:bg-white/25 text-white px-3 py-2 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor .xlsx
          </a>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-sky-50 text-brand-950 px-3.5 py-2 text-xs font-bold shadow-xs"
          >
            <UserPlus className="w-4 h-4 text-brand-700" />
            Tambah Murid
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center justify-between gap-2 ${
            feedback.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          <span>{feedback.msg}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {data && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-muted">Total Murid Master</p>
            <p className="text-2xl font-extrabold font-mono text-brand-950 mt-1">
              {data.stats.total}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-muted">Sudah Diplot Guru</p>
            <p className="text-2xl font-extrabold font-mono text-emerald-700 mt-1">
              {data.stats.assigned}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-muted">Belum Diplot (Terbuka)</p>
            <p className="text-2xl font-extrabold font-mono text-amber-700 mt-1">
              {data.stats.unassigned}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-muted">Sudah Aktif di Bimbingan</p>
            <p className="text-2xl font-extrabold font-mono text-sky-800 mt-1">
              {data.stats.syncedActive}
            </p>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl border border-line bg-white p-4 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-brand-950 flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-brand-700" />
            Filter Database Murid
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-canvas hover:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-muted"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama, NIS, kelas, jurusan, atau pembimbing..."
              className="w-full rounded-xl pl-8 pr-3 py-2 text-xs"
            />
          </div>
          <select
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            className="rounded-xl px-3 py-2 text-xs"
          >
            <option value="">Semua Kelas</option>
            {data?.filterOptions.classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={concentration}
            onChange={(e) => setConcentration(e.target.value)}
            className="rounded-xl px-3 py-2 text-xs"
          >
            <option value="">Semua Konsentrasi</option>
            {data?.filterOptions.concentrations.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={assignedTeacherId}
            onChange={(e) => setAssignedTeacherId(e.target.value)}
            className="rounded-xl px-3 py-2 text-xs"
          >
            <option value="ALL">Semua Plotting Guru</option>
            <option value="UNASSIGNED">Belum Diplot Guru</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={syncStatus}
            onChange={(e) => setSyncStatus(e.target.value)}
            className="rounded-xl px-3 py-2 text-xs"
          >
            <option value="ALL">Semua Status Bimbingan</option>
            <option value="SYNCED">Sudah Masuk Data Guru</option>
            <option value="NOT_SYNCED">Belum Masuk Data Guru</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedList.length > 0 && (
        <div className="rounded-2xl border border-sky-300 bg-sky-50/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-extrabold text-brand-950 flex items-center gap-2">
            <Users className="w-4 h-4 text-brand-700" />
            {selectedList.length} murid dipilih
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setBulkTeacherId(
                  teachers.find((t) => t.role === "TEACHER" && t.isActive)?.id ?? ""
                );
                setBulkPlotOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-3.5 py-2 text-xs font-bold shadow-2xs"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Plot Guru &amp; Sinkronkan
            </button>
            <button
              type="button"
              onClick={handleBulkDeleteSelected}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-white hover:bg-red-50 text-red-800 px-3 py-2 text-xs font-bold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Terpilih
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl border border-line bg-white overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-line text-[11px] font-bold uppercase text-muted">
                <th className="px-3 py-3 w-10 text-center">
                  <button type="button" onClick={toggleSelectAll} title="Pilih semua">
                    {allVisibleSelected ? (
                      <CheckSquare className="w-4 h-4 text-brand-700 mx-auto" />
                    ) : (
                      <Square className="w-4 h-4 mx-auto" />
                    )}
                  </button>
                </th>
                <th className="px-3 py-3">NIS &amp; Nama Murid</th>
                <th className="px-3 py-3">Kelas &amp; Konsentrasi</th>
                <th className="px-3 py-3">Plotting Guru Pembimbing</th>
                <th className="px-3 py-3">Status di Bimbingan</th>
                <th className="px-3 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading && !data ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">
                    Memuat Database Murid Master...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted italic">
                    Belum ada data murid master. Klik <strong>Tambah Murid</strong>,{" "}
                    <strong>Impor Excel</strong>, atau <strong>Tarik Data Aktif</strong>.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="hover:bg-sky-50/40">
                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedIds[s.id])}
                        onChange={(e) =>
                          setSelectedIds((prev) => ({
                            ...prev,
                            [s.id]: e.target.checked,
                          }))
                        }
                        aria-label={`Pilih ${s.name}`}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-bold text-brand-950">{s.name}</p>
                      <p className="font-mono text-[11px] text-muted">
                        NIS: {s.nis}
                        {s.phone ? ` · ${s.phone}` : ""}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-block rounded bg-sky-50 border border-sky-200 px-1.5 py-0.5 text-[10px] font-bold text-sky-900">
                        {s.className}
                      </span>
                      <p className="text-[11px] text-muted mt-0.5">{s.concentration}</p>
                    </td>
                    <td className="px-3 py-3 min-w-[210px]">
                      <select
                        value={s.assignedTeacherId ?? ""}
                        onChange={(e) => handleQuickAssignTeacher(s.id, e.target.value)}
                        className="w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-950"
                      >
                        <option value="">-- Terbuka / Belum Diplot --</option>
                        {teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                            {!t.isActive ? " (Nonaktif)" : ""}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3 text-[11px]">
                      {s.activeLinks.length > 0 ? (
                        <div className="space-y-0.5">
                          <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                            Aktif ({s.activeLinks.length})
                          </span>
                          <p className="text-[10.5px] text-muted">
                            {s.activeLinks.map((l) => l.teacherName).join(", ")}
                          </p>
                        </div>
                      ) : (
                        <span className="inline-block rounded-full bg-slate-100 border border-line px-2 py-0.5 text-[10px] font-semibold text-muted">
                          Belum Diambil Guru
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(s)}
                        className="inline-flex items-center justify-center rounded-lg border border-line bg-white hover:bg-sky-50 text-sky-900 p-1.5"
                        title="Edit Data Murid Master"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOne(s)}
                        className="inline-flex items-center justify-center rounded-lg border border-line bg-white hover:bg-red-50 text-muted hover:text-red-700 p-1.5"
                        title="Hapus dari Database Master"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah / Edit Murid Master */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="h-1.5 w-full bg-accent-strip" />
            <form onSubmit={handleSaveStudent} className="p-6 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-brand-950">
                    {editingId ? "Edit Murid Master" : "Tambah Murid ke Database Master"}
                  </h2>
                  <p className="text-[11px] text-muted">
                    Data ini menjadi referensi utama bagi Guru Pembimbing PKL.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {modalError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {modalError}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">NIS *</label>
                  <input
                    required
                    value={form.nis}
                    onChange={(e) => setForm({ ...form, nis: e.target.value })}
                    placeholder="14001"
                    className="w-full rounded-xl border border-line px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Kelas *</label>
                  <input
                    required
                    value={form.className}
                    onChange={(e) => setForm({ ...form, className: e.target.value })}
                    placeholder="XII DKV 1"
                    className="w-full rounded-xl border border-line px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nama Lengkap Murid *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Nama sesuai buku induk"
                  className="w-full rounded-xl border border-line px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Pilih Cepat Jurusan (opsional)
                </label>
                <select
                  value={matchedConcIdx >= 0 ? String(matchedConcIdx) : ""}
                  onChange={(e) => {
                    const hit = CONCENTRATION_OPTIONS[Number(e.target.value)];
                    if (hit) {
                      setForm({
                        ...form,
                        programKeahlian: hit.program,
                        concentration: hit.concentration,
                      });
                    }
                  }}
                  className="w-full rounded-xl border border-line px-3 py-2 text-xs bg-white"
                >
                  <option value="">-- Isi otomatis dari daftar jurusan --</option>
                  {CONCENTRATION_OPTIONS.map((item, idx) => (
                    <option key={item.concentration} value={idx}>
                      {item.concentration} ({item.program})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Program Keahlian *
                  </label>
                  <input
                    required
                    value={form.programKeahlian}
                    onChange={(e) =>
                      setForm({ ...form, programKeahlian: e.target.value })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Konsentrasi Keahlian *
                  </label>
                  <input
                    required
                    value={form.concentration}
                    onChange={(e) =>
                      setForm({ ...form, concentration: e.target.value })
                    }
                    className="w-full rounded-xl border border-line px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    No HP / WA (Opsional)
                  </label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="08..."
                    className="w-full rounded-xl border border-line px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Email Murid (Opsional)
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="murid@smk.sch.id"
                    className="w-full rounded-xl border border-line px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Plotting Guru Pembimbing
                </label>
                <TeacherSingleSearchPicker
                  teachers={teachers}
                  value={form.assignedTeacherId}
                  onChange={(tid) => setForm({ ...form, assignedTeacherId: tid })}
                  emptyLabel="Terbuka / Belum Diplot"
                  placeholder="Ketik nama atau email Guru Pembimbing..."
                />
              </div>

              {!editingId && form.assignedTeacherId && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-brand-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.syncToActive}
                      onChange={(e) =>
                        setForm({ ...form, syncToActive: e.target.checked })
                      }
                    />
                    Langsung masukkan ke Data Murid &amp; Nilai guru pembimbing ini
                  </label>
                  {form.syncToActive && (
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={form.defaultPortalPin}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          defaultPortalPin: e.target.value.replace(/\D/g, "").slice(0, 6),
                        })
                      }
                      placeholder="PIN Portal awal 6-digit (opsional, mis. 123456)"
                      className="w-full rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-mono"
                    />
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">Catatan (Opsional)</label>
                <input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Catatan tambahan..."
                  className="w-full rounded-xl border border-line px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-semibold hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Simpan Murid"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Bulk Plot & Sinkron */}
      {bulkPlotOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-md w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="h-1.5 w-full bg-accent-strip" />
            <form onSubmit={handleBulkPlotSubmit} className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-brand-950">
                    Plot {selectedList.length} Murid ke Guru Pembimbing
                  </h2>
                  <p className="text-[11px] text-muted">
                    Atur guru pembimbing sekaligus dan opsional langsung aktifkan di daftar bimbingan guru.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBulkPlotOpen(false)}
                  className="p-1.5 rounded-lg text-muted hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Guru Pembimbing Tujuan
                </label>
                <TeacherSingleSearchPicker
                  teachers={teachers}
                  value={bulkTeacherId}
                  onChange={(tid) => setBulkTeacherId(tid)}
                  emptyLabel="Lepas Plotting (Terbuka Semua Guru)"
                  placeholder="Ketik nama atau email Guru Pembimbing..."
                />
              </div>

              {bulkTeacherId && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-brand-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkSyncActive}
                      onChange={(e) => setBulkSyncActive(e.target.checked)}
                    />
                    Langsung sinkronkan ke menu Data Murid &amp; Nilai guru tersebut
                  </label>
                  {bulkSyncActive && (
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={bulkPin}
                      onChange={(e) =>
                        setBulkPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="PIN Portal awal seragam (opsional, mis. 123456)"
                      className="w-full rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-mono"
                    />
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setBulkPlotOpen(false)}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={bulkSaving}
                  className="rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
                >
                  {bulkSaving ? "Memproses..." : "Terapkan Plotting"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ExcelImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Impor Database Murid Master (Excel / CSV)"
        subtitle="Tambah ratusan biodata murid dan plotting guru pembimbing sekaligus."
        templateUrl="/api/admin/database/students/export?template=1"
        importUrl="/api/admin/database/students/import"
        duplicateKeyLabel="NIS"
        columnHint="Kolom wajib: NIS, Nama Lengkap Murid, Kelas, Konsentrasi Keahlian (opsional: Email Guru Pembimbing)."
        isAdminScope={true}
        teacherOptions={teachers}
        defaultTeacherId=""
        allowUnassignedTeacher={true}
        onSuccess={async (msg) => {
          setFeedback({ type: "ok", msg });
          await loadData();
        }}
      />
    </div>
  );
}
