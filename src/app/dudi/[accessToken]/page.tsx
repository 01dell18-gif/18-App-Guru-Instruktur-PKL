"use client";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ChevronRight,
  Clock,
  HelpCircle,
  KeyRound,
  Lock,
  LogOut,
  Repeat2,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import { formatDateShortId } from "@/lib/format";
import {
  formatScoreDisplay,
  type PredicateEvaluation,
  type ScoringConfig,
} from "@/lib/scoring";
import { FollowUpAlertBadge, StatusBadge } from "@/components/StatusBadge";
import { BrandLogo } from "@/components/BrandImages";
import { RoleGuidePanel } from "@/components/RoleGuidePanel";
import {
  MobileBottomNav,
  MobileMorphSheet,
} from "@/components/MobileBottomNav";

interface DudiInfo {
  name: string;
  address: string;
  instructorName: string;
  concentration: string;
  schoolName: string;
  teacherName: string;
  logoUrl?: string | null;
}

interface DudiStudentCard {
  placementId: string;
  jobTitle: string;
  startDate: string;
  endDate: string;
  status: string;
  rotationOrder: number;
  isTrsRotation: boolean;
  isFinalized: boolean;
  student: {
    id: string;
    nis: string;
    name: string;
    className: string;
    concentration: string;
  };
  assessedTpCount: number;
  totalTpCount: number;
  progressPercent: number;
  totalTasks: number;
  overallDudiAvg: number | null;
  evaluation: PredicateEvaluation | null;
  hasBelowPassingTp: boolean;
  belowPassingTitles: string[];
}

export default function DudiPortalPage({
  params,
}: {
  params: Promise<{ accessToken: string }>;
}) {
  const { accessToken } = use(params);
  const [info, setInfo] = useState<DudiInfo | null>(null);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [loading, setLoading] = useState(true);

  const [pinCode, setPinCode] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [config, setConfig] = useState<ScoringConfig | null>(null);
  const [students, setStudents] = useState<DudiStudentCard[]>([]);
  const [objectivesCount, setObjectivesCount] = useState(0);
  const [studentFilter, setStudentFilter] = useState<"ALL" | "PENDING" | "BELOW">("ALL");
  const [guideSheetOpen, setGuideSheetOpen] = useState(false);

  const loadStudents = useCallback(async () => {
    const res = await fetch(`/api/dudi/${accessToken}/students`, {
      cache: "no-store",
    });
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = await res.json();
    if (res.ok) {
      setInfo((prev) => ({
        ...data.dudi,
        logoUrl: data.dudi?.logoUrl ?? prev?.logoUrl ?? null,
      }));
      setConfig(data.config);
      setObjectivesCount(data.objectivesCount ?? 0);
      setStudents(data.students ?? []);
      setAuthenticated(true);
    }
  }, [accessToken]);

  const loadInfo = useCallback(async () => {
    setLoading(true);
    setNotFoundError(null);
    try {
      const res = await fetch(`/api/dudi/${accessToken}/info`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setNotFoundError(
          data.error ?? "Tautan DUDI tidak ditemukan atau sudah dicabut."
        );
        return;
      }
      setInfo(data.dudi);
      setIsLocked(Boolean(data.isLocked));
      if (data.authenticated) {
        await loadStudents();
      } else {
        setAuthenticated(false);
      }
    } finally {
      setLoading(false);
    }
  }, [accessToken, loadStudents]);

  useEffect(() => {
    loadInfo();
  }, [loadInfo]);

  async function handleVerifyPin(e: React.FormEvent) {
    e.preventDefault();
    setPinError(null);
    setVerifying(true);
    try {
      const res = await fetch(`/api/dudi/${accessToken}/verify-pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinError(data.error ?? "PIN salah.");
        if (res.status === 429) setIsLocked(true);
        return;
      }
      setPinCode("");
      await loadStudents();
    } finally {
      setVerifying(false);
    }
  }

  async function handleLogout() {
    await fetch(`/api/dudi/${accessToken}/logout`, { method: "POST" });
    setAuthenticated(false);
    setStudents([]);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="max-w-md w-full h-64 rounded-2xl bg-white border border-line animate-pulse" />
      </div>
    );
  }

  if (notFoundError || !info) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-red-300 bg-white p-6 text-center space-y-3 shadow-xs">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h1 className="text-lg font-extrabold text-ink">
            Tautan Tidak Valid
          </h1>
          <p className="text-xs text-muted leading-relaxed">
            {notFoundError} Hubungi Guru Pembimbing PKL untuk meminta{" "}
            <em>Magic Link</em> terbaru.
          </p>
          <Link
            href="/"
            className="inline-block rounded-lg bg-brand-900 text-white px-4 py-2 text-xs font-bold"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  // PIN GATE (Mobile-First)
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-dot-subtle flex flex-col justify-center px-4 py-8">
        <div className="max-w-md w-full mx-auto space-y-5">
          <div className="text-center space-y-1.5">
            <div className="flex justify-center">
              <BrandLogo
                logoUrl={info.logoUrl}
                alt={`Logo ${info.schoolName}`}
                sizeClass="w-14 h-14 rounded-2xl p-1 shadow-md"
                iconClass="w-6 h-6"
              />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700 pt-1">
              Portal Instruktur DUDI · {info.schoolName}
            </p>
            <h1 className="text-xl font-extrabold text-brand-950 leading-tight">
              {info.name}
            </h1>
            <p className="text-xs text-muted">
              Instruktur: <strong className="text-ink">{info.instructorName}</strong>
            </p>
          </div>

          <div className="rounded-2xl border border-line card-glass overflow-hidden">
            <div className="h-1.5 w-full bg-accent-strip" />
            <div className="p-6 space-y-5">
            <div className="flex items-start gap-2.5 text-xs text-muted bg-brand-50/70 border border-brand-100 rounded-xl p-3">
              <Smartphone className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
              <span>
                Tanpa perlu membuat akun. Masukkan{" "}
                <strong className="text-brand-950">6-Digit PIN</strong> yang
                dikirim oleh <strong>{info.teacherName}</strong> melalui WhatsApp.
              </span>
            </div>

            {pinError && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{pinError}</span>
              </div>
            )}

            <form onSubmit={handleVerifyPin} className="space-y-4">
              <div>
                <label
                  htmlFor="pinCode"
                  className="block text-xs font-bold text-ink mb-2 text-center"
                >
                  Masukkan 6-Digit PIN Akses
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="pinCode"
                    type="password"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    disabled={isLocked}
                    value={pinCode}
                    onChange={(e) =>
                      setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="••••••"
                    className="w-full rounded-xl border border-line bg-canvas focus:bg-white pl-10 pr-4 py-3.5 text-center text-2xl font-mono font-extrabold tracking-[0.45em] text-brand-950 focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 disabled:opacity-50"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={verifying || pinCode.length !== 6 || isLocked}
                className="w-full rounded-xl bg-brand-gradient text-white py-3.5 text-sm font-bold shadow-sm transition-all disabled:opacity-50"
              >
                {verifying
                  ? "Memverifikasi PIN..."
                  : isLocked
                    ? "Terkunci Sementara (Hubungi Guru)"
                    : "Buka Daftar Murid Binaan"}
              </button>
            </form>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-700" />
              <span>Akses terisolasi khusus murid &amp; TP di {info.name}</span>
            </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const belowCount = students.filter((s) => s.hasBelowPassingTp).length;
  const pendingCount = students.filter((s) => s.progressPercent < 100).length;
  const visibleStudents = students.filter((s) => {
    if (studentFilter === "PENDING") return s.progressPercent < 100;
    if (studentFilter === "BELOW") return s.hasBelowPassingTp;
    return true;
  });

  // AUTHENTICATED MOBILE-FIRST STUDENT LIST
  return (
    <div className="min-h-screen bg-app-gradient pb-24 lg:pb-10">
      <header className="sticky top-0 z-20 bg-white text-ink border-b border-line">
        <div className="h-[3px] w-full bg-accent-strip" />
        <div className="w-full px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo
              logoUrl={info.logoUrl}
              alt={`Logo ${info.schoolName}`}
              sizeClass="w-9 h-9"
              iconClass="w-4 h-4"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-brand-700 truncate">
                Portal Instruktur DUDI · {info.schoolName}
              </p>
              <h1 className="text-base font-extrabold leading-tight truncate text-brand-950">
                {info.name}
              </h1>
              <p className="text-[11px] text-muted truncate">
                {info.instructorName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-ink shrink-0"
          >
            <LogOut className="w-3.5 h-3.5 text-muted" />
            Kunci
          </button>
        </div>
      </header>

      <main className="w-full px-4 sm:px-6 lg:px-8 pt-5 space-y-4">
        {/* RBAC Scope Strip */}
        <div className="rounded-xl border border-teal-200 bg-gradient-to-r from-sky-50 via-white to-emerald-50 px-3.5 py-2.5 text-xs text-brand-950 flex items-start gap-2 shadow-2xs">
          <Lock className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
          <span>
            Anda melihat <strong>{students.length} murid</strong> dan{" "}
            <strong>{objectivesCount} TP teknis</strong> khusus{" "}
            <strong>{info.name}</strong> (KKM:{" "}
            <strong className="font-mono">{config?.minPassingScore ?? 70}</strong>
            ).
          </span>
        </div>

        {/* Role Guide Strip */}
        <RoleGuidePanel role="INSTRUCTOR" compact defaultCollapsed />

        {/* Zero-TP Warning for Instructor */}
        {objectivesCount === 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Belum Ada Tujuan Pembelajaran (TP) Teknis untuk {info.name}
              </p>
              <p className="text-[11px] text-amber-900 mt-0.5 leading-relaxed">
                Guru Pembimbing (<strong>{info.teacherName}</strong>) belum
                memuat rubrik TP untuk DUDI ini sehingga lembar skor 0/1 belum
                muncul. Mohon hubungi Guru Pembimbing untuk mengaktifkan
                template TP terlebih dahulu.
              </p>
            </div>
          </div>
        )}

        {/* Below Passing Alert */}
        {belowCount > 0 && (
          <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                {belowCount} murid berstatus Belum Kompeten (&lt;{" "}
                {config?.minPassingScore ?? 70})
              </p>
              <p className="text-[11px] text-red-800 mt-0.5">
                Buka kartu murid untuk menambahkan penugasan perbaikan (Tugas
                berikutnya) atau memperbarui saran tindak lanjut.
              </p>
            </div>
          </div>
        )}

        {/* Quick Filter Bar */}
        {students.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-line bg-white p-1.5 w-fit">
            {[
              { id: "ALL" as const, label: `Semua (${students.length})` },
              { id: "PENDING" as const, label: `Belum Selesai (${pendingCount})` },
              { id: "BELOW" as const, label: `Perlu Bimbingan (${belowCount})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStudentFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold morph-pill ${
                  studentFilter === f.id
                    ? "bg-brand-gradient text-white"
                    : "text-muted hover:bg-sky-50 hover:text-brand-950"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {/* Student Cards */}
        {visibleStudents.length === 0 ? (
          <div className="rounded-2xl border border-line bg-white p-8 text-center text-sm text-muted">
            {students.length === 0
              ? `Belum ada murid yang ditempatkan di ${info.name}. Hubungi Guru Pembimbing (${info.teacherName}).`
              : "Tidak ada murid yang cocok dengan filter status ini."}
          </div>
        ) : (
          <div key={studentFilter} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 morph-view">
            {visibleStudents.map((item) => (
              <Link
                key={item.placementId}
                href={`/dudi/${accessToken}/assess/${item.placementId}`}
                className={`block rounded-2xl border bg-white p-4 morph-card active:scale-[0.985] ${
                  item.hasBelowPassingTp ? "border-red-300" : "border-line"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-base font-extrabold text-brand-950 leading-snug">
                        {item.student.name}
                      </h2>
                      {item.isTrsRotation && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-brand-100 text-brand-900 px-1.5 py-0.5 text-[10px] font-bold">
                          <Repeat2 className="w-3 h-3" />
                          TRS R{item.rotationOrder}
                        </span>
                      )}
                      {item.isFinalized && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 text-emerald-900 px-1.5 py-0.5 text-[10px] font-bold">
                          <Lock className="w-2.5 h-2.5" />
                          Final · Terkunci
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted">
                      <span className="font-mono">{item.student.nis}</span> ·{" "}
                      {item.student.className}
                    </p>
                    {item.jobTitle &&
                      !/^rotasi\s+\d+\s*[—–-]\s*$/i.test(item.jobTitle.trim()) && (
                        <p className="text-xs text-ink font-medium">
                          {item.jobTitle}
                        </p>
                      )}
                    <p className="text-[11px] text-muted">
                      {formatDateShortId(item.startDate)} –{" "}
                      {formatDateShortId(item.endDate)}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-[10px] uppercase font-bold text-muted">
                      Rerata DUDI
                    </p>
                    <p
                      className={`text-2xl font-extrabold font-mono tabular-nums leading-none mt-0.5 ${
                        item.evaluation?.needsFollowUp
                          ? "text-red-700"
                          : item.overallDudiAvg !== null
                            ? "text-brand-950"
                            : "text-slate-400"
                      }`}
                    >
                      {formatScoreDisplay(
                        item.overallDudiAvg,
                        config?.roundingMode ?? "ONE_DECIMAL"
                      )}
                    </p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-3 pt-3 border-t border-line space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted tabular-nums">
                      TP Dinilai:{" "}
                      <strong className="text-ink">
                        {item.assessedTpCount}/{item.totalTpCount}
                      </strong>{" "}
                      ({item.totalTasks} tugas)
                    </span>
                    <span className="font-mono font-bold text-brand-900 tabular-nums">
                      {item.progressPercent}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-sky-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        item.hasBelowPassingTp ? "bg-red-600" : "bg-accent-strip"
                      }`}
                      style={{ width: `${item.progressPercent}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        predicate={item.evaluation?.predicate}
                        needsFollowUp={item.evaluation?.needsFollowUp}
                        severity={item.evaluation?.severity}
                        compact
                      />
                      {item.hasBelowPassingTp && <FollowUpAlertBadge compact />}
                    </div>
                    <span className="inline-flex items-center gap-0.5 text-xs font-bold text-brand-900">
                      Input Nilai
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar — Portal Instruktur DUDI */}
      <MobileBottomNav
        ariaLabel="Navigasi bawah Portal Instruktur DUDI"
        items={[
          {
            id: "all",
            label: "Murid",
            icon: Users,
            badge: students.length,
            active: studentFilter === "ALL" && !guideSheetOpen,
            onClick: () => setStudentFilter("ALL"),
          },
          {
            id: "pending",
            label: "Belum",
            icon: Clock,
            badge: pendingCount > 0 ? pendingCount : undefined,
            active: studentFilter === "PENDING" && !guideSheetOpen,
            onClick: () => setStudentFilter("PENDING"),
          },
          {
            id: "below",
            label: "BK",
            icon: AlertTriangle,
            badge: belowCount > 0 ? belowCount : undefined,
            badgeTone: belowCount > 0 ? "danger" : "default",
            active: studentFilter === "BELOW" && !guideSheetOpen,
            onClick: () => setStudentFilter("BELOW"),
          },
          {
            id: "guide",
            label: "Panduan",
            icon: HelpCircle,
            active: guideSheetOpen,
            onClick: () => setGuideSheetOpen(true),
          },
          {
            id: "lock",
            label: "Kunci",
            icon: Lock,
            onClick: handleLogout,
          },
        ]}
      />

      <MobileMorphSheet
        open={guideSheetOpen}
        onClose={() => setGuideSheetOpen(false)}
        title={`Info & Panduan — ${info.name}`}
        subtitle={`Pembimbing Sekolah: ${info.teacherName}`}
      >
        <div className="rounded-xl border border-line bg-canvas p-3.5 text-xs space-y-1">
          <p>
            <strong>Sekolah:</strong> {info.schoolName}
          </p>
          <p>
            <strong>Guru Pembimbing:</strong> {info.teacherName}
          </p>
          <p>
            <strong>Instruktur DUDI:</strong> {info.instructorName}
          </p>
          <p>
            <strong>KKM Sekolah:</strong>{" "}
            <span className="font-mono font-bold">{config?.minPassingScore ?? 70}</span>
          </p>
        </div>
        <RoleGuidePanel role="INSTRUCTOR" compact={false} />
        <button
          type="button"
          onClick={() => {
            setGuideSheetOpen(false);
            handleLogout();
          }}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 py-2.5 text-xs font-bold text-red-800 morph-btn"
        >
          <LogOut className="w-4 h-4" />
          Kunci Sesi Portal DUDI
        </button>
      </MobileMorphSheet>
    </div>
  );
}
