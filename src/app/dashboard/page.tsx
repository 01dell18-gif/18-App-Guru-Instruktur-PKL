"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  FileSpreadsheet,
  MessageCircle,
  Printer,
  RefreshCw,
  Repeat2,
  Users,
  ClipboardCheck,
  Award,
} from "lucide-react";
import type { StudentConsolidation } from "@/lib/consolidation";
import { formatScoreDisplay, type ScoringConfig } from "@/lib/scoring";
import { buildWhatsAppHref, buildWhatsAppMessage } from "@/lib/format";
import { FollowUpAlertBadge, StatusBadge } from "@/components/StatusBadge";

interface DudiSummary {
  id: string;
  name: string;
  instructorName: string;
  instructorContact: string;
  concentration: string;
  accessToken: string;
  pinCode: string;
  pinLockedUntil: string | null;
  teacher?: { id: string; name: string; schoolName: string };
  _count: {
    placements: number;
    learningObjectives: number;
  };
}

interface TeacherOption {
  id: string;
  name: string;
  role: "ADMIN" | "TEACHER";
  isActive: boolean;
}

interface DashboardPayload {
  teacher: {
    id: string;
    name: string;
    role: "ADMIN" | "TEACHER";
    schoolName: string;
  };
  isAdminScope?: boolean;
  teacherOptions?: TeacherOption[];
  config: ScoringConfig & { academicYear: string; cityName: string };
  kpi: {
    totalStudents: number;
    trsStudents: number;
    totalDudi: number;
    totalRubrics: number;
    belowPassingCount: number;
    finalizedCount: number;
    avgCompletion: number;
  };
  students: StudentConsolidation[];
  belowPassingStudents: StudentConsolidation[];
  dudiPartners: DudiSummary[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [teacherFilter, setTeacherFilter] = useState("ALL");

  const loadData = useCallback(async (selectedTeacherId?: string) => {
    const scope = selectedTeacherId ?? teacherFilter;
    setLoading(true);
    setError(null);
    try {
      const qs =
        scope && scope !== "ALL"
          ? `?teacherId=${encodeURIComponent(scope)}`
          : "";
      const res = await fetch(`/api/dashboard${qs}`, { cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Gagal memuat dashboard.");
      }
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [teacherFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function getMagicUrl(token: string) {
    if (typeof window === "undefined") return `/dudi/${token}`;
    return `${window.location.origin}/dudi/${token}`;
  }

  async function handleCopyShare(dudi: DudiSummary) {
    if (!data) return;
    const msg = buildWhatsAppMessage({
      instructorName: dudi.instructorName,
      dudiName: dudi.name,
      schoolName: dudi.teacher?.schoolName || data.teacher.schoolName,
      teacherName: dudi.teacher?.name || data.teacher.name,
      magicUrl: getMagicUrl(dudi.accessToken),
      pinCode: dudi.pinCode,
    });
    try {
      await navigator.clipboard.writeText(msg);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = msg;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedId(dudi.id);
    setTimeout(() => setCopiedId((prev) => (prev === dudi.id ? null : prev)), 2500);
  }

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 bg-slate-200 rounded-lg" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-line rounded-xl" />
          ))}
        </div>
        <div className="h-64 bg-white border border-line rounded-xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-6 text-sm text-red-800 space-y-3">
        <p className="font-bold">Gagal memuat Dashboard</p>
        <p>{error}</p>
        <button
          type="button"
          onClick={() => loadData()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 text-white px-3.5 py-2 text-xs font-semibold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Muat Ulang
        </button>
      </div>
    );
  }

  const { kpi, config, students, belowPassingStudents, dudiPartners } = data;
  const isAdminScope = Boolean(data.isAdminScope);
  const teacherOptions = data.teacherOptions ?? [];
  const exportQuery =
    isAdminScope && teacherFilter !== "ALL"
      ? `?teacherId=${encodeURIComponent(teacherFilter)}`
      : "";

  return (
    <div className="space-y-7">
      {/* Blue -> Teal -> Green Hero Header */}
      <div className="rounded-2xl bg-hero-banner p-6 text-white shadow-md flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100/90">
            {isAdminScope ? "Mode Admin · Pantauan Seluruh Sekolah · " : ""}
            Tahun Ajaran {config.academicYear} · {data.teacher.schoolName}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            {isAdminScope
              ? "Dashboard PKL Lintas Guru"
              : "Dashboard Guru Pembimbing PKL"}
          </h1>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="rounded-lg bg-white/15 backdrop-blur-xs border border-white/25 px-2.5 py-0.5 font-mono tabular-nums text-white">
              KKM: {config.minPassingScore}
              {config.followUpThreshold &&
              config.followUpThreshold !== config.minPassingScore
                ? ` · Tindak Lanjut < ${config.followUpThreshold}`
                : ""}
            </span>
            <span className="rounded-lg bg-white/15 backdrop-blur-xs border border-white/25 px-2.5 py-0.5 text-sky-50">
              Predikat:{" "}
              <strong className="text-white">
                {config.predicateMode === "PREDIKAT_4_LEVEL"
                  ? "4 Level (SB/B/C/PB)"
                  : "Kompeten / Belum Kompeten"}
              </strong>
            </span>
            <span className="rounded-lg bg-white/15 backdrop-blur-xs border border-white/25 px-2.5 py-0.5 text-emerald-50">
              Agregasi:{" "}
              <strong className="text-white">
                {config.aggregationMode === "WEIGHTED"
                  ? "Pembobotan (Hal. 222)"
                  : "Rerata Sederhana"}
              </strong>
            </span>
            <Link
              href="/dashboard/settings"
              className="text-white hover:text-emerald-100 underline font-semibold"
            >
              Ubah
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdminScope && teacherOptions.length > 0 && (
            <select
              value={teacherFilter}
              onChange={(e) => setTeacherFilter(e.target.value)}
              className="rounded-xl border border-white/30 bg-white/95 text-brand-950 px-3 py-2.5 text-xs font-semibold shadow-xs focus:outline-none"
              aria-label="Filter dashboard per Guru Pembimbing"
            >
              <option value="ALL">Semua Guru Pembimbing</option>
              {teacherOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {t.role === "ADMIN" ? " (Admin)" : ""}
                </option>
              ))}
            </select>
          )}
          <a
            href={
              isAdminScope && teacherFilter === "ALL"
                ? "/api/admin/export/excel"
                : `/api/export/excel${exportQuery}`
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-sky-50 text-brand-950 px-3.5 py-2.5 text-xs font-bold transition-colors shadow-sm whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            Unduh Excel (.xlsx)
          </a>
          <a
            href={`/api/export/csv${exportQuery}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            CSV e-Rapor
          </a>
          <button
            type="button"
            onClick={() => loadData()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 hover:bg-white/25 text-white px-2.5 py-2.5 text-xs font-medium"
            title="Segarkan data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-sky-200/80 card-glass p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">
              {isAdminScope && teacherFilter === "ALL"
                ? "Total Murid Sekolah"
                : "Murid Binaan"}
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-brand-950 mt-2 tabular-nums">
            {kpi.totalStudents}
          </p>
          <p className="text-xs text-muted mt-1">
            {kpi.trsStudents} murid rotasi TRS · {kpi.totalDudi} mitra DUDI
          </p>
        </div>

        <div className="rounded-2xl border border-teal-200/80 card-glass p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Rata-rata Progres TP</span>
            <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-brand-950 mt-2 tabular-nums">
            {kpi.avgCompletion}%
          </p>
          <div className="w-full h-2 rounded-full bg-sky-100/80 mt-2.5 overflow-hidden">
            <div
              className="h-full bg-accent-strip rounded-full transition-all"
              style={{ width: `${kpi.avgCompletion}%` }}
            />
          </div>
        </div>

        <div
          className={`rounded-2xl border p-5 card-glass ${
            kpi.belowPassingCount > 0
              ? "border-red-300 !bg-red-50/85"
              : "border-emerald-200/80"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold ${
                kpi.belowPassingCount > 0 ? "text-red-800" : "text-muted"
              }`}
            >
              Belum Kompeten (&lt; {config.minPassingScore})
            </span>
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                kpi.belowPassingCount > 0
                  ? "bg-red-100 text-red-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p
            className={`text-3xl font-extrabold mt-2 tabular-nums ${
              kpi.belowPassingCount > 0 ? "text-red-800" : "text-emerald-700"
            }`}
          >
            {kpi.belowPassingCount}
          </p>
          <p
            className={`text-xs mt-1 ${
              kpi.belowPassingCount > 0 ? "text-red-700 font-medium" : "text-muted"
            }`}
          >
            {kpi.belowPassingCount > 0
              ? "Perlu Tindak Lanjut / Pendampingan"
              : "Semua TP dinilai mencapai KKM"}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 card-glass p-5 relative overflow-hidden">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Rapor Terfinalisasi</span>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-100 to-emerald-100 text-brand-900 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-brand-950 mt-2 tabular-nums">
            {kpi.finalizedCount}
            <span className="text-base font-semibold text-muted">
              /{kpi.totalStudents}
            </span>
          </p>
          <p className="text-xs text-muted mt-1">
            {kpi.totalRubrics} Tujuan Pembelajaran aktif
          </p>
        </div>
      </div>

      {/* Below Passing Alert List */}
      {belowPassingStudents.length > 0 && (
        <section className="rounded-2xl border border-red-300 bg-red-50/75 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-red-900">
              <AlertTriangle className="w-5 h-5 text-red-700 shrink-0" />
              <h2 className="text-sm font-extrabold">
                Peringatan Dini: Murid Berstatus Belum Kompeten / Perlu Pendampingan
              </h2>
            </div>
            <FollowUpAlertBadge />
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            {belowPassingStudents.map((c) => (
              <div
                key={c.student.id}
                className="rounded-lg border border-red-200 bg-white p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-ink">{c.student.name}</p>
                    <p className="text-xs text-muted">
                      {c.student.className} · NIS {c.student.nis}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted">Nilai Akhir</p>
                    <p className="text-lg font-extrabold font-mono text-red-700 tabular-nums leading-none mt-0.5">
                      {formatScoreDisplay(c.finalScore, config.roundingMode)}
                    </p>
                  </div>
                </div>
                <ul className="space-y-1.5 pt-1 border-t border-red-100">
                  {c.belowPassingRows.map((row) => (
                    <li key={row.rowKey} className="text-xs space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-red-900 line-clamp-1">
                          • {row.title}
                        </span>
                        <span className="font-mono font-bold text-red-700 shrink-0 tabular-nums">
                          {formatScoreDisplay(row.averageScore, config.roundingMode)}
                        </span>
                      </div>
                      {row.defaultFollowUp && (
                        <p className="text-[11px] text-muted pl-3">
                          Saran: {row.defaultFollowUp}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="flex items-center gap-2 pt-1">
                  <Link
                    href={`/dashboard/students/${c.student.id}`}
                    className="text-xs font-semibold text-red-800 hover:underline"
                  >
                    Tindak Lanjuti / Nilai Guru →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Student Progress Table */}
      <section className="rounded-2xl border border-line card-glass overflow-hidden">
        <div className="px-5 py-4 border-b border-line bg-soft-gradient flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-ink">
              Progres Penilaian per Murid
            </h2>
            <p className="text-xs text-muted">
              Kolaborasi real-time TP Instruktur DUDI (lintas rotasi TRS) dan TP
              Guru Pembimbing.
            </p>
          </div>
          <Link
            href="/dashboard/students"
            className="text-xs font-semibold text-brand-800 hover:underline"
          >
            Kelola Murid &amp; Rotasi TRS →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-line text-[11px] font-bold uppercase tracking-wider text-muted">
                <th className="px-4 py-3">Murid &amp; Penempatan</th>
                <th className="px-4 py-3 w-40">TP DUDI</th>
                <th className="px-4 py-3 w-40">TP Guru</th>
                <th className="px-4 py-3 text-center">Nilai Akhir</th>
                <th className="px-4 py-3">Status &amp; Predikat</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-muted text-xs">
                    Belum ada murid terdaftar.{" "}
                    <Link
                      href="/dashboard/students"
                      className="text-brand-800 font-semibold underline"
                    >
                      Tambahkan murid pertama
                    </Link>
                    .
                  </td>
                </tr>
              ) : (
                students.map((c) => (
                  <tr
                    key={c.student.id}
                    className={`hover:bg-slate-50/70 transition-colors ${
                      c.hasBelowPassingTp ? "bg-red-50/30" : ""
                    }`}
                  >
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          href={`/dashboard/students/${c.student.id}`}
                          className="font-bold text-ink hover:text-brand-800"
                        >
                          {c.student.name}
                        </Link>
                        {c.isTrsRotation && (
                          <span className="inline-flex items-center gap-1 rounded bg-brand-100 text-brand-900 px-1.5 py-0.5 text-[10px] font-bold">
                            <Repeat2 className="w-3 h-3" />
                            TRS · {c.placements.length} DUDI
                          </span>
                        )}
                        {c.attendance.finalizedAt && (
                          <span className="inline-flex items-center rounded bg-emerald-100 text-emerald-900 px-1.5 py-0.5 text-[10px] font-semibold">
                            Final
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted mt-0.5">
                        <span className="font-mono">{c.student.nis}</span> ·{" "}
                        {c.student.className} · {c.student.concentration}
                        {isAdminScope ? ` · Pembimbing: ${c.teacher.name}` : ""}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {c.placements.length === 0 ? (
                          <span className="text-[11px] text-amber-700 font-medium">
                            Belum ditempatkan di DUDI
                          </span>
                        ) : (
                          c.placements.map((p) => (
                            <span
                              key={p.id}
                              className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-700"
                            >
                              {c.isTrsRotation ? `R${p.rotationOrder}: ` : ""}
                              {p.dudiName}
                            </span>
                          ))
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-mono font-semibold tabular-nums text-ink">
                          {c.progress.instructorPercent}%
                        </span>
                        <span className="text-muted text-[11px] tabular-nums">
                          {c.progress.instructorAssessed}/{c.progress.instructorTotal} TP
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-sky-100 overflow-hidden">
                        <div
                          className="h-full bg-sky-600 rounded-full"
                          style={{ width: `${c.progress.instructorPercent}%` }}
                        />
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-mono font-semibold tabular-nums text-ink">
                          {c.progress.teacherPercent}%
                        </span>
                        <span className="text-muted text-[11px] tabular-nums">
                          {c.progress.teacherAssessed}/{c.progress.teacherTotal} TP
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-emerald-100 overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full"
                          style={{ width: `${c.progress.teacherPercent}%` }}
                        />
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top text-center">
                      <span
                        className={`text-lg font-extrabold font-mono tabular-nums ${
                          c.finalEvaluation?.needsFollowUp
                            ? "text-red-700"
                            : c.finalScore !== null
                              ? "text-brand-950"
                              : "text-slate-400"
                        }`}
                      >
                        {formatScoreDisplay(c.finalScore, config.roundingMode)}
                      </span>
                      {c.finalScore !== null && !c.isComplete && (
                        <span className="block text-[9.5px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded px-1 py-0.2 mt-0.5">
                          Sementara ({c.progress.overallAssessed}/
                          {c.progress.overallTotal})
                        </span>
                      )}
                      <p className="text-[10px] text-muted mt-0.5 tabular-nums">
                        S:{c.attendance.sickDays} I:{c.attendance.permitDays} A:
                        {c.attendance.absentDays}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top space-y-1">
                      <div>
                        <StatusBadge
                          predicate={c.finalEvaluation?.predicate}
                          needsFollowUp={c.finalEvaluation?.needsFollowUp}
                          severity={c.finalEvaluation?.severity}
                          compact
                        />
                      </div>
                      {c.hasBelowPassingTp && (
                        <div>
                          <FollowUpAlertBadge compact />
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/dashboard/students/${c.student.id}`}
                          className="rounded-lg border border-line bg-white hover:bg-brand-50 hover:border-brand-700/40 px-2.5 py-1.5 text-xs font-semibold text-ink transition-colors"
                        >
                          Nilai &amp; Detail
                        </Link>
                        <Link
                          href={`/reports/${c.student.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-brand-gradient text-white px-2.5 py-1.5 text-xs font-semibold shadow-2xs transition-all"
                          title="Pratinjau & Cetak Daftar Nilai Akhir PKL (A4)"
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
      </section>

      {/* Quick Copy Magic Link + PIN per DUDI */}
      <section className="rounded-2xl border border-line card-glass p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-brand-700" />
            <div>
              <h2 className="text-base font-bold text-ink">
                Kirim Cepat Magic Link &amp; PIN ke Instruktur DUDI
              </h2>
              <p className="text-xs text-muted">
                Salin tautan unik + PIN 6-digit untuk dikirim via WhatsApp tanpa
                meminta instruktur membuat akun.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/dudi"
            className="text-xs font-semibold text-brand-800 hover:underline"
          >
            Kelola Semua DUDI →
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {dudiPartners.map((dudi) => {
            const waText = buildWhatsAppMessage({
              instructorName: dudi.instructorName,
              dudiName: dudi.name,
              schoolName: dudi.teacher?.schoolName || data.teacher.schoolName,
              teacherName: dudi.teacher?.name || data.teacher.name,
              magicUrl: getMagicUrl(dudi.accessToken),
              pinCode: dudi.pinCode,
            });
            const isCopied = copiedId === dudi.id;
            const isLocked =
              dudi.pinLockedUntil &&
              new Date(dudi.pinLockedUntil).getTime() > Date.now();

            return (
              <div
                key={dudi.id}
                className="rounded-xl border border-line bg-soft-gradient p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-brand-950 leading-snug">
                      {dudi.name}
                    </h3>
                    {isLocked && (
                      <span className="rounded bg-red-100 text-red-800 px-1.5 py-0.5 text-[10px] font-bold shrink-0">
                        Terkunci
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted">
                    {dudi.instructorName}
                    {isAdminScope && dudi.teacher ? ` · ${dudi.teacher.name}` : ""}
                  </p>
                  <p className="text-[11px] text-muted tabular-nums">
                    {dudi._count.placements} murid ·{" "}
                    {dudi._count.learningObjectives} TP DUDI
                  </p>
                  <div className="rounded-md bg-white border border-line px-2.5 py-1.5 text-[11px] font-mono flex items-center justify-between gap-2 mt-2">
                    <span className="truncate text-muted">
                      /dudi/{dudi.accessToken}
                    </span>
                    <span className="font-bold text-brand-900 shrink-0 bg-brand-50 border border-brand-100 px-1.5 py-0.5 rounded tabular-nums">
                      PIN {dudi.pinCode}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyShare(dudi)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
                      isCopied
                        ? "bg-emerald-600 text-white"
                        : "bg-brand-gradient text-white shadow-2xs"
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Tersalin!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Salin Link + PIN
                      </>
                    )}
                  </button>
                  <a
                    href={buildWhatsAppHref(dudi.instructorContact, waText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-lg border border-emerald-600/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 p-2"
                    title="Kirim via WhatsApp"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                  <Link
                    href={`/dudi/${dudi.accessToken}`}
                    target="_blank"
                    className="inline-flex items-center justify-center rounded-lg border border-line bg-white hover:bg-slate-50 text-ink p-2"
                    title="Buka portal DUDI di tab baru"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
