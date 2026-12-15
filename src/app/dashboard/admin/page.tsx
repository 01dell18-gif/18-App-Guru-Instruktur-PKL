"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  Check,
  Copy,
  Edit3,
  FileDown,
  FileSpreadsheet,
  History,
  KeyRound,
  Lock,
  Printer,
  Repeat2,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  X,
} from "lucide-react";
import type { StudentConsolidation } from "@/lib/consolidation";
import { formatDateTimeShortId } from "@/lib/format";
import { formatScoreDisplay } from "@/lib/scoring";
import { FollowUpAlertBadge, StatusBadge } from "@/components/StatusBadge";

interface MasterTeacherOption {
  id: string;
  name: string;
  nip: string;
  email: string;
  department: string;
}
interface AccountRow {
  id: string;
  name: string;
  nip: string;
  email: string;
  role: "ADMIN" | "TEACHER";
  isActive: boolean;
  schoolName: string;
  schoolAddress: string;
  createdAt: string;
  _count: {
    students: number;
    dudiPartners: number;
    learningObjectives: number;
  };
}

interface SchoolStudentItem extends StudentConsolidation {
  ownerTeacher: {
    id: string;
    name: string;
    email: string;
  };
}

interface AuditLogItem {
  id: string;
  actorRole: string;
  actorLabel: string;
  action: string;
  summary: string;
  createdAt: string;
}

interface AdminPayload {
  admin: {
    id: string;
    name: string;
    email: string;
    schoolName: string;
    schoolAddress: string;
  };
  kpi: {
    totalAccounts: number;
    totalTeachers: number;
    totalAdmins: number;
    activeAccounts: number;
    totalStudents: number;
    totalDudi: number;
    totalBelowPassing: number;
    totalFinalized: number;
    totalTrs: number;
  };
  accounts: AccountRow[];
  schoolStudents: SchoolStudentItem[];
  auditLogs: AuditLogItem[];
}

export default function AdminPage() {
  const [data, setData] = useState<AdminPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"accounts" | "recap" | "audit">("accounts");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  // Copyable credentials banner after create / reset password
  const [issuedCreds, setIssuedCreds] = useState<{
    name: string;
    email: string;
    password: string;
    role: string;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Filters
  const [accountSearch, setAccountSearch] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "BK" | "TRS" | "FINAL"
  >("ALL");

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [masterTeachers, setMasterTeachers] = useState<MasterTeacherOption[]>([]);
  const [createForm, setCreateForm] = useState({
    name: "",
    nip: "",
    email: "",
    password: "",
    role: "TEACHER" as "TEACHER" | "ADMIN",
  });
  const [submitting, setSubmitting] = useState(false);
  const [deletingLogId, setDeletingLogId] = useState<string | null>(null);
  const [deletingAllLogs, setDeletingAllLogs] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Edit modal
  const [editTarget, setEditTarget] = useState<AccountRow | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    nip: "",
    email: "",
    role: "TEACHER" as "TEACHER" | "ADMIN",
  });

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<AccountRow | null>(null);
  const [resetPassword, setResetPassword] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [res, mtRes] = await Promise.all([
        fetch("/api/admin/teachers", { cache: "no-store" }),
        fetch("/api/admin/database/teachers?accountStatus=NO_ACCOUNT", {
          cache: "no-store",
        }),
      ]);
      const body = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          msg: body.error ?? "Gagal memuat data administrasi.",
        });
        return;
      }
      setData(body);
      if (mtRes.ok) {
        const mtJson = await mtRes.json();
        setMasterTeachers(mtJson.teachers ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCopyCreds() {
    if (!issuedCreds || !data) return;
    const text = [
      `Akun SIM-Nilai PKL SMK (${data.admin.schoolName})`,
      `Nama: ${issuedCreds.name}`,
      `Peran: ${issuedCreds.role === "ADMIN" ? "Admin Sekolah" : "Guru Pembimbing"}`,
      `Email: ${issuedCreds.email}`,
      `Password: ${issuedCreds.password}`,
      `Link Login: ${window.location.origin}/login`,
    ].join("\n");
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
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2500);
  }

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setModalError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/teachers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const body = await res.json();
      if (!res.ok) {
        setModalError(body.error ?? "Gagal membuat akun baru.");
        return;
      }
      setIssuedCreds({
        name: body.account.name,
        email: body.account.email,
        password: createForm.password,
        role: body.account.role,
      });
      setCreateOpen(false);
      setCreateForm({
        name: "",
        nip: "",
        email: "",
        password: "",
        role: "TEACHER",
      });
      setFeedback({
        type: "ok",
        msg: `Akun ${body.account.name} berhasil dibuat.`,
      });
      await loadData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteAuditLog(logId?: string) {
    setFeedback(null);
    if (logId) {
      setDeletingLogId(logId);
    } else {
      if (
        typeof window !== "undefined" &&
        !window.confirm("Hapus semua Log Audit Sekolah saat ini?")
      ) {
        return;
      }
      setDeletingAllLogs(true);
    }
    try {
      const targetUrl = logId
        ? `/api/admin/audit-logs/${encodeURIComponent(logId)}`
        : "/api/admin/audit-logs?all=1";
      const res = await fetch(targetUrl, { method: "DELETE" });
      const body = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          msg: body.error ?? "Gagal menghapus log audit.",
        });
        return;
      }
      setFeedback({
        type: "ok",
        msg: logId
          ? "1 log audit berhasil dihapus."
          : `${body.deletedCount ?? 0} log audit dibersihkan.`,
      });
      await loadData();
    } finally {
      setDeletingLogId(null);
      setDeletingAllLogs(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setSubmitting(true);
    setModalError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/teachers/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const body = await res.json();
      if (!res.ok) {
        setModalError(body.error ?? "Gagal memperbarui akun.");
        return;
      }
      setEditTarget(null);
      setFeedback({
        type: "ok",
        msg: `Data akun ${body.account.name} diperbarui.`,
      });
      await loadData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setSubmitting(true);
    setModalError(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/teachers/${resetTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: resetPassword }),
      });
      const body = await res.json();
      if (!res.ok) {
        setModalError(body.error ?? "Gagal mereset password.");
        return;
      }
      setIssuedCreds({
        name: resetTarget.name,
        email: resetTarget.email,
        password: resetPassword,
        role: resetTarget.role,
      });
      setResetTarget(null);
      setResetPassword("");
      setFeedback({
        type: "ok",
        msg: `Password ${body.account.name} berhasil direset dan sesi lama dicabut.`,
      });
      await loadData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(acc: AccountRow) {
    const nextActive = !acc.isActive;
    if (
      !window.confirm(
        nextActive
          ? `Aktifkan kembali akun "${acc.name}"?`
          : `Nonaktifkan akun "${acc.name}"? Sesi login yang sedang berjalan akan langsung dicabut.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/teachers/${acc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });
    const body = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", msg: body.error ?? "Gagal mengubah status." });
      return;
    }
    setFeedback({
      type: "ok",
      msg: nextActive
        ? `Akun ${acc.name} diaktifkan kembali.`
        : `Akun ${acc.name} dinonaktifkan.`,
    });
    await loadData();
  }

  async function handleDeleteAccount(acc: AccountRow) {
    if (
      !window.confirm(
        `Hapus permanen akun "${acc.name}" (${acc.email}) beserta seluruh murid binaan (${acc.id}) dan DUDI miliknya?`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/teachers/${acc.id}`, {
      method: "DELETE",
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setFeedback({ type: "err", msg: body.error ?? "Gagal menghapus akun." });
      return;
    }
    setFeedback({ type: "ok", msg: `Akun ${acc.name} dihapus.` });
    await loadData();
  }

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-9 w-72 bg-slate-200 rounded-xl" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-line rounded-2xl" />
          ))}
        </div>
        <div className="h-72 bg-white border border-line rounded-2xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-red-300 bg-red-50 p-6 text-sm text-red-800">
        {feedback?.msg ?? "Tidak dapat memuat panel Admin."}
      </div>
    );
  }

  const filteredAccounts = data.accounts.filter((a) => {
    const q = accountSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      a.email.toLowerCase().includes(q) ||
      a.nip.toLowerCase().includes(q)
    );
  });

  const filteredStudents = data.schoolStudents.filter((s) => {
    if (teacherFilter !== "ALL" && s.ownerTeacher.id !== teacherFilter) {
      return false;
    }
    if (statusFilter === "BK" && !s.hasBelowPassingTp) return false;
    if (statusFilter === "TRS" && !s.isTrsRotation) return false;
    if (statusFilter === "FINAL" && !s.isFinalized) return false;
    return true;
  });

  return (
    <div className="space-y-7">
      {/* Blue -> Teal -> Green Hero Header */}
      <div className="rounded-2xl bg-hero-banner p-6 text-white shadow-md flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-100/90">
            <ShieldCheck className="w-3.5 h-3.5" />
            Admin Sekolah · Akses Penuh · {data.admin.schoolName}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Administrasi Sekolah &amp; Akun Guru
          </h1>
          <p className="text-xs text-emerald-50/90 max-w-2xl">
            Kelola akun Guru Pembimbing, reset password, pantau &amp; buka detail
            nilai seluruh murid lintas jurusan. Semua menu di sidebar kiri kini
            juga menampilkan seluruh data PKL sekolah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/api/admin/export/excel"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Unduh Rekap Sekolah (.xlsx)
          </a>
          <button
            type="button"
            onClick={() => {
              setModalError(null);
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-sky-50 text-brand-950 px-4 py-2.5 text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 text-brand-700" />
            Tambah Akun Guru
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-sky-200/80 card-glass p-5">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Akun Aktif</span>
            <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-brand-950 mt-2 tabular-nums">
            {data.kpi.activeAccounts}
            <span className="text-base font-semibold text-muted">
              /{data.kpi.totalAccounts}
            </span>
          </p>
          <p className="text-xs text-muted mt-1">
            {data.kpi.totalTeachers} Guru · {data.kpi.totalAdmins} Admin
          </p>
        </div>

        <div className="rounded-2xl border border-teal-200/80 card-glass p-5">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Total Murid PKL</span>
            <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-brand-950 mt-2 tabular-nums">
            {data.kpi.totalStudents}
          </p>
          <p className="text-xs text-muted mt-1">
            {data.kpi.totalDudi} mitra DUDI · {data.kpi.totalTrs} rotasi TRS
          </p>
        </div>

        <div
          className={`rounded-2xl border p-5 card-glass ${
            data.kpi.totalBelowPassing > 0
              ? "border-red-300 !bg-red-50/85"
              : "border-emerald-200/80"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold ${
                data.kpi.totalBelowPassing > 0 ? "text-red-800" : "text-muted"
              }`}
            >
              Perlu Tindak Lanjut
            </span>
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                data.kpi.totalBelowPassing > 0
                  ? "bg-red-100 text-red-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p
            className={`text-3xl font-extrabold mt-2 tabular-nums ${
              data.kpi.totalBelowPassing > 0 ? "text-red-800" : "text-emerald-700"
            }`}
          >
            {data.kpi.totalBelowPassing}
          </p>
          <p
            className={`text-xs mt-1 ${
              data.kpi.totalBelowPassing > 0
                ? "text-red-700 font-medium"
                : "text-muted"
            }`}
          >
            Lintas semua guru pembimbing
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 card-glass p-5">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Rapor Terfinalisasi</span>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-100 to-emerald-100 text-brand-900 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-brand-950 mt-2 tabular-nums">
            {data.kpi.totalFinalized}
            <span className="text-base font-semibold text-muted">
              /{data.kpi.totalStudents}
            </span>
          </p>
          <p className="text-xs text-muted mt-1">Terkunci &amp; siap cetak A4</p>
        </div>
      </div>

      {/* One-time Copyable Issued Credentials */}
      {issuedCreds && (
        <div className="rounded-2xl border border-brand-700/30 bg-brand-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 text-xs">
            <p className="font-extrabold text-brand-950">
              Kredensial Akun Siap Dibagikan — {issuedCreds.name}
            </p>
            <p className="text-brand-900 font-mono">
              Email: <strong>{issuedCreds.email}</strong> · Password:{" "}
              <strong>{issuedCreds.password}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyCreds}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                copiedCreds
                  ? "bg-emerald-700 text-white"
                  : "bg-brand-900 hover:bg-brand-800 text-white"
              }`}
            >
              {copiedCreds ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Salin Kredensial
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setIssuedCreds(null)}
              className="p-1.5 rounded-lg text-muted hover:text-ink"
              aria-label="Tutup banner kredensial"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between ${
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
          onClick={() => setTab("accounts")}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 morph-pill ${
            tab === "accounts"
              ? "bg-brand-gradient text-white"
              : "text-muted hover:bg-white hover:text-brand-950"
          }`}
        >
          1. Kelola Akun Guru ({data.accounts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("recap")}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 morph-pill ${
            tab === "recap"
              ? "bg-brand-gradient text-white"
              : "text-muted hover:bg-white hover:text-brand-950"
          }`}
        >
          2. Rekap PKL Lintas Guru ({data.schoolStudents.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("audit")}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 morph-pill ${
            tab === "audit"
              ? "bg-brand-gradient text-white"
              : "text-muted hover:bg-white hover:text-brand-950"
          }`}
        >
          3. Log Audit Sekolah ({data.auditLogs.length})
        </button>
      </div>

      {/* TAB 1: MANAGE TEACHER ACCOUNTS */}
      {tab === "accounts" && (
        <section className="space-y-4">
          <div className="relative flex-1 max-w-lg">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={accountSearch}
              onChange={(e) => setAccountSearch(e.target.value)}
              placeholder="Cari nama, NIP, atau email..."
              className="w-full rounded-xl border border-line bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-700/25 focus:border-brand-700"
            />
          </div>

          <div className="rounded-2xl border border-line bg-white overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-line text-[11px] font-bold uppercase tracking-wider text-muted">
                    <th className="px-4 py-3">Nama &amp; NIP</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Peran</th>
                    <th className="px-4 py-3">Binaan</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredAccounts.map((acc) => {
                    const isSelf = acc.id === data.admin.id;
                    return (
                      <tr key={acc.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-ink">
                              {acc.name}
                            </span>
                            {isSelf && (
                              <span className="rounded bg-brand-50 border border-brand-100 px-1.5 py-0.5 text-[10px] font-bold text-brand-900">
                                Anda
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-muted mt-0.5 tabular-nums">
                            {acc.nip ? `NIP ${acc.nip}` : "NIP belum diisi"}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-ink">
                          {acc.email}
                        </td>
                        <td className="px-4 py-3.5">
                          {acc.role === "ADMIN" ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-brand-800/25 bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-950">
                              <ShieldCheck className="w-3 h-3 text-brand-700" />
                              Administrator
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              Guru Pembimbing
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted tabular-nums">
                          {acc.role === "ADMIN" ? (
                            <span className="text-[11px] italic text-muted">
                              Administrator (bukan pembimbing)
                            </span>
                          ) : (
                            <>
                              {acc._count.students} murid ·{" "}
                              {acc._count.dudiPartners} DUDI ·{" "}
                              {acc._count.learningObjectives} TP
                            </>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {acc.isActive ? (
                            <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                              Aktif
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                              Nonaktif
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setModalError(null);
                                setEditTarget(acc);
                                setEditForm({
                                  name: acc.name,
                                  nip: acc.nip,
                                  email: acc.email,
                                  role: acc.role,
                                });
                              }}
                              className="rounded-lg border border-line bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-ink inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setModalError(null);
                                setResetTarget(acc);
                                setResetPassword("");
                              }}
                              className="rounded-lg border border-line bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-ink inline-flex items-center gap-1"
                              title="Reset password"
                            >
                              <KeyRound className="w-3 h-3" />
                              Reset
                            </button>
                            {!isSelf && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleToggleActive(acc)}
                                  className={`rounded-lg border px-2 py-1.5 text-xs font-semibold inline-flex items-center gap-1 ${
                                    acc.isActive
                                      ? "border-line bg-white hover:bg-amber-50 text-amber-800"
                                      : "border-emerald-300 bg-emerald-50 text-emerald-800"
                                  }`}
                                  title={
                                    acc.isActive
                                      ? "Nonaktifkan akun"
                                      : "Aktifkan akun"
                                  }
                                >
                                  {acc.isActive ? (
                                    <UserX className="w-3.5 h-3.5" />
                                  ) : (
                                    <UserCheck className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAccount(acc)}
                                  className="rounded-lg border border-line bg-white hover:bg-red-50 hover:border-red-300 text-muted hover:text-red-700 p-1.5"
                                  title="Hapus akun permanen"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: SCHOOL-WIDE STUDENT RECAP */}
      {tab === "recap" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={teacherFilter}
              onChange={(e) => setTeacherFilter(e.target.value)}
              className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="ALL">Semua Guru Pembimbing</option>
              {data.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a._count.students} murid)
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { key: "ALL", label: "Semua" },
                  { key: "BK", label: "Perlu Tindak Lanjut" },
                  { key: "TRS", label: "Rotasi TRS" },
                  { key: "FINAL", label: "Final" },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    statusFilter === f.key
                      ? "bg-brand-900 text-white"
                      : "bg-white border border-line text-muted hover:text-ink"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-white overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-line text-[11px] font-bold uppercase tracking-wider text-muted">
                    <th className="px-4 py-3">Murid &amp; Penempatan</th>
                    <th className="px-4 py-3">Guru Pembimbing</th>
                    <th className="px-4 py-3 w-36">Progres DUDI / Guru</th>
                    <th className="px-4 py-3 text-center">Nilai Akhir</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-10 text-center text-xs text-muted"
                      >
                        Tidak ada murid yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s) => (
                      <tr key={s.student.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-ink">
                              {s.student.name}
                            </span>
                            {s.isTrsRotation && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-brand-100 text-brand-900 px-1.5 py-0.5 text-[10px] font-bold">
                                <Repeat2 className="w-3 h-3" />
                                TRS · {s.placements.length} DUDI
                              </span>
                            )}
                            {s.isFinalized && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 text-emerald-900 px-1.5 py-0.5 text-[10px] font-bold">
                                <Lock className="w-2.5 h-2.5" />
                                Final
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted mt-0.5">
                            <span className="font-mono">{s.student.nis}</span> ·{" "}
                            {s.student.className} · {s.student.concentration}
                          </p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {s.placements.map((p) => (
                              <span
                                key={p.id}
                                className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-700"
                              >
                                {s.isTrsRotation ? `R${p.rotationOrder}: ` : ""}
                                {p.dudiName}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs">
                          <p className="font-semibold text-ink">
                            {s.ownerTeacher.name}
                          </p>
                          <p className="font-mono text-[11px] text-muted">
                            {s.ownerTeacher.email}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs space-y-1.5 tabular-nums">
                          <div>
                            <div className="flex justify-between text-[11px]">
                              <span className="text-muted">DUDI</span>
                              <span className="font-mono font-semibold">
                                {s.progress.instructorPercent}%
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden mt-0.5">
                              <div
                                className="h-full bg-cyan-700 rounded-full"
                                style={{
                                  width: `${s.progress.instructorPercent}%`,
                                }}
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[11px]">
                              <span className="text-muted">Guru</span>
                              <span className="font-mono font-semibold">
                                {s.progress.teacherPercent}%
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden mt-0.5">
                              <div
                                className="h-full bg-brand-700 rounded-full"
                                style={{
                                  width: `${s.progress.teacherPercent}%`,
                                }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-top text-center">
                          <span
                            className={`text-lg font-extrabold font-mono tabular-nums ${
                              s.finalEvaluation?.needsFollowUp
                                ? "text-red-700"
                                : "text-brand-950"
                            }`}
                          >
                            {formatScoreDisplay(
                              s.finalScore,
                              s.config.roundingMode
                            )}
                          </span>
                          {s.finalScore !== null && !s.isComplete && (
                            <span className="block text-[9.5px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded px-1 mt-0.5">
                              Sementara ({s.progress.overallAssessed}/
                              {s.progress.overallTotal})
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top space-y-1">
                          <div>
                            <StatusBadge
                              predicate={s.finalEvaluation?.predicate}
                              needsFollowUp={s.finalEvaluation?.needsFollowUp}
                              severity={s.finalEvaluation?.severity}
                              compact
                            />
                          </div>
                          {s.hasBelowPassingTp && <FollowUpAlertBadge compact />}
                        </td>
                        <td className="px-4 py-3.5 align-top text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/dashboard/students/${s.student.id}`}
                              className="rounded-lg border border-line bg-white hover:bg-sky-50 hover:border-sky-300 px-2.5 py-1.5 text-xs font-semibold text-ink whitespace-nowrap"
                            >
                              Detail
                            </Link>
                            <a
                              href={`/api/reports/${s.student.id}/export-word`}
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap"
                              title="Unduh Word (.doc) Arial Narrow 12pt"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                              .doc
                            </a>
                            <Link
                              href={`/reports/${s.student.id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-gradient text-white px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              PDF
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: SCHOOL AUDIT LOG */}
      {tab === "audit" && (
        <section className="rounded-2xl border border-line bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-brand-700" />
              <h2 className="text-sm font-extrabold text-ink">
                Aktivitas Terbaru Lintas Sekolah (Maks. 50 Log · Auto-Prune)
              </h2>
            </div>
            {data.auditLogs.length > 0 && (
              <button
                type="button"
                disabled={deletingAllLogs}
                onClick={() => handleDeleteAuditLog()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-1.5 text-xs font-bold text-red-800 transition-colors disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deletingAllLogs
                  ? "Menghapus..."
                  : `Hapus Semua (${data.auditLogs.length})`}
              </button>
            )}
          </div>
          {data.auditLogs.length === 0 ? (
            <p className="text-xs text-muted italic">
              Belum ada aktivitas tercatat.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 border border-line rounded-xl overflow-hidden">
              {data.auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="px-4 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/50"
                >
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        log.actorRole === "ADMIN"
                          ? "bg-sky-100 text-sky-900"
                          : log.actorRole === "INSTRUCTOR"
                            ? "bg-teal-100 text-teal-900"
                            : "bg-emerald-100 text-emerald-900"
                      }`}
                    >
                      {log.actorRole === "ADMIN"
                        ? "Admin"
                        : log.actorRole === "INSTRUCTOR"
                          ? "DUDI"
                          : "Guru"}
                    </span>
                    <span className="font-semibold text-ink">
                      {log.actorLabel}
                    </span>
                    <span className="text-muted">— {log.summary}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <span className="font-mono text-[10px] text-muted tabular-nums">
                      {formatDateTimeShortId(log.createdAt)}
                    </span>
                    <button
                      type="button"
                      disabled={deletingLogId === log.id}
                      onClick={() => handleDeleteAuditLog(log.id)}
                      title="Hapus log ini"
                      aria-label={`Hapus log ${log.id}`}
                      className="p-1.5 rounded-lg text-muted hover:text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* MODAL: CREATE ACCOUNT */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-brand-950">
                Buat Akun Guru / Admin Baru
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 text-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateAccount} className="space-y-3.5">
              {modalError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                  {modalError}
                </div>
              )}
              {masterTeachers.length > 0 && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5 space-y-1">
                  <label className="block text-[11px] font-bold text-brand-950">
                    Ambil Cepat dari Database Data Guru (Belum Punya Akun)
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const picked = masterTeachers.find((t) => t.id === e.target.value);
                      if (picked) {
                        setCreateForm((prev) => ({
                          ...prev,
                          name: picked.name,
                          nip: picked.nip,
                          email: picked.email,
                        }));
                      }
                    }}
                    className="w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="">-- Pilih guru dari Database Master (opsional) --</option>
                    {masterTeachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.email})
                        {t.department ? ` · ${t.department}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nama Lengkap + Gelar *
                </label>
                <input
                  required
                  value={createForm.name}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, name: e.target.value })
                  }
                  placeholder="Contoh: Siti Aminah, S.Pd."
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">NIP</label>
                  <input
                    value={createForm.nip}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, nip: e.target.value })
                    }
                    placeholder="Opsional"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Peran *
                  </label>
                  <select
                    value={createForm.role}
                    onChange={(e) =>
                      setCreateForm({
                        ...createForm,
                        role: e.target.value as "TEACHER" | "ADMIN",
                      })
                    }
                    className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm"
                  >
                    <option value="TEACHER">Guru Pembimbing</option>
                    <option value="ADMIN">Admin Sekolah</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Email Login *
                </label>
                <input
                  type="email"
                  required
                  value={createForm.email}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, email: e.target.value })
                  }
                  placeholder="nama@smk.sch.id"
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Password Awal (min. 6 karakter) *
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={createForm.password}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, password: e.target.value })
                  }
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
                >
                  {submitting ? "Membuat..." : "Buat Akun"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT ACCOUNT */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-brand-950">
                Edit Data Akun
              </h2>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-1 text-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              {modalError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                  {modalError}
                </div>
              )}
              {masterTeachers.length > 0 && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5 space-y-1">
                  <label className="block text-[11px] font-bold text-brand-950">
                    Ambil Cepat dari Database Data Guru (Belum Punya Akun)
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const picked = masterTeachers.find((t) => t.id === e.target.value);
                      if (picked) {
                        setCreateForm((prev) => ({
                          ...prev,
                          name: picked.name,
                          nip: picked.nip,
                          email: picked.email,
                        }));
                      }
                    }}
                    className="w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="">-- Pilih guru dari Database Master (opsional) --</option>
                    {masterTeachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.email})
                        {t.department ? ` · ${t.department}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nama Lengkap *
                </label>
                <input
                  required
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, name: e.target.value })
                  }
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">NIP</label>
                <input
                  value={editForm.nip}
                  onChange={(e) =>
                    setEditForm({ ...editForm, nip: e.target.value })
                  }
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm({ ...editForm, email: e.target.value })
                  }
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Peran
                </label>
                <select
                  disabled={editTarget.id === data.admin.id}
                  value={editForm.role}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      role: e.target.value as "TEACHER" | "ADMIN",
                    })
                  }
                  className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                >
                  <option value="TEACHER">Guru Pembimbing</option>
                  <option value="ADMIN">Admin Sekolah</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
                >
                  {submitting ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RESET PASSWORD */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-brand-950">
                  Reset Password Akun
                </h2>
                <p className="text-xs text-muted">
                  {resetTarget.name} ({resetTarget.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1 text-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="space-y-3.5">
              {modalError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                  {modalError}
                </div>
              )}
              {masterTeachers.length > 0 && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5 space-y-1">
                  <label className="block text-[11px] font-bold text-brand-950">
                    Ambil Cepat dari Database Data Guru (Belum Punya Akun)
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const picked = masterTeachers.find((t) => t.id === e.target.value);
                      if (picked) {
                        setCreateForm((prev) => ({
                          ...prev,
                          name: picked.name,
                          nip: picked.nip,
                          email: picked.email,
                        }));
                      }
                    }}
                    className="w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="">-- Pilih guru dari Database Master (opsional) --</option>
                    {masterTeachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.email})
                        {t.department ? ` · ${t.department}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Password Baru (min. 6 karakter) *
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  placeholder="Masukkan password sementara baru"
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm font-mono"
                />
                <p className="text-[11px] text-muted mt-1">
                  Sesi login aktif pengguna ini akan langsung dicabut.
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-brand-900 hover:bg-brand-800 text-white px-4 py-2 text-xs font-bold disabled:opacity-60"
                >
                  {submitting ? "Mereset..." : "Reset Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
