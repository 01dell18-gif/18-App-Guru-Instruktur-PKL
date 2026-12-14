"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Building2,
  Check,
  Copy,
  CreditCard,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  Filter,
  Globe,
  GraduationCap,
  KeyRound,
  Lock,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import type { AdminPortalDirectoryPayload } from "@/lib/admin-portals";
import { buildFullPortalUrl, resolveEffectiveOrigin } from "@/lib/portal-url";

export function PortalDirectoryClient({
  isAdmin,
  apiBase,
  reportBase,
  wordApiBase,
}: {
  isAdmin: boolean;
  apiBase: string;
  reportBase: string;
  wordApiBase: string;
}) {
  const [payload, setPayload] = useState<AdminPortalDirectoryPayload | null>(
    null
  );
  const [browserOrigin, setBrowserOrigin] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"students" | "dudis">("students");

  const [teacherId, setTeacherId] = useState("");
  const [className, setClassName] = useState("");
  const [concentration, setConcentration] = useState("");
  const [dudiId, setDudiId] = useState("");
  const [status, setStatus] = useState("ALL");
  const [q, setQ] = useState("");

  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingStudentPinId, setEditingStudentPinId] = useState<string | null>(null);
  const [inlinePinDraft, setInlinePinDraft] = useState("");
  const [savingInlinePin, setSavingInlinePin] = useState(false);

  const [bulkPinOpen, setBulkPinOpen] = useState(false);
  const [bulkPinMode, setBulkPinMode] = useState<"CUSTOM" | "RANDOM">("CUSTOM");
  const [bulkPinValue, setBulkPinValue] = useState("123456");
  const [bulkPinSaving, setBulkPinSaving] = useState(false);
  const [pinNotice, setPinNotice] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const loadPortals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sp = new URLSearchParams();
      if (isAdmin && teacherId) sp.set("teacherId", teacherId);
      if (className) sp.set("className", className);
      if (concentration) sp.set("concentration", concentration);
      if (dudiId) sp.set("dudiId", dudiId);
      if (status && status !== "ALL") sp.set("status", status);
      if (q.trim()) sp.set("q", q.trim());

      const res = await fetch(`${apiBase}?${sp.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ?? "Gagal memuat direktori akun Portal Murid & DUDI."
        );
        return;
      }
      setPayload(data as AdminPortalDirectoryPayload);
    } finally {
      setLoading(false);
    }
  }, [apiBase, isAdmin, teacherId, className, concentration, dudiId, status, q]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setBrowserOrigin(window.location.origin);
    }
    loadPortals();
  }, [loadPortals]);

  const effectiveOrigin = resolveEffectiveOrigin(
    payload?.school.portalBaseUrl,
    browserOrigin
  );
  const muridPortalFullUrl = buildFullPortalUrl(effectiveOrigin, "/murid");

  function resetFilters() {
    setTeacherId("");
    setClassName("");
    setConcentration("");
    setDudiId("");
    setStatus("ALL");
    setQ("");
  }

  function buildQueryString(extra?: Record<string, string>) {
    const sp = new URLSearchParams();
    if (isAdmin && teacherId) sp.set("teacherId", teacherId);
    if (className) sp.set("className", className);
    if (concentration) sp.set("concentration", concentration);
    if (dudiId) sp.set("dudiId", dudiId);
    if (status && status !== "ALL") sp.set("status", status);
    if (q.trim()) sp.set("q", q.trim());
    if (extra) {
      for (const [k, v] of Object.entries(extra)) {
        sp.set(k, v);
      }
    }
    return sp.toString();
  }

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1800);
    } catch {
      // Clipboard fallback ignored
    }
  }

  function toggleReveal(id: string) {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleSaveInlineStudentPin(studentId: string) {
    if (!/^\d{6}$/.test(inlinePinDraft.trim())) {
      setPinNotice({ type: "err", msg: "PIN Portal Murid wajib tepat 6 digit angka." });
      return;
    }
    setSavingInlinePin(true);
    setPinNotice(null);
    try {
      const res = await fetch(`/api/students/${studentId}/portal-pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinCode: inlinePinDraft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinNotice({ type: "err", msg: data.error ?? "Gagal mengubah PIN murid." });
        return;
      }
      setEditingStudentPinId(null);
      setInlinePinDraft("");
      setPinNotice({
        type: "ok",
        msg: `PIN Portal NIS ${data.nis} berhasil diatur ke ${data.portalPin}.`,
      });
      await loadPortals();
    } finally {
      setSavingInlinePin(false);
    }
  }

  async function handleBulkPinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (bulkPinMode === "CUSTOM" && !/^\d{6}$/.test(bulkPinValue.trim())) {
      setPinNotice({ type: "err", msg: "PIN seragam wajib tepat 6 digit angka." });
      return;
    }
    setBulkPinSaving(true);
    setPinNotice(null);
    try {
      const targetIds = students.map((s) => s.id);
      const res = await fetch("/api/students/bulk-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: bulkPinMode,
          ...(bulkPinMode === "CUSTOM" ? { pinCode: bulkPinValue.trim() } : {}),
          ...(targetIds.length > 0 ? { studentIds: targetIds } : {}),
          ...(isAdmin && teacherId ? { teacherId } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinNotice({ type: "err", msg: data.error ?? "Gagal mengatur PIN massal." });
        return;
      }
      setBulkPinOpen(false);
      setPinNotice({ type: "ok", msg: data.message });
      await loadPortals();
    } finally {
      setBulkPinSaving(false);
    }
  }

  if (error) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 flex items-start gap-3 text-red-900">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h1 className="text-sm font-extrabold">Akses Tidak Diizinkan</h1>
            <p className="text-xs">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  const stats = payload?.stats;
  const students = payload?.students ?? [];
  const dudis = payload?.dudis ?? [];
  const scopeParam = activeTab === "students" ? "STUDENTS" : "DUDIS";

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-hero-banner text-white p-6 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100">
            {isAdmin
              ? "Kelola Sekolah · Akses Penuh Admin"
              : "Portal Guru Pembimbing · Khusus Murid & DUDI Bimbingan"}
          </p>
          <h1 className="text-xl sm:text-2xl font-extrabold mt-0.5 flex items-center gap-2">
            <Globe className="w-6 h-6 text-emerald-300 shrink-0" />
            {isAdmin
              ? "Direktori Semua Akun Portal Murid & DUDI"
              : "Akun Portal Murid & DUDI Bimbingan Saya"}
          </h1>
          <p className="text-xs text-sky-100/90 mt-1 max-w-2xl">
            {isAdmin
              ? "Pantau seluruh akun NIS + PIN Portal Murid serta Magic Link + PIN 6-digit Portal Mitra DUDI lintas guru pembimbing, filter sesuai kebutuhan, lalu cetak ke PDF atau Word (.doc)."
              : "Lihat dan salin NIS + PIN Portal Murid serta Magic Link + PIN Mitra DUDI khusus peserta didik bimbingan Anda, lengkap dengan filter dan cetak PDF / Word (.doc)."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href={`${reportBase}?${buildQueryString({
              mode: "table",
              scope: "ALL",
            })}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white text-brand-950 hover:bg-sky-50 px-3.5 py-2 text-xs font-bold shadow-xs"
          >
            <Printer className="w-4 h-4 text-brand-700" />
            Cetak PDF (Semua)
          </Link>
          <Link
            href={`${reportBase}?${buildQueryString({
              mode: "cards",
              scope: scopeParam,
            })}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-3.5 py-2 text-xs font-bold shadow-xs"
          >
            <CreditCard className="w-4 h-4" />
            Cetak Kartu Potong (PDF)
          </Link>
          <a
            href={`${wordApiBase}?${buildQueryString({
              scope: "ALL",
              ...(effectiveOrigin ? { origin: effectiveOrigin } : {}),
            })}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2 text-xs font-bold"
          >
            <FileDown className="w-4 h-4" />
            Unduh Word (.doc)
          </a>
        </div>
      </div>

      {/* KPI Summary Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-muted">
              Portal Murid (Sesuai Filter)
            </p>
            <p className="text-2xl font-extrabold text-brand-950 font-mono mt-1">
              {stats.filteredStudents}{" "}
              <span className="text-xs font-semibold text-muted">
                / {stats.totalStudents} murid
              </span>
            </p>
            <p className="text-[11px] text-emerald-700 font-semibold mt-1">
              {stats.studentsWithPlacement} sudah ditempatkan DUDI
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-muted">
              Aktivitas Tugas &amp; Jurnal
            </p>
            <p className="text-2xl font-extrabold text-brand-950 font-mono mt-1">
              {stats.studentsWithDeliverables}
            </p>
            <p className="text-[11px] text-muted mt-1">
              Murid aktif mengisi tugas/jurnal
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-muted">
              Portal Mitra DUDI
            </p>
            <p className="text-2xl font-extrabold text-brand-950 font-mono mt-1">
              {stats.filteredDudis}{" "}
              <span className="text-xs font-semibold text-muted">
                / {stats.totalDudis} DUDI
              </span>
            </p>
            <p className="text-[11px] text-sky-800 font-semibold mt-1">
              {stats.dudisWithStudents} memiliki murid aktif
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase text-muted">
              Keamanan Akses PIN DUDI
            </p>
            <p className="text-2xl font-extrabold text-brand-950 font-mono mt-1">
              {stats.dudisLocked}
            </p>
            <p className="text-[11px] text-muted mt-1">
              Mitra DUDI sedang terkunci sementara
            </p>
          </div>
        </div>
      )}

      {/* Multi-Filter Card */}
      <div className="rounded-2xl border border-line bg-white p-4 sm:p-5 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-brand-950">
            <Filter className="w-4 h-4 text-brand-700" />
            <span>Filter Akun Portal Murid &amp; Mitra DUDI</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`${reportBase}?${buildQueryString({
                mode: "table",
                scope: scopeParam,
              })}`}
              className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 hover:bg-brand-100 px-2.5 py-1 text-[11px] font-bold text-brand-900"
            >
              <Printer className="w-3 h-3" />
              Cetak PDF Tab Ini ({activeTab === "students" ? students.length : dudis.length})
            </Link>
            <a
              href={`${wordApiBase}?${buildQueryString({
                scope: scopeParam,
                ...(effectiveOrigin ? { origin: effectiveOrigin } : {}),
              })}`}
              className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-900"
            >
              <FileDown className="w-3 h-3" />
              Unduh .doc Tab Ini
            </a>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-canvas hover:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-muted"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Filter
            </button>
          </div>
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            isAdmin ? "lg:grid-cols-6" : "lg:grid-cols-5"
          } gap-2.5`}
        >
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama, NIS, PIN, DUDI, instruktur, atau link..."
              className="w-full rounded-xl pl-8 pr-3 py-2 text-xs"
            />
          </div>
          {isAdmin && (
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="rounded-xl px-3 py-2 text-xs"
            >
              <option value="">Semua Guru Pembimbing</option>
              {payload?.filterOptions.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
          <select
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            className="rounded-xl px-3 py-2 text-xs"
          >
            <option value="">Semua Kelas</option>
            {payload?.filterOptions.classes.map((c) => (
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
            {payload?.filterOptions.concentrations.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={dudiId}
            onChange={(e) => setDudiId(e.target.value)}
            className="rounded-xl px-3 py-2 text-xs"
          >
            <option value="">Semua Mitra DUDI</option>
            {payload?.filterOptions.dudis.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-semibold text-muted">Status:</span>
          {[
            { id: "ALL", label: "Semua Status" },
            { id: "ACTIVE", label: "Sudah Ada Penempatan / Murid" },
            { id: "BELUM_DITEMPATKAN", label: "Belum Ada Penempatan / Murid" },
            { id: "WITH_ACTIVITY", label: "Sudah Ada Tugas / Nilai" },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStatus(s.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                status === s.id
                  ? "bg-brand-900 text-white border-brand-900"
                  : "bg-canvas text-muted border-line hover:text-ink"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Portal Tabs & Quick Bulk PIN */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("students")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition-all ${
              activeTab === "students"
                ? "bg-brand-gradient text-white border-transparent shadow-sm"
                : "bg-white text-muted border-line hover:text-brand-950"
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Akun Portal Murid ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("dudis")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition-all ${
              activeTab === "dudis"
                ? "bg-brand-gradient text-white border-transparent shadow-sm"
                : "bg-white text-muted border-line hover:text-brand-950"
            }`}
          >
            <Building2 className="w-4 h-4" />
            Akun Portal Mitra DUDI ({dudis.length})
          </button>
        </div>

        {activeTab === "students" && students.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setPinNotice(null);
              setBulkPinOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-950 px-3.5 py-2 text-xs font-bold shadow-2xs"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Samakan / Atur PIN ({students.length} Murid)
          </button>
        )}
      </div>

      {pinNotice && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 ${
            pinNotice.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-red-50 border-red-200 text-red-900"
          }`}
        >
          <span>{pinNotice.msg}</span>
          <button type="button" onClick={() => setPinNotice(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {loading && !payload ? (
        <div className="rounded-2xl border border-line bg-white p-8 text-center text-xs text-muted">
          Memuat direktori akun Portal Murid &amp; Mitra DUDI...
        </div>
      ) : activeTab === "students" ? (
        <div className="rounded-2xl border border-line bg-white overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-line text-[11px] font-bold uppercase text-muted">
                  <th className="px-3.5 py-3 w-12 text-center">No</th>
                  <th className="px-3.5 py-3">Murid &amp; NIS</th>
                  <th className="px-3.5 py-3">Kelas &amp; Konsentrasi</th>
                  {isAdmin && <th className="px-3.5 py-3">Guru Pembimbing</th>}
                  <th className="px-3.5 py-3">Penempatan DUDI (TRS)</th>
                  <th className="px-3.5 py-3">PIN Portal (/murid)</th>
                  <th className="px-3.5 py-3 text-center">Aktivitas</th>
                  <th className="px-3.5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {students.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAdmin ? 8 : 7}
                      className="px-4 py-10 text-center text-muted italic"
                    >
                      Tidak ada akun Portal Murid yang cocok dengan filter ini.
                    </td>
                  </tr>
                ) : (
                  students.map((s, idx) => {
                    const shown = Boolean(revealedIds[`st:${s.id}`]);
                    return (
                      <tr key={s.id} className="hover:bg-sky-50/40">
                        <td className="px-3.5 py-3 text-center text-muted font-mono">
                          {idx + 1}
                        </td>
                        <td className="px-3.5 py-3">
                          <p className="font-bold text-brand-950">{s.name}</p>
                          <p className="font-mono text-[11px] text-muted">
                            NIS: {s.nis}
                          </p>
                        </td>
                        <td className="px-3.5 py-3">
                          <span className="inline-block rounded bg-sky-50 border border-sky-200 px-1.5 py-0.5 text-[10px] font-bold text-sky-900">
                            {s.className}
                          </span>
                          <p className="text-[11px] text-muted mt-0.5">
                            {s.concentration}
                          </p>
                        </td>
                        {isAdmin && (
                          <td className="px-3.5 py-3">
                            <p className="font-semibold text-ink">
                              {s.teacherName}
                            </p>
                            <p className="text-[10px] text-muted">
                              {s.teacherEmail}
                            </p>
                          </td>
                        )}
                        <td className="px-3.5 py-3 text-[11px]">
                          {s.placementsCount === 0 ? (
                            <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                              Belum Ditempatkan
                            </span>
                          ) : (
                            <span className="text-ink font-medium">
                              {s.rotationSummary}
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-3">
                          {editingStudentPinId === s.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={inlinePinDraft}
                                onChange={(e) =>
                                  setInlinePinDraft(
                                    e.target.value.replace(/\D/g, "").slice(0, 6)
                                  )
                                }
                                placeholder="6 digit"
                                className="w-20 rounded-lg border border-sky-400 bg-white px-2 py-1 text-xs font-mono tracking-wider"
                              />
                              <button
                                type="button"
                                disabled={
                                  savingInlinePin || inlinePinDraft.trim().length !== 6
                                }
                                onClick={() => handleSaveInlineStudentPin(s.id)}
                                className="rounded-lg bg-brand-900 text-white px-2 py-1 text-[10px] font-bold disabled:opacity-50"
                              >
                                Simpan
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStudentPinId(null);
                                  setInlinePinDraft("");
                                }}
                                className="p-1 rounded text-muted hover:text-ink"
                                title="Batal"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <code className="rounded-lg bg-slate-100 border border-line px-2 py-1 font-mono font-bold text-brand-950 tracking-wider">
                                {shown ? s.portalPin || "—" : "••••••"}
                              </code>
                              <button
                                type="button"
                                onClick={() => toggleReveal(`st:${s.id}`)}
                                className="p-1 rounded hover:bg-slate-100 text-muted"
                                title={shown ? "Sembunyikan PIN" : "Tampilkan PIN"}
                              >
                                {shown ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStudentPinId(s.id);
                                  setInlinePinDraft(s.portalPin || "");
                                }}
                                className="p-1 rounded hover:bg-sky-50 text-sky-800"
                                title="Ubah PIN Murid ini"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(
                                    `st:${s.id}`,
                                    `Portal Murid PKL\nURL: ${muridPortalFullUrl}\nNIS: ${s.nis}\nPIN: ${s.portalPin}`
                                  )
                                }
                                className="p-1 rounded hover:bg-slate-100 text-muted"
                                title="Salin NIS + PIN Murid"
                              >
                                {copiedId === `st:${s.id}` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="px-3.5 py-3 text-center">
                          <p className="font-bold text-ink">
                            {s.submissionCount} Tugas
                          </p>
                          <p className="text-[10px] text-muted">
                            {s.logbookCount} Jurnal
                          </p>
                        </td>
                        <td className="px-3.5 py-3 text-right space-x-1 whitespace-nowrap">
                          <Link
                            href={`/dashboard/students/${s.id}`}
                            className="inline-flex items-center rounded-lg border border-line bg-white hover:bg-canvas px-2 py-1 text-[11px] font-semibold text-ink"
                          >
                            Detail
                          </Link>
                          <Link
                            href={`/reports/student-portfolio/${s.id}`}
                            className="inline-flex items-center rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 px-2 py-1 text-[11px] font-bold text-sky-900"
                          >
                            PDF Tugas
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-white overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-line text-[11px] font-bold uppercase text-muted">
                  <th className="px-3.5 py-3 w-12 text-center">No</th>
                  <th className="px-3.5 py-3">Mitra DUDI &amp; Konsentrasi</th>
                  <th className="px-3.5 py-3">Instruktur DUDI</th>
                  {isAdmin && <th className="px-3.5 py-3">Guru Pembimbing</th>}
                  <th className="px-3.5 py-3">Magic Link Portal DUDI</th>
                  <th className="px-3.5 py-3">PIN 6-Digit</th>
                  <th className="px-3.5 py-3 text-center">Progres</th>
                  <th className="px-3.5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {dudis.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAdmin ? 8 : 7}
                      className="px-4 py-10 text-center text-muted italic"
                    >
                      Tidak ada akun Portal Mitra DUDI yang cocok dengan filter ini.
                    </td>
                  </tr>
                ) : (
                  dudis.map((d, idx) => {
                    const shown = Boolean(revealedIds[`dd:${d.id}`]);
                    const isLocked = Boolean(
                      d.pinLockedUntil &&
                        new Date(d.pinLockedUntil).getTime() > Date.now()
                    );
                    const fullDudiLink = buildFullPortalUrl(
                      effectiveOrigin,
                      d.portalPath
                    );
                    return (
                      <tr key={d.id} className="hover:bg-sky-50/40">
                        <td className="px-3.5 py-3 text-center text-muted font-mono">
                          {idx + 1}
                        </td>
                        <td className="px-3.5 py-3">
                          <p className="font-bold text-brand-950">{d.name}</p>
                          <p className="text-[11px] text-muted">
                            {d.concentration}
                          </p>
                        </td>
                        <td className="px-3.5 py-3">
                          <p className="font-semibold text-ink">
                            {d.instructorName}
                          </p>
                          {d.instructorContact && (
                            <p className="text-[10px] text-muted">
                              {d.instructorContact}
                            </p>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="px-3.5 py-3">
                            <p className="font-semibold text-ink">
                              {d.teacherName}
                            </p>
                            <p className="text-[10px] text-muted">
                              {d.teacherEmail}
                            </p>
                          </td>
                        )}
                        <td className="px-3.5 py-3">
                          <div className="flex items-center gap-1.5">
                            <code
                              className="text-[11px] font-mono text-sky-900 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded max-w-[230px] truncate"
                              title={fullDudiLink}
                            >
                              {fullDudiLink}
                            </code>
                            <a
                              href={d.portalPath}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 rounded hover:bg-slate-100 text-sky-700"
                              title="Buka Portal DUDI"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(`ddlink:${d.id}`, fullDudiLink)
                              }
                              className="p-1 rounded hover:bg-slate-100 text-muted"
                              title="Salin Magic Link"
                            >
                              {copiedId === `ddlink:${d.id}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="px-3.5 py-3">
                          <div className="flex items-center gap-1.5">
                            <code className="rounded-lg bg-slate-100 border border-line px-2 py-1 font-mono font-bold text-brand-950 tracking-wider">
                              {shown ? d.accessPin || "—" : "••••••"}
                            </code>
                            <button
                              type="button"
                              onClick={() => toggleReveal(`dd:${d.id}`)}
                              className="p-1 rounded hover:bg-slate-100 text-muted"
                              title={shown ? "Sembunyikan PIN" : "Tampilkan PIN"}
                            >
                              {shown ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(
                                  `dd:${d.id}`,
                                  `Portal Penilaian DUDI - ${d.name}\nLink: ${fullDudiLink}\nPIN: ${d.accessPin}`
                                )
                              }
                              className="p-1 rounded hover:bg-slate-100 text-muted"
                              title="Salin Link + PIN DUDI"
                            >
                              {copiedId === `dd:${d.id}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {isLocked && (
                              <span
                                className="text-red-700"
                                title="PIN sedang terkunci sementara akibat salah input"
                              >
                                <Lock className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 text-center">
                          <p className="font-bold text-ink">
                            {d.studentCount} Murid
                          </p>
                          <p className="text-[10px] text-muted">
                            {d.objectiveCount} TP · {d.assessmentCount} Nilai
                          </p>
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          <Link
                            href={`/reports/dudi-rubric/${d.id}`}
                            className="inline-flex items-center rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-900"
                          >
                            Rubrik PDF
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {bulkPinOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-md w-full overflow-hidden shadow-2xl">
            <div className="h-1.5 w-full bg-accent-strip" />
            <form onSubmit={handleBulkPinSubmit} className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-brand-950 flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-brand-700" />
                    Samakan / Atur PIN Portal Murid
                  </h2>
                  <p className="text-[11px] text-muted mt-0.5">
                    Berlaku untuk {students.length} murid pada filter aktif saat ini.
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

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBulkPinMode("CUSTOM")}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold ${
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
                  className={`rounded-xl border px-3 py-2 text-xs font-bold ${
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
                    Murid masuk memakai <strong>NIS masing-masing</strong> + PIN awal ini, dan dapat mengganti PIN pribadinya sendiri di menu <strong>6. Profil &amp; TTD</strong> Portal Murid.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-muted bg-canvas border border-line rounded-xl p-3">
                  Setiap murid pada filter ini akan diberi PIN 6-digit acak yang berbeda.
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
                    : `Terapkan ke ${students.length} Murid`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
