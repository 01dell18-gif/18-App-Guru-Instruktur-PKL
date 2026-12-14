"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Building2,
  CheckSquare,
  Database,
  Download,
  Edit3,
  Filter,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Square,
  Trash2,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import { CONCENTRATION_OPTIONS } from "@/lib/concentrations";
import { ExcelImportModal } from "@/components/ExcelImportModal";

interface TeacherOption {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "TEACHER";
  isActive: boolean;
}

interface MasterDudiRow {
  id: string;
  name: string;
  nameKey: string;
  address: string;
  instructorName: string;
  instructorContact: string;
  concentration: string;
  notes: string;
  assignedTeacherIds: string[];
  assignedTeachers: Array<{
    id: string;
    name: string;
    email: string;
    isActive: boolean;
  }>;
  activeLinks: Array<{ id: string; teacherId: string; teacherName: string }>;
}

interface MasterDudisPayload {
  dudis: MasterDudiRow[];
  filterOptions: {
    concentrations: string[];
    teachers: TeacherOption[];
  };
  stats: {
    total: number;
    filtered: number;
    assigned: number;
    openToAll: number;
    syncedActive: number;
  };
}

export default function AdminDatabaseDudiPage() {
  const [data, setData] = useState<MasterDudisPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const [q, setQ] = useState("");
  const [concentration, setConcentration] = useState("");
  const [assignedTeacherId, setAssignedTeacherId] = useState("ALL");

  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [pullingLive, setPullingLive] = useState(false);

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    address: "",
    instructorName: "",
    instructorContact: "",
    concentration: "Desain Komunikasi Visual",
    notes: "",
    assignedTeacherIds: [] as string[],
    syncToActive: false,
    defaultPinCode: "",
  });

  // Bulk Plot Modal
  const [bulkPlotOpen, setBulkPlotOpen] = useState(false);
  const [bulkTeacherIds, setBulkTeacherIds] = useState<string[]>([]);
  const [bulkMode, setBulkMode] = useState<"REPLACE" | "ADD">("REPLACE");
  const [bulkSyncActive, setBulkSyncActive] = useState(true);
  const [bulkPin, setBulkPin] = useState("");
  const [bulkSaving, setBulkSaving] = useState(false);

  const [importOpen, setImportOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (concentration) sp.set("concentration", concentration);
      if (assignedTeacherId && assignedTeacherId !== "ALL") {
        sp.set("assignedTeacherId", assignedTeacherId);
      }

      const res = await fetch(`/api/admin/database/dudi?${sp.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: json.error ?? "Gagal memuat Database DUDI." });
        return;
      }
      setData(json as MasterDudisPayload);
    } finally {
      setLoading(false);
    }
  }, [q, concentration, assignedTeacherId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const dudis = data?.dudis ?? [];
  const teachers = data?.filterOptions.teachers ?? [];
  const selectedList = dudis.filter((d) => selectedIds[d.id]).map((d) => d.id);
  const allVisibleSelected = dudis.length > 0 && dudis.every((d) => selectedIds[d.id]);

  function toggleSelectAll() {
    if (allVisibleSelected) {
      setSelectedIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const d of dudis) next[d.id] = true;
      setSelectedIds(next);
    }
  }

  function openCreateModal() {
    setEditingId(null);
    setModalError(null);
    setForm({
      name: "",
      address: "",
      instructorName: "",
      instructorContact: "",
      concentration: "Desain Komunikasi Visual",
      notes: "",
      assignedTeacherIds:
        assignedTeacherId !== "ALL" && assignedTeacherId !== "UNASSIGNED"
          ? [assignedTeacherId]
          : [],
      syncToActive: false,
      defaultPinCode: "",
    });
    setModalOpen(true);
  }

  function openEditModal(d: MasterDudiRow) {
    setEditingId(d.id);
    setModalError(null);
    setForm({
      name: d.name,
      address: d.address,
      instructorName: d.instructorName,
      instructorContact: d.instructorContact,
      concentration: d.concentration,
      notes: d.notes,
      assignedTeacherIds: [...d.assignedTeacherIds],
      syncToActive: false,
      defaultPinCode: "",
    });
    setModalOpen(true);
  }

  function toggleTeacherCheckbox(tid: string, list: string[], setter: (next: string[]) => void) {
    if (list.includes(tid)) {
      setter(list.filter((id) => id !== tid));
    } else {
      setter([...list, tid]);
    }
  }

  async function handleSaveDudi(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    if (!editingId && form.syncToActive && form.defaultPinCode.trim() && !/^\d{6}$/.test(form.defaultPinCode.trim())) {
      setModalError("PIN DUDI default harus 6 digit angka (atau kosongkan).");
      return;
    }
    setSaving(true);
    try {
      const isEdit = Boolean(editingId);
      const res = await fetch(
        isEdit ? `/api/admin/database/dudi/${editingId}` : "/api/admin/database/dudi",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name,
            address: form.address,
            instructorName: form.instructorName,
            instructorContact: form.instructorContact,
            concentration: form.concentration,
            notes: form.notes,
            assignedTeacherIds: form.assignedTeacherIds,
            ...(!isEdit
              ? {
                  syncToActive: form.syncToActive,
                  ...(form.defaultPinCode.trim()
                    ? { defaultPinCode: form.defaultPinCode.trim() }
                    : {}),
                }
              : {}),
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setModalError(json.error ?? "Gagal menyimpan data DUDI master.");
        return;
      }
      setModalOpen(false);
      setFeedback({
        type: "ok",
        msg: isEdit
          ? `Data DUDI "${json.dudi.name}" diperbarui.`
          : `Mitra DUDI "${json.dudi.name}" ditambahkan ke Database Master.`,
      });
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteOne(d: MasterDudiRow) {
    if (
      !window.confirm(
        `Hapus "${d.name}" dari Database DUDI Master? (Data Mitra DUDI & nilai di akun guru aktif tidak ikut terhapus).`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/database/dudi/${d.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFeedback({ type: "ok", msg: `DUDI "${d.name}" dihapus dari Database Master.` });
      await loadData();
    }
  }

  async function handlePullFromLive() {
    setPullingLive(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/database/dudi/bulk-assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "PULL_FROM_LIVE" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: json.error ?? "Gagal menarik DUDI aktif." });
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
      setFeedback({ type: "err", msg: "PIN DUDI default harus 6 digit angka." });
      return;
    }
    setBulkSaving(true);
    try {
      const res = await fetch("/api/admin/database/dudi/bulk-assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ASSIGN",
          ids: selectedList,
          assignedTeacherIds: bulkTeacherIds,
          mode: bulkMode,
          syncToActive: Boolean(bulkTeacherIds.length > 0 && bulkSyncActive),
          ...(bulkPin.trim() ? { defaultPinCode: bulkPin.trim() } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: json.error ?? "Gagal plotting massal DUDI." });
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
        `Hapus ${selectedList.length} DUDI terpilih dari Database Master? Data DUDI aktif di guru pembimbing tetap aman.`
      )
    ) {
      return;
    }
    const res = await fetch("/api/admin/database/dudi/bulk-assign", {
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

  const exportParams = new URLSearchParams();
  if (concentration) exportParams.set("concentration", concentration);
  if (assignedTeacherId && assignedTeacherId !== "ALL") {
    exportParams.set("assignedTeacherId", assignedTeacherId);
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="rounded-2xl bg-hero-banner text-white p-6 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100">
            Database Induk Sekolah · Khusus Admin
          </p>
          <h1 className="text-xl sm:text-2xl font-extrabold mt-0.5 flex items-center gap-2">
            <Database className="w-6 h-6 text-emerald-300 shrink-0" />
            Database Data DUDI &amp; Integrasi Multi-Guru
          </h1>
          <p className="text-xs text-sky-100/90 mt-1 max-w-2xl">
            Simpan direktori Dunia Kerja (DUDI) sekolah dan tentukan Guru Pembimbing mana saja yang membina DUDI tersebut (bisa lebih dari 1 guru). Guru tinggal klik{" "}
            <strong>Ambil dari Database</strong> di menu Mitra DUDI &amp; PIN.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={pullingLive}
            onClick={handlePullFromLive}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/35 bg-white/15 hover:bg-white/25 text-white px-3 py-2 text-xs font-semibold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${pullingLive ? "animate-spin" : ""}`} />
            Tarik DUDI Aktif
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
            href={`/api/admin/database/dudi/export?${exportParams.toString()}`}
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
            <Plus className="w-4 h-4 text-brand-700" />
            Tambah DUDI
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
            <p className="text-[11px] font-bold uppercase text-muted">Total DUDI Master</p>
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
            <p className="text-[11px] font-bold uppercase text-muted">Terbuka (Semua Guru)</p>
            <p className="text-2xl font-extrabold font-mono text-amber-700 mt-1">
              {data.stats.openToAll}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-muted">Aktif di Mitra DUDI</p>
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
            Filter Database DUDI
          </span>
          <button
            type="button"
            onClick={() => {
              setQ("");
              setConcentration("");
              setAssignedTeacherId("ALL");
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-muted"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama DUDI, alamat, instruktur, konsentrasi, atau guru..."
              className="w-full rounded-xl pl-8 pr-3 py-2 text-xs"
            />
          </div>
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
            <option value="UNASSIGNED">Terbuka (Belum Diplot)</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedList.length > 0 && (
        <div className="rounded-2xl border border-sky-300 bg-sky-50/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-extrabold text-brand-950 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-brand-700" />
            {selectedList.length} mitra DUDI dipilih
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setBulkTeacherIds([]);
                setBulkMode("REPLACE");
                setBulkPlotOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-3.5 py-2 text-xs font-bold shadow-2xs"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Atur Multi-Guru &amp; Sinkronkan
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
                <th className="px-3 py-3">Mitra DUDI &amp; Alamat</th>
                <th className="px-3 py-3">Instruktur &amp; Konsentrasi</th>
                <th className="px-3 py-3">Guru Pembimbing yang Diplot</th>
                <th className="px-3 py-3">Status di Mitra DUDI</th>
                <th className="px-3 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading && !data ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">
                    Memuat Database DUDI Master...
                  </td>
                </tr>
              ) : dudis.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted italic">
                    Belum ada data DUDI master. Klik <strong>Tambah DUDI</strong>,{" "}
                    <strong>Impor Excel</strong>, atau <strong>Tarik DUDI Aktif</strong>.
                  </td>
                </tr>
              ) : (
                dudis.map((d) => (
                  <tr key={d.id} className="hover:bg-sky-50/40">
                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedIds[d.id])}
                        onChange={(e) =>
                          setSelectedIds((prev) => ({
                            ...prev,
                            [d.id]: e.target.checked,
                          }))
                        }
                        aria-label={`Pilih ${d.name}`}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-bold text-brand-950">{d.name}</p>
                      <p className="text-[11px] text-muted">{d.address || "—"}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-ink">{d.instructorName}</p>
                      <p className="text-[11px] text-muted">
                        {d.concentration || "Umum"}
                        {d.instructorContact ? ` · ${d.instructorContact}` : ""}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      {d.assignedTeachers.length === 0 ? (
                        <span className="inline-block rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          Terbuka (Semua Guru)
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {d.assignedTeachers.map((t) => (
                            <span
                              key={t.id}
                              className="inline-block rounded-full bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-sky-900"
                            >
                              {t.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-[11px]">
                      {d.activeLinks.length > 0 ? (
                        <div>
                          <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                            Aktif ({d.activeLinks.length} guru)
                          </span>
                          <p className="text-[10.5px] text-muted mt-0.5">
                            {d.activeLinks.map((l) => l.teacherName).join(", ")}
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
                        onClick={() => openEditModal(d)}
                        className="inline-flex items-center justify-center rounded-lg border border-line bg-white hover:bg-sky-50 text-sky-900 p-1.5"
                        title="Edit & Atur Multi-Guru DUDI"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOne(d)}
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

      {/* Modal Tambah / Edit DUDI Master */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="h-1.5 w-full bg-accent-strip" />
            <form onSubmit={handleSaveDudi} className="p-6 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-brand-950">
                    {editingId ? "Edit DUDI Master & Plotting Guru" : "Tambah DUDI ke Database Master"}
                  </h2>
                  <p className="text-[11px] text-muted">
                    Centang siapa saja Guru Pembimbing yang membina mitra DUDI ini (kosong = terbuka untuk semua guru).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg text-muted hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {modalError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {modalError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nama Dunia Kerja / DUDI *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Studio Kreatif Nusantara"
                  className="w-full rounded-xl border border-line px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Alamat Lengkap</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Jl. ..."
                  className="w-full rounded-xl border border-line px-3 py-2 text-xs"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nama Instruktur DUDI *
                  </label>
                  <input
                    required
                    value={form.instructorName}
                    onChange={(e) =>
                      setForm({ ...form, instructorName: e.target.value })
                    }
                    placeholder="Nama instruktur"
                    className="w-full rounded-xl border border-line px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    No WA Instruktur
                  </label>
                  <input
                    value={form.instructorContact}
                    onChange={(e) =>
                      setForm({ ...form, instructorContact: e.target.value })
                    }
                    placeholder="08..."
                    className="w-full rounded-xl border border-line px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Bidang / Konsentrasi Keahlian
                </label>
                <input
                  list="master-dudi-conc-options"
                  value={form.concentration}
                  onChange={(e) => setForm({ ...form, concentration: e.target.value })}
                  placeholder="Pilih atau ketik jurusan..."
                  className="w-full rounded-xl border border-line px-3 py-2 text-xs bg-white"
                />
                <datalist id="master-dudi-conc-options">
                  {CONCENTRATION_OPTIONS.map((c) => (
                    <option key={c.concentration} value={c.concentration} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-brand-950">
                  Pilih Guru Pembimbing (Bisa Lebih Dari 1)
                </label>
                <div className="rounded-xl border border-line bg-canvas/50 p-2.5 max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {teachers.map((t) => {
                    const checked = form.assignedTeacherIds.includes(t.id);
                    return (
                      <label
                        key={t.id}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${
                          checked
                            ? "border-sky-400 bg-sky-50 font-bold text-brand-950"
                            : "border-line bg-white text-ink"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleTeacherCheckbox(
                              t.id,
                              form.assignedTeacherIds,
                              (next) =>
                                setForm((prev) => ({
                                  ...prev,
                                  assignedTeacherIds: next,
                                }))
                            )
                          }
                        />
                        <span className="truncate">{t.name}</span>
                      </label>
                    );
                  })}
                </div>
                <p className="text-[10.5px] text-muted">
                  Jika tidak ada guru yang dicentang, DUDI bersifat <strong>Terbuka</strong> bagi semua Guru Pembimbing.
                </p>
              </div>

              {!editingId && form.assignedTeacherIds.length > 0 && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-brand-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.syncToActive}
                      onChange={(e) =>
                        setForm({ ...form, syncToActive: e.target.checked })
                      }
                    />
                    Langsung tambahkan ke Mitra DUDI &amp; PIN guru terpilih
                  </label>
                  {form.syncToActive && (
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={form.defaultPinCode}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          defaultPinCode: e.target.value.replace(/\D/g, "").slice(0, 6),
                        })
                      }
                      placeholder="PIN DUDI awal 6-digit (opsional, mis. 123456)"
                      className="w-full rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-mono"
                    />
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">Catatan</label>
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
                  className="rounded-xl border border-line px-4 py-2 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Simpan DUDI"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Bulk Plot Multi-Guru */}
      {bulkPlotOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="h-1.5 w-full bg-accent-strip" />
            <form onSubmit={handleBulkPlotSubmit} className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-brand-950">
                    Atur Guru untuk {selectedList.length} DUDI Terpilih
                  </h2>
                  <p className="text-[11px] text-muted">
                    Pilih satu atau beberapa guru pembimbing sekaligus.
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

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBulkMode("REPLACE")}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                    bulkMode === "REPLACE"
                      ? "bg-brand-900 text-white border-brand-900"
                      : "bg-white text-muted border-line"
                  }`}
                >
                  Ganti Daftar Guru
                </button>
                <button
                  type="button"
                  onClick={() => setBulkMode("ADD")}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                    bulkMode === "ADD"
                      ? "bg-brand-900 text-white border-brand-900"
                      : "bg-white text-muted border-line"
                  }`}
                >
                  Tambahkan ke Guru Ada
                </button>
              </div>

              <div className="rounded-xl border border-line bg-canvas/50 p-2.5 max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {teachers.map((t) => {
                  const checked = bulkTeacherIds.includes(t.id);
                  return (
                    <label
                      key={t.id}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${
                        checked
                          ? "border-sky-400 bg-sky-50 font-bold text-brand-950"
                          : "border-line bg-white text-ink"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleTeacherCheckbox(t.id, bulkTeacherIds, setBulkTeacherIds)
                        }
                      />
                      <span className="truncate">{t.name}</span>
                    </label>
                  );
                })}
              </div>

              {bulkTeacherIds.length > 0 && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-brand-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkSyncActive}
                      onChange={(e) => setBulkSyncActive(e.target.checked)}
                    />
                    Langsung sinkronkan ke menu Mitra DUDI &amp; PIN guru tersebut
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
                      placeholder="PIN DUDI awal seragam (opsional)"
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
                  {bulkSaving ? "Memproses..." : "Simpan Plotting DUDI"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ExcelImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Impor Database DUDI Master (Excel / CSV)"
        subtitle="Tambah ratusan mitra DUDI sekolah beserta plotting multi-guru pembimbing."
        templateUrl="/api/admin/database/dudi/export?template=1"
        importUrl="/api/admin/database/dudi/import"
        duplicateKeyLabel="Nama DUDI"
        columnHint="Kolom wajib: Nama DUDI, Nama Instruktur DUDI (opsional: Email Guru Pembimbing dipisah koma)."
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
