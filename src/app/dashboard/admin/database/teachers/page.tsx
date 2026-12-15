"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Database,
  Download,
  Edit3,
  Filter,
  KeyRound,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  X,
} from "lucide-react";
import { ExcelImportModal } from "@/components/ExcelImportModal";

interface MasterTeacherRow {
  id: string;
  name: string;
  nip: string;
  email: string;
  phone: string;
  department: string;
  notes: string;
  linkedTeacherId: string | null;
  hasAccount: boolean;
  linkedTeacher: {
    id: string;
    name: string;
    email: string;
    role: "ADMIN" | "TEACHER";
    isActive: boolean;
  } | null;
}

interface MasterTeachersPayload {
  teachers: MasterTeacherRow[];
  filterOptions: { departments: string[] };
  stats: {
    total: number;
    filtered: number;
    hasAccount: number;
    noAccount: number;
  };
}

export default function AdminDatabaseTeachersPage() {
  const [data, setData] = useState<MasterTeachersPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const [q, setQ] = useState("");
  const [department, setDepartment] = useState("");
  const [accountStatus, setAccountStatus] = useState("ALL");
  const [syncingLive, setSyncingLive] = useState(false);

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    nip: "",
    email: "",
    phone: "",
    department: "",
    notes: "",
  });

  // Provision Account Modal
  const [provisionTarget, setProvisionTarget] = useState<MasterTeacherRow | null>(null);
  const [provisionPassword, setProvisionPassword] = useState("");
  const [provisionRole, setProvisionRole] = useState<"TEACHER" | "ADMIN">("TEACHER");
  const [provisioning, setProvisioning] = useState(false);
  const [provisionError, setProvisionError] = useState<string | null>(null);
  const [issuedCreds, setIssuedCreds] = useState<{
    name: string;
    email: string;
    password: string;
    role: string;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  const [importOpen, setImportOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (department) sp.set("department", department);
      if (accountStatus && accountStatus !== "ALL") {
        sp.set("accountStatus", accountStatus);
      }
      const res = await fetch(`/api/admin/database/teachers?${sp.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: json.error ?? "Gagal memuat Database Guru." });
        return;
      }
      setData(json as MasterTeachersPayload);
    } finally {
      setLoading(false);
    }
  }, [q, department, accountStatus]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreateModal() {
    setEditingId(null);
    setModalError(null);
    setForm({
      name: "",
      nip: "",
      email: "",
      phone: "",
      department: "",
      notes: "",
    });
    setModalOpen(true);
  }

  function openEditModal(t: MasterTeacherRow) {
    setEditingId(t.id);
    setModalError(null);
    setForm({
      name: t.name,
      nip: t.nip,
      email: t.email,
      phone: t.phone,
      department: t.department,
      notes: t.notes,
    });
    setModalOpen(true);
  }

  async function handleSaveTeacher(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setModalError(null);
    try {
      const isEdit = Boolean(editingId);
      const res = await fetch(
        isEdit ? `/api/admin/database/teachers/${editingId}` : "/api/admin/database/teachers",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setModalError(json.error ?? "Gagal menyimpan data guru master.");
        return;
      }
      setModalOpen(false);
      setFeedback({
        type: "ok",
        msg: isEdit
          ? `Data Guru "${json.teacher.name}" diperbarui.`
          : `Guru "${json.teacher.name}" ditambahkan ke Database Guru.`,
      });
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteOne(t: MasterTeacherRow) {
    if (
      !window.confirm(
        `Hapus "${t.name}" dari Database Guru? (Jika guru ini sudah memiliki akun login aktif, akun login tersebut tidak ikut terhapus).`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/database/teachers/${t.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFeedback({ type: "ok", msg: `Guru "${t.name}" dihapus dari direktori.` });
      await loadData();
    }
  }

  async function handleSyncLiveTeachers() {
    setSyncingLive(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/database/teachers/sync-live", {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: json.error ?? "Gagal menarik akun guru aktif." });
        return;
      }
      setFeedback({ type: "ok", msg: json.message });
      await loadData();
    } finally {
      setSyncingLive(false);
    }
  }

  async function handleProvisionAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!provisionTarget) return;
    setProvisioning(true);
    setProvisionError(null);
    try {
      const res = await fetch(
        `/api/admin/database/teachers/${provisionTarget.id}/create-account`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            password: provisionPassword,
            role: provisionRole,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setProvisionError(json.error ?? "Gagal membuat akun login guru.");
        return;
      }
      setIssuedCreds(json.credentials);
      setProvisionTarget(null);
      setProvisionPassword("");
      setFeedback({
        type: "ok",
        msg: `Akun login untuk "${json.credentials.name}" berhasil dibuat.`,
      });
      await loadData();
    } finally {
      setProvisioning(false);
    }
  }

  async function copyCreds() {
    if (!issuedCreds) return;
    const txt = [
      `Akun Guru Pembimbing SIM-Nilai PKL`,
      `Nama: ${issuedCreds.name}`,
      `Email: ${issuedCreds.email}`,
      `Password: ${issuedCreds.password}`,
      `Login: ${window.location.origin}/login`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      // ignore
    }
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2000);
  }

  const teachers = data?.teachers ?? [];

  return (
    <div className="w-full space-y-5">
      {/* Pintasan Tab Database di Mobile */}
      <div className="lg:hidden grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-white p-1.5">
        <Link
          href="/dashboard/admin/database/students"
          className="rounded-xl py-2 text-center text-xs font-semibold text-muted hover:bg-sky-50 morph-btn"
        >
          Data Murid
        </Link>
        <span className="rounded-xl bg-brand-gradient text-white py-2 text-center text-xs font-bold">
          Data Guru
        </span>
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
            Database Data Guru
          </h1>
          <p className="text-xs text-sky-100/90 mt-1 max-w-2xl">
            Simpan direktori data guru (Nama, NIP, Email, Jurusan/Mapel) untuk membuatkan akun Guru Pembimbing PKL secara langsung maupun saat memilih cepat di menu Akun Guru.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={syncingLive}
            onClick={handleSyncLiveTeachers}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/35 bg-white/15 hover:bg-white/25 text-white px-3 py-2 text-xs font-semibold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingLive ? "animate-spin" : ""}`} />
            Tarik Akun Aktif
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
            href={`/api/admin/database/teachers/export${department ? `?department=${encodeURIComponent(department)}` : ""}`}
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
            Tambah Guru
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

      {issuedCreds && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50/90 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-extrabold text-emerald-950">
              Kredensial Akun Guru Baru Siap Dibagikan ({issuedCreds.name})
            </p>
            <p className="text-emerald-900 font-mono mt-0.5">
              Email: <strong>{issuedCreds.email}</strong> · Password:{" "}
              <strong>{issuedCreds.password}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyCreds}
              className="inline-flex items-center gap-1 rounded-xl bg-white border border-emerald-300 px-3 py-1.5 text-xs font-bold text-emerald-950"
            >
              {copiedCreds ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCreds ? "Tersalin" : "Salin Kredensial"}
            </button>
            <button
              type="button"
              onClick={() => setIssuedCreds(null)}
              className="p-1 text-emerald-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-muted">Total Guru Master</p>
            <p className="text-2xl font-extrabold font-mono text-brand-950 mt-1">
              {data.stats.total}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-muted">Sudah Punya Akun Login</p>
            <p className="text-2xl font-extrabold font-mono text-emerald-700 mt-1">
              {data.stats.hasAccount}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-muted">Belum Dibuatkan Akun</p>
            <p className="text-2xl font-extrabold font-mono text-amber-700 mt-1">
              {data.stats.noAccount}
            </p>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl border border-line bg-white p-4 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-brand-950 flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-brand-700" />
            Filter Database Guru
          </span>
          <button
            type="button"
            onClick={() => {
              setQ("");
              setDepartment("");
              setAccountStatus("ALL");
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
              placeholder="Cari nama guru, NIP, email, atau jurusan..."
              className="w-full rounded-xl pl-8 pr-3 py-2 text-xs"
            />
          </div>
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="rounded-xl px-3 py-2 text-xs"
          >
            <option value="">Semua Jurusan / Mapel</option>
            {data?.filterOptions.departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={accountStatus}
            onChange={(e) => setAccountStatus(e.target.value)}
            className="rounded-xl px-3 py-2 text-xs"
          >
            <option value="ALL">Semua Status Akun</option>
            <option value="HAS_ACCOUNT">Sudah Punya Akun</option>
            <option value="NO_ACCOUNT">Belum Punya Akun</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-line bg-white overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-line text-[11px] font-bold uppercase text-muted">
                <th className="px-3.5 py-3 w-10 text-center">No</th>
                <th className="px-3.5 py-3">Nama &amp; NIP Guru</th>
                <th className="px-3.5 py-3">Email &amp; Kontak</th>
                <th className="px-3.5 py-3">Jurusan / Bidang</th>
                <th className="px-3.5 py-3">Status Akun Login</th>
                <th className="px-3.5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading && !data ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">
                    Memuat Database Guru...
                  </td>
                </tr>
              ) : teachers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted italic">
                    Belum ada data guru master. Klik <strong>Tambah Guru</strong>,{" "}
                    <strong>Impor Excel</strong>, atau <strong>Tarik Akun Aktif</strong>.
                  </td>
                </tr>
              ) : (
                teachers.map((t, idx) => (
                  <tr key={t.id} className="hover:bg-sky-50/40">
                    <td className="px-3.5 py-3 text-center text-muted font-mono">
                      {idx + 1}
                    </td>
                    <td className="px-3.5 py-3">
                      <p className="font-bold text-brand-950">{t.name}</p>
                      <p className="font-mono text-[11px] text-muted">
                        {t.nip ? `NIP. ${t.nip}` : "Tanpa NIP"}
                      </p>
                    </td>
                    <td className="px-3.5 py-3">
                      <p className="font-mono text-ink">{t.email}</p>
                      {t.phone && <p className="text-[11px] text-muted">{t.phone}</p>}
                    </td>
                    <td className="px-3.5 py-3">
                      <span className="text-ink font-medium">{t.department || "—"}</span>
                      {t.notes && (
                        <p className="text-[10.5px] text-muted">{t.notes}</p>
                      )}
                    </td>
                    <td className="px-3.5 py-3">
                      {t.hasAccount && t.linkedTeacher ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            t.linkedTeacher.isActive
                              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                              : "bg-red-50 border-red-200 text-red-800"
                          }`}
                        >
                          <ShieldCheck className="w-3 h-3" />
                          {t.linkedTeacher.role === "ADMIN" ? "Admin" : "Guru"} ·{" "}
                          {t.linkedTeacher.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      ) : (
                        <span className="inline-block rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          Belum Punya Akun
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap space-x-1.5">
                      {!t.hasAccount && (
                        <button
                          type="button"
                          onClick={() => {
                            setProvisionTarget(t);
                            setProvisionPassword("");
                            setProvisionRole("TEACHER");
                            setProvisionError(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-brand-gradient text-white px-2.5 py-1 text-[11px] font-bold shadow-2xs"
                        >
                          <KeyRound className="w-3 h-3" />
                          Buat Akun Login
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(t)}
                        className="inline-flex items-center justify-center rounded-lg border border-line bg-white hover:bg-sky-50 text-sky-900 p-1.5"
                        title="Edit Data Guru"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOne(t)}
                        className="inline-flex items-center justify-center rounded-lg border border-line bg-white hover:bg-red-50 text-muted hover:text-red-700 p-1.5"
                        title="Hapus dari Database Guru"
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

      {/* Modal Tambah / Edit Guru */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-md w-full overflow-hidden shadow-2xl">
            <div className="h-1.5 w-full bg-accent-strip" />
            <form onSubmit={handleSaveTeacher} className="p-6 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-brand-950">
                    {editingId ? "Edit Data Guru Master" : "Tambah Data Guru Baru"}
                  </h2>
                  <p className="text-[11px] text-muted">
                    Tersedia untuk pembuatan akun Guru Pembimbing PKL.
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
                  Nama Lengkap + Gelar *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Kade Ferry Apriyana, S.Pd."
                  className="w-full rounded-xl border border-line px-3 py-2 text-xs"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">NIP (Opsional)</label>
                  <input
                    value={form.nip}
                    onChange={(e) => setForm({ ...form, nip: e.target.value })}
                    placeholder="1990..."
                    className="w-full rounded-xl border border-line px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">No HP / WA</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="08..."
                    className="w-full rounded-xl border border-line px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Email Sekolah *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="guru@smk.sch.id"
                  className="w-full rounded-xl border border-line px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Jurusan / Mata Pelajaran / Jabatan
                </label>
                <input
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="Misal: Desain Komunikasi Visual"
                  className="w-full rounded-xl border border-line px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Catatan</label>
                <input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Keterangan tambahan..."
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
                  {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Simpan Guru"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Buat Akun Login dari Master Guru */}
      {provisionTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-md w-full overflow-hidden shadow-2xl">
            <div className="h-1.5 w-full bg-accent-strip" />
            <form onSubmit={handleProvisionAccount} className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-brand-950">
                    Buat Akun Login Guru Pembimbing
                  </h2>
                  <p className="text-[11px] text-muted mt-0.5">
                    {provisionTarget.name} ({provisionTarget.email})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProvisionTarget(null)}
                  className="p-1.5 rounded-lg text-muted hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {provisionError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {provisionError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">Peran Akun *</label>
                <select
                  value={provisionRole}
                  onChange={(e) =>
                    setProvisionRole(e.target.value as "TEACHER" | "ADMIN")
                  }
                  className="w-full rounded-xl border border-line px-3 py-2 text-xs bg-white font-semibold"
                >
                  <option value="TEACHER">Guru Pembimbing PKL</option>
                  <option value="ADMIN">Admin Sekolah</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Password Awal (min. 6 karakter) *
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={provisionPassword}
                  onChange={(e) => setProvisionPassword(e.target.value)}
                  placeholder="Contoh: GuruPKL#2026"
                  className="w-full rounded-xl border border-line px-3 py-2 text-xs font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setProvisionTarget(null)}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={provisioning}
                  className="rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
                >
                  {provisioning ? "Membuat Akun..." : "Buat Akun Sekarang"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ExcelImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Impor Database Guru (Excel / CSV)"
        subtitle="Tambahkan banyak data guru sekaligus untuk persiapan akun pembimbing."
        templateUrl="/api/admin/database/teachers/export?template=1"
        importUrl="/api/admin/database/teachers/import"
        duplicateKeyLabel="Email Sekolah"
        columnHint="Kolom wajib: Nama Lengkap + Gelar, Email Sekolah (opsional: NIP, No HP, Jurusan/Mapel)."
        isAdminScope={false}
        teacherOptions={[]}
        defaultTeacherId=""
        onSuccess={async (msg) => {
          setFeedback({ type: "ok", msg });
          await loadData();
        }}
      />
    </div>
  );
}
