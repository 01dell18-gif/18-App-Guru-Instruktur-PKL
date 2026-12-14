"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
} from "lucide-react";
import { RoleGuidePanel } from "@/components/RoleGuidePanel";
import { BrandLogo } from "@/components/BrandImages";
import { formatDateId, formatDateShortId, toIsoDateInput } from "@/lib/format";
import { formatScoreDisplay } from "@/lib/scoring";

interface StudentMePayload {
  school: {
    name: string;
    address: string;
    logoUrl: string;
    academicYear: string;
    cityName: string;
  };
  student: {
    id: string;
    nis: string;
    name: string;
    className: string;
    concentration: string;
    programKeahlian: string;
  };
  teacher: {
    name: string;
    nip: string;
  };
  kkm: number;
  roundingMode: "ONE_DECIMAL" | "INTEGER";
  isFinalized: boolean;
  canShowScores: boolean;
  finalScore: number | null;
  finalPredicate: string | null;
  progress: {
    instructorAssessed: number;
    instructorTotal: number;
    teacherAssessed: number;
    teacherTotal: number;
    overallAssessed: number;
    overallTotal: number;
    overallPercent: number;
  };
  placements: Array<{
    id: string;
    dudiId: string;
    dudiName: string;
    dudiAddress: string;
    instructorName: string;
    jobTitle: string;
    startDate: string;
    endDate: string;
    rotationOrder: number;
    status: string;
  }>;
  rows: Array<{
    rowKey: string;
    title: string;
    assessorRole: "INSTRUCTOR" | "TEACHER";
    dudiName: string | null;
    rotationOrder: number | null;
    indicatorCount: number;
    tasksCount: number;
    averageScore: number | null;
    predicate: string | null;
    finalDescription: string;
  }>;
  attendance: {
    sickDays: number;
    permitDays: number;
    absentDays: number;
    teacherFinalNote: string;
    instructorFinalNote: string;
  };
  modules: Array<{
    id: string;
    title: string;
    dudiName: string;
    concentration: string;
    duration: string;
    updatedAt: string;
    content: {
      posisiKerja?: string;
      kesiapanMurid?: string;
      karakteristikMateri?: string;
      deskripsiPelaksanaan?: string;
      jobSheet?: {
        namaPekerjaan: string;
        estimasiDurasi: string;
        ketentuanK3lh: string[];
        langkahKerja: Array<{ title: string; instruction: string }>;
      };
      asesmenMandiri: Array<{ category?: string; statement: string }>;
      jurnalRefleksi: string[];
      rencanaEnamBulan?: Array<{
        bulanKe: string;
        fokusTahap: string;
        keterkaitanTp?: string;
        kegiatanUtama: string;
        targetBukti?: string;
      }>;
    } | null;
  }>;
  logbooks: Array<{
    id: string;
    activityDate: string;
    title: string;
    description: string;
    reflection: string | null;
  }>;
}

export default function StudentPortalPage() {
  const [checking, setChecking] = useState(true);
  const [me, setMe] = useState<StudentMePayload | null>(null);

  const [nis, setNis] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submittingLogin, setSubmittingLogin] = useState(false);

  const [tab, setTab] = useState<"overview" | "scores" | "modules" | "logbook">(
    "overview"
  );
  const [logForm, setLogForm] = useState({
    activityDate: toIsoDateInput(new Date()),
    title: "",
    description: "",
    reflection: "",
  });
  const [savingLog, setSavingLog] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  const loadSession = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/student-portal/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as StudentMePayload;
        setMe(data);
      } else {
        setMe(null);
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setSubmittingLogin(true);
    try {
      const res = await fetch("/api/student-portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nis: nis.trim(), pin: pin.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error ?? "Gagal masuk Portal Murid.");
        return;
      }
      setPin("");
      await loadSession();
    } finally {
      setSubmittingLogin(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/student-portal/logout", { method: "POST" });
    setMe(null);
  }

  async function handleAddLogbook(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSavingLog(true);
    try {
      const res = await fetch("/api/student-portal/logbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activityDate: logForm.activityDate,
          title: logForm.title,
          description: logForm.description,
          reflection: logForm.reflection,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          msg: data.error ?? "Gagal menambahkan entri jurnal.",
        });
        return;
      }
      setLogForm((prev) => ({
        ...prev,
        title: "",
        description: "",
        reflection: "",
      }));
      setFeedback({
        type: "ok",
        msg: "Jurnal kegiatan harian berhasil disimpan dan langsung terlihat oleh Guru Pembimbing.",
      });
      await loadSession();
    } finally {
      setSavingLog(false);
    }
  }

  async function handleDeleteLogbook(id: string) {
    const res = await fetch(`/api/student-portal/logbook/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadSession();
    }
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-app-gradient flex items-center justify-center p-6">
        <div className="rounded-2xl border border-line bg-white px-6 py-4 text-xs font-semibold text-muted shadow-sm">
          Memeriksa sesi Portal Murid...
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="min-h-screen bg-dot-subtle flex flex-col justify-center px-4 py-12">
        <div className="max-w-md w-full mx-auto space-y-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Beranda
          </Link>

          <div className="rounded-2xl border border-line card-glass overflow-hidden shadow-lg">
            <div className="h-1.5 w-full bg-accent-strip" />
            <div className="p-7 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-brand-gradient text-white flex items-center justify-center shadow-sm">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-lg font-extrabold text-brand-950 leading-tight">
                    Portal Murid PKL
                  </h1>
                  <p className="text-xs text-muted">
                    Pantau DUDI, Modul Ajar, Jurnal &amp; Capaian PKL
                  </p>
                </div>
              </div>

              {loginError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Nomor Induk Siswa (NIS) *
                  </label>
                  <input
                    required
                    value={nis}
                    onChange={(e) => setNis(e.target.value)}
                    placeholder="Contoh: 13769"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    PIN Akses 6-Digit *
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type={showPin ? "text" : "password"}
                      inputMode="numeric"
                      maxLength={6}
                      pattern="\d{6}"
                      value={pin}
                      onChange={(e) =>
                        setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="6 digit angka"
                      className="w-full rounded-xl pl-10 pr-11 py-2.5 text-sm font-mono tracking-widest"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-muted hover:text-brand-950"
                      aria-label={showPin ? "Sembunyikan PIN" : "Tampilkan PIN"}
                    >
                      {showPin ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingLogin || pin.length !== 6}
                  className="w-full rounded-xl bg-brand-gradient text-white py-2.5 text-sm font-bold shadow-sm disabled:opacity-60"
                >
                  {submittingLogin ? "Memverifikasi..." : "Masuk Portal Murid"}
                </button>
              </form>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-700" />
                <span>Minta PIN 6-digit ke Guru Pembimbing PKL Anda</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-gradient pb-12">
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-line shadow-2xs">
        <div className="h-[3px] w-full bg-accent-strip" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo
              logoUrl={me.school.logoUrl}
              alt={me.school.name}
              sizeClass="w-9 h-9"
              iconClass="w-4 h-4"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-brand-700 truncate">
                Portal Murid PKL · {me.school.name}
              </p>
              <h1 className="text-base font-extrabold text-brand-950 truncate">
                {me.student.name}{" "}
                <span className="font-mono text-xs font-semibold text-muted">
                  (NIS {me.student.nis} · {me.student.className})
                </span>
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-ink shrink-0"
          >
            <LogOut className="w-3.5 h-3.5 text-muted" />
            Keluar
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 space-y-5">
        <RoleGuidePanel role="STUDENT" compact defaultCollapsed />

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 bg-white/85 p-1.5 rounded-2xl border border-line w-fit">
          {[
            { id: "overview" as const, label: "1. Ringkasan & DUDI" },
            {
              id: "scores" as const,
              label: `2. Target TP & Nilai (${me.rows.length} TP)`,
            },
            {
              id: "modules" as const,
              label: `3. Modul & Job Sheet (${me.modules.length})`,
            },
            {
              id: "logbook" as const,
              label: `4. Jurnal Harian (${me.logbooks.length})`,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                tab === t.id
                  ? "bg-brand-gradient text-white shadow-2xs"
                  : "text-muted hover:text-brand-950 hover:bg-sky-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW */}
        {tab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl border border-line bg-white p-5 space-y-3 shadow-2xs">
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                  Status Capaian PKL
                </p>
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-3xl font-extrabold font-mono text-brand-950 tabular-nums">
                      {me.canShowScores
                        ? formatScoreDisplay(me.finalScore, me.roundingMode)
                        : "—"}
                    </p>
                    <p className="text-xs font-semibold text-muted mt-1">
                      {me.isFinalized
                        ? `Final · ${me.finalPredicate ?? "Selesai"}`
                        : me.canShowScores
                          ? `Nilai Sementara (${me.progress.overallAssessed}/${me.progress.overallTotal} TP)`
                          : "Nilai ditampilkan setelah Rapor difinalisasi Guru"}
                    </p>
                  </div>
                  <span className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-1.5 text-xs font-mono font-bold text-sky-900">
                    KKM {me.kkm}
                  </span>
                </div>
                <div className="pt-2 border-t border-line text-xs space-y-1 text-muted">
                  <p>
                    Guru Pembimbing:{" "}
                    <strong className="text-ink">{me.teacher.name}</strong>
                  </p>
                  <p>
                    Konsentrasi:{" "}
                    <strong className="text-ink">
                      {me.student.concentration}
                    </strong>
                  </p>
                  <p>
                    Absensi S / I / A:{" "}
                    <strong className="font-mono text-ink">
                      {me.attendance.sickDays} / {me.attendance.permitDays} /{" "}
                      {me.attendance.absentDays}
                    </strong>{" "}
                    hari
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-3">
              <h2 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-brand-700" />
                Penempatan Dunia Kerja (DUDI)
              </h2>
              {me.placements.length === 0 ? (
                <div className="rounded-2xl border border-line bg-white p-6 text-xs text-muted">
                  Belum ada penempatan DUDI yang tercatat. Hubungi Guru Pembimbing.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {me.placements.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-line bg-white p-5 space-y-2 shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-brand-gradient text-white px-2.5 py-0.5 text-[10px] font-bold">
                          Rotasi {p.rotationOrder}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700">
                          {p.status}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-brand-950">
                        {p.dudiName}
                      </h3>
                      {p.dudiAddress && (
                        <p className="text-xs text-muted">{p.dudiAddress}</p>
                      )}
                      <div className="pt-2 border-t border-line text-xs space-y-1 text-muted">
                        <p className="flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-brand-700" />
                          Instruktur:{" "}
                          <strong className="text-ink">{p.instructorName}</strong>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-brand-700" />
                          {formatDateShortId(p.startDate)} –{" "}
                          {formatDateShortId(p.endDate)}
                        </p>
                        {p.jobTitle && (
                          <p>
                            Posisi / Tugas:{" "}
                            <strong className="text-ink">{p.jobTitle}</strong>
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: SCORES & TP */}
        {tab === "scores" && (
          <section className="space-y-3">
            {!me.canShowScores && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                Nilai numerik dan deskripsi rapor disembunyikan sementara oleh
                pengaturan sekolah sampai Guru Pembimbing memfinalisasi rapor PKL.
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {me.rows.map((r, idx) => (
                <div
                  key={r.rowKey}
                  className="rounded-2xl border border-line bg-white p-5 space-y-2 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          r.assessorRole === "INSTRUCTOR"
                            ? "bg-sky-100 text-sky-900"
                            : "bg-emerald-100 text-emerald-900"
                        }`}
                      >
                        TP {idx + 1} ·{" "}
                        {r.assessorRole === "INSTRUCTOR"
                          ? `Instruktur ${r.dudiName ?? "DUDI"}`
                          : "Guru Pembimbing"}
                      </span>
                      <h3 className="text-sm font-bold text-brand-950 leading-snug">
                        {r.title}
                      </h3>
                      <p className="text-[11px] text-muted">
                        {r.indicatorCount} indikator · {r.tasksCount} tugas dinilai
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-2xl font-extrabold font-mono text-brand-950 tabular-nums">
                        {me.canShowScores
                          ? formatScoreDisplay(r.averageScore, me.roundingMode)
                          : "—"}
                      </p>
                      {me.canShowScores && r.predicate && (
                        <p className="text-[11px] font-bold text-emerald-800">
                          {r.predicate}
                        </p>
                      )}
                    </div>
                  </div>
                  {me.canShowScores && r.finalDescription && (
                    <p className="text-xs text-ink bg-canvas rounded-xl border border-line p-3 leading-relaxed">
                      {r.finalDescription}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 3: MODULES (READ ONLY WITHOUT KUNCI JAWABAN) */}
        {tab === "modules" && (
          <section className="space-y-4">
            {me.modules.length === 0 ? (
              <div className="rounded-2xl border border-line bg-white p-8 text-center text-xs text-muted">
                Guru Pembimbing belum menerbitkan Modul Ajar PKL untuk penempatan
                DUDI Anda.
              </div>
            ) : (
              me.modules.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-line bg-white p-6 space-y-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                    <div>
                      <p className="text-[11px] font-bold text-brand-700 uppercase">
                        {m.dudiName} · {m.duration}
                      </p>
                      <h2 className="text-base font-extrabold text-brand-950 flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-brand-700" />
                        {m.title}
                      </h2>
                    </div>
                    <span className="text-[11px] text-muted">
                      Diperbarui {formatDateId(m.updatedAt)}
                    </span>
                  </div>

                  {m.content && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                      {m.content.jobSheet && (
                        <div className="rounded-xl border border-line bg-canvas/50 p-4 space-y-2">
                          <p className="font-extrabold text-brand-950 flex items-center gap-1.5">
                            <ClipboardCheck className="w-4 h-4 text-brand-700" />
                            Job Sheet: {m.content.jobSheet.namaPekerjaan}
                          </p>
                          <p className="text-muted">
                            Ketentuan K3LH Wajib:
                          </p>
                          <ul className="list-disc list-inside space-y-1 text-ink">
                            {m.content.jobSheet.ketentuanK3lh.map((k, i) => (
                              <li key={i}>{k}</li>
                            ))}
                          </ul>
                          <p className="text-muted pt-1">Tahapan Kerja:</p>
                          <ol className="list-decimal list-inside space-y-1 text-ink">
                            {m.content.jobSheet.langkahKerja.map((s, i) => (
                              <li key={i}>
                                <strong>{s.title}:</strong> {s.instruction}
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      <div className="space-y-4">
                        <div className="rounded-xl border border-line bg-canvas/50 p-4 space-y-2">
                          <p className="font-extrabold text-brand-950">
                            Latihan Asesmen Mandiri (Benar / Salah)
                          </p>
                          <ol className="list-decimal list-inside space-y-1 text-ink">
                            {m.content.asesmenMandiri.map((q, i) => (
                              <li key={i}>{q.statement}</li>
                            ))}
                          </ol>
                        </div>

                        <div className="rounded-xl border border-line bg-canvas/50 p-4 space-y-2">
                          <p className="font-extrabold text-brand-950">
                            Panduan Pertanyaan Refleksi Murid
                          </p>
                          <ul className="list-disc list-inside space-y-1 text-ink">
                            {m.content.jurnalRefleksi.map((q, i) => (
                              <li key={i}>{q}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>
        )}

        {/* TAB 4: LOGBOOK */}
        {tab === "logbook" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleAddLogbook}
              className="lg:col-span-5 rounded-2xl border border-line bg-white p-5 space-y-3.5 shadow-2xs"
            >
              <h2 className="text-sm font-extrabold text-brand-950 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-brand-700" />
                Catat Jurnal Kegiatan Harian PKL
              </h2>
              {feedback && (
                <div
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold flex items-center gap-2 ${
                    feedback.type === "ok"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-red-50 border-red-200 text-red-900"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{feedback.msg}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Tanggal Kegiatan *
                </label>
                <input
                  type="date"
                  required
                  value={logForm.activityDate}
                  onChange={(e) =>
                    setLogForm({ ...logForm, activityDate: e.target.value })
                  }
                  className="w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Judul Aktivitas / Tugas *
                </label>
                <input
                  required
                  minLength={3}
                  maxLength={160}
                  value={logForm.title}
                  onChange={(e) =>
                    setLogForm({ ...logForm, title: e.target.value })
                  }
                  placeholder="Contoh: Pemotretan Katalog Produk & Editing RAW"
                  className="w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Uraian Pekerjaan yang Dilakukan *
                </label>
                <textarea
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={3}
                  value={logForm.description}
                  onChange={(e) =>
                    setLogForm({ ...logForm, description: e.target.value })
                  }
                  placeholder="Jelaskan langkah kerja, alat/aplikasi yang dipakai, dan hasil yang dicapai..."
                  className="w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Refleksi / Kendala &amp; Pembelajaran (Opsional)
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={logForm.reflection}
                  onChange={(e) =>
                    setLogForm({ ...logForm, reflection: e.target.value })
                  }
                  placeholder="Hal baru yang dipelajari atau kendala yang berhasil diselesaikan..."
                  className="w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={savingLog}
                className="w-full rounded-xl bg-brand-gradient text-white py-2.5 text-xs font-bold shadow-sm disabled:opacity-60"
              >
                {savingLog ? "Menyimpan..." : "Simpan Jurnal Harian"}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="text-sm font-extrabold text-brand-950">
                Riwayat Jurnal Harian Anda ({me.logbooks.length})
              </h2>
              {me.logbooks.length === 0 ? (
                <div className="rounded-2xl border border-line bg-white p-8 text-center text-xs text-muted">
                  Belum ada catatan jurnal. Mulai catat kegiatan PKL harian Anda
                  melalui formulir di samping.
                </div>
              ) : (
                me.logbooks.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-line bg-white p-4 space-y-1.5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-brand-950">
                          {entry.title}
                        </h3>
                        <p className="text-[11px] text-muted">
                          {formatDateShortId(entry.activityDate)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteLogbook(entry.id)}
                        className="p-1.5 rounded-lg text-muted hover:text-red-700 hover:bg-red-50"
                        title="Hapus entri jurnal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-ink leading-relaxed">
                      {entry.description}
                    </p>
                    {entry.reflection && (
                      <p className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5">
                        <strong>Refleksi:</strong> {entry.reflection}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
