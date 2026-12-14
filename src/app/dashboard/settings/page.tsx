"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Lock,
  Save,
  School,
  Settings2,
  SlidersHorizontal,
} from "lucide-react";
import { BrandLogo, PrintLetterhead } from "@/components/BrandImages";
import {
  BRANDING_DISABLED_VALUE,
  DEFAULT_LETTERHEAD_URL,
  DEFAULT_LOGO_URL,
} from "@/lib/branding";

function formatPredicate4Preview(kkm: number): string {
  const parts: string[] = [];
  if (kkm <= 91) parts.push("91–100 Sangat Baik");
  else parts.push(`${kkm}–100 Sangat Baik`);

  if (kkm <= 81) parts.push("81–90 Baik");
  else if (kkm <= 90) parts.push(`${kkm}–90 Baik`);

  if (kkm <= 80) parts.push(`${kkm}–80 Cukup`);
  else parts.push("(Cukup tidak aktif karena KKM > 80)");

  parts.push(`< ${kkm} Perlu Bimbingan`);
  return parts.join(" · ");
}

function formatKompetenPreview(kkm: number): string {
  if (kkm > 90) {
    return `≥ ${kkm} = Kompeten (${kkm}–100); < ${kkm} = Belum Kompeten.`;
  }
  if (kkm > 80) {
    return `≥ ${kkm} = Kompeten (91–100, ${kkm}–90); < ${kkm} = Belum Kompeten.`;
  }
  return `≥ ${kkm} = Kompeten (91–100, 81–90, ${kkm}–80); < ${kkm} = Belum Kompeten.`;
}

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTeacherIdRef = useRef<string | null>(searchParams.get("teacherId"));

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAdminScope, setIsAdminScope] = useState(false);
  const [viewerId, setViewerId] = useState<string>("");
  const [teacherOptions, setTeacherOptions] = useState<
    Array<{ id: string; name: string; role: "ADMIN" | "TEACHER"; isActive: boolean }>
  >([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("");
  const [applyKkmToAll, setApplyKkmToAll] = useState(true);

  const [form, setForm] = useState({
    minPassingScore: 70,
    followUpThreshold: "" as string,
    predicateMode: "KOMPETEN_BK" as "KOMPETEN_BK" | "PREDIKAT_4_LEVEL",
    aggregationMode: "AVERAGE" as "AVERAGE" | "WEIGHTED",
    roundingMode: "ONE_DECIMAL" as "ONE_DECIMAL" | "INTEGER",
  });

  const [schoolIdentity, setSchoolIdentity] = useState({
    schoolName: "SMK Negeri 1 Klungkung",
    schoolAddress: "",
    cityName: "Klungkung",
    academicYear: "2026/2027",
    headmasterName: "",
    headmasterNip: "",
    logoUrl: DEFAULT_LOGO_URL,
    letterheadUrl: DEFAULT_LETTERHEAD_URL,
  });

  const loadConfig = useCallback(async (targetId?: string | null) => {
    setLoading(true);
    setNotice(null);
    setError(null);
    try {
      const qs = targetId ? `?teacherId=${encodeURIComponent(targetId)}` : "";
      const r = await fetch(`/api/config${qs}`, { cache: "no-store" });
      const data = await r.json();
      if (r.ok && data.config && data.teacher) {
        setIsAdminScope(Boolean(data.isAdminScope));
        setViewerId(data.viewer?.id ?? "");
        setTeacherOptions(data.teacherOptions ?? []);
        setSelectedTeacherId(data.teacher.id ?? "");
        setForm({
          minPassingScore: data.config.minPassingScore,
          followUpThreshold:
            data.config.followUpThreshold !== null &&
            data.config.followUpThreshold !== undefined
              ? String(data.config.followUpThreshold)
              : "",
          predicateMode: data.config.predicateMode,
          aggregationMode: data.config.aggregationMode,
          roundingMode: data.config.roundingMode ?? "ONE_DECIMAL",
        });
        if (data.schoolIdentity) {
          setSchoolIdentity({
            schoolName:
              data.schoolIdentity.schoolName ?? "SMK Negeri 1 Klungkung",
            schoolAddress: data.schoolIdentity.schoolAddress ?? "",
            cityName: data.schoolIdentity.cityName ?? "Klungkung",
            academicYear: data.schoolIdentity.academicYear ?? "2026/2027",
            headmasterName: data.schoolIdentity.headmasterName ?? "",
            headmasterNip: data.schoolIdentity.headmasterNip ?? "",
            logoUrl: data.schoolIdentity.logoUrl ?? DEFAULT_LOGO_URL,
            letterheadUrl:
              data.schoolIdentity.letterheadUrl ?? DEFAULT_LETTERHEAD_URL,
          });
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig(initialTeacherIdRef.current);
  }, [loadConfig]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          minPassingScore: form.minPassingScore,
          followUpThreshold: form.followUpThreshold.trim()
            ? Number(form.followUpThreshold)
            : null,
          predicateMode: form.predicateMode,
          aggregationMode: form.aggregationMode,
          roundingMode: form.roundingMode,
          ...(isAdminScope && selectedTeacherId
            ? { targetTeacherId: selectedTeacherId }
            : {}),
          ...(isAdminScope ? { applyKkmToAll } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal menyimpan pengaturan KKM.");
        return;
      }
      setNotice(
        isAdminScope && applyKkmToAll
          ? `Pengaturan KKM disimpan dan disamakan ke seluruh ${data.appliedTeacherCount ?? ""} akun guru. Skor & predikat murid telah disinkronkan.`
          : "Pengaturan KKM berhasil disimpan. Seluruh skor pembulatan dan predikat murid telah disinkronkan ulang."
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="h-64 bg-white border border-line rounded-xl animate-pulse" />
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="rounded-2xl bg-hero-banner p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100/90">
            Standar Ketuntasan Minimal &amp; Pembobotan PKL
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Pengaturan KKM &amp; Aturan Nilai
          </h1>
          <p className="text-xs text-emerald-50/90">
            Atur batas KKM, ambang tindak lanjut (Hal. 192), mode predikat,
            agregasi bobot 70:30 (Hal. 222), dan pembulatan skor akhir.
          </p>
        </div>

        {isAdminScope && (
          <div className="shrink-0">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-sky-100 mb-1">
              Target Pengaturan KKM
            </label>
            <select
              value={selectedTeacherId}
              onChange={(e) => loadConfig(e.target.value)}
              className="rounded-xl border border-white/30 bg-white/95 text-brand-950 px-3 py-2 text-xs font-semibold shadow-xs"
            >
              {viewerId && (
                <option value={viewerId}>
                  Standar Default Sekolah (Berlaku untuk Guru Baru)
                </option>
              )}
              {teacherOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  Guru: {t.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {/* FORM PENGATURAN KKM (SERAGAM ADMIN & GURU) + IDENTITAS SEKOLAH (GRID 2 KOLOM FULL WIDTH) */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
      <form onSubmit={handleSave} className="xl:col-span-7 space-y-6">
        <section className="rounded-2xl border border-line card-glass p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-line">
            <SlidersHorizontal className="w-4 h-4 text-brand-700" />
            <h2 className="text-sm font-extrabold text-ink">
              Aturan Penilaian Panduan PKL 2026
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Batas KKM / Ketuntasan Minimal (1–100)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={100}
                  step={1}
                  required
                  value={form.minPassingScore}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      minPassingScore: Math.max(
                        1,
                        Math.min(100, Number(e.target.value) || 70)
                      ),
                    })
                  }
                  className="w-24 rounded-lg border border-line bg-white px-3 py-2 text-sm font-mono font-bold tabular-nums"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      minPassingScore: 70,
                      followUpThreshold: "",
                    })
                  }
                  className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold ${
                    form.minPassingScore === 70 && !form.followUpThreshold
                      ? "border-brand-700 bg-brand-50 text-brand-900"
                      : "border-line text-muted bg-white"
                  }`}
                >
                  70 (Hal. 60/95)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      minPassingScore: 70,
                      followUpThreshold: "75",
                    })
                  }
                  className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold ${
                    form.minPassingScore === 70 &&
                    form.followUpThreshold === "75"
                      ? "border-brand-700 bg-brand-50 text-brand-900"
                      : "border-line text-muted bg-white"
                  }`}
                >
                  70 / TL 75 (Hal. 192)
                </button>
              </div>
              {form.minPassingScore > 80 && (
                <p className="text-[11px] text-amber-800 mt-1 font-medium">
                  Catatan: KKM &gt; 80 menonaktifkan rentang predikat Cukup
                  (70–80).
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Batas Pemicu Tindak Lanjut (opsional)
              </label>
              <input
                type="number"
                min={form.minPassingScore}
                max={100}
                step={1}
                value={form.followUpThreshold}
                onChange={(e) =>
                  setForm({ ...form, followUpThreshold: e.target.value })
                }
                placeholder={`Sama dengan KKM (${form.minPassingScore})`}
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm font-mono tabular-nums"
              />
              <p className="text-[11px] text-muted mt-1">
                Kosongkan untuk menyamakan dengan KKM. Isi mis.{" "}
                <strong className="font-mono">75</strong> untuk pola Hal. 192.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Konsistensi Pembulatan Skor Akhir
            </label>
            <select
              value={form.roundingMode}
              onChange={(e) =>
                setForm({
                  ...form,
                  roundingMode: e.target.value as "ONE_DECIMAL" | "INTEGER",
                })
              }
              className="w-full sm:max-w-sm rounded-lg border border-line bg-white px-3 py-2 text-sm"
            >
              <option value="ONE_DECIMAL">1 Desimal (contoh: 87,5)</option>
              <option value="INTEGER">Bilangan Bulat (contoh: 88)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-ink">
              Mode Predikat Penilaian
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <label
                className={`rounded-lg border p-3.5 cursor-pointer transition-colors ${
                  form.predicateMode === "KOMPETEN_BK"
                    ? "border-brand-800 bg-brand-50/70"
                    : "border-line bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="predicateMode"
                    checked={form.predicateMode === "KOMPETEN_BK"}
                    onChange={() =>
                      setForm({ ...form, predicateMode: "KOMPETEN_BK" })
                    }
                  />
                  <span className="text-xs font-bold text-ink">
                    Kompeten / Belum Kompeten
                  </span>
                </div>
                <p className="text-[11px] text-muted mt-1 pl-5">
                  {formatKompetenPreview(form.minPassingScore)} (Hal. 60, 93, 192)
                </p>
              </label>

              <label
                className={`rounded-lg border p-3.5 cursor-pointer transition-colors ${
                  form.predicateMode === "PREDIKAT_4_LEVEL"
                    ? "border-brand-800 bg-brand-50/70"
                    : "border-line bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="predicateMode"
                    checked={form.predicateMode === "PREDIKAT_4_LEVEL"}
                    onChange={() =>
                      setForm({ ...form, predicateMode: "PREDIKAT_4_LEVEL" })
                    }
                  />
                  <span className="text-xs font-bold text-ink">
                    Predikat 4 Level
                  </span>
                </div>
                <p className="text-[11px] text-muted mt-1 pl-5">
                  {formatPredicate4Preview(form.minPassingScore)} (Hal. 95 &amp;
                  97)
                </p>
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-ink">
              Mode Agregasi Nilai Akhir PKL
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <label
                className={`rounded-lg border p-3.5 cursor-pointer transition-colors ${
                  form.aggregationMode === "AVERAGE"
                    ? "border-brand-800 bg-brand-50/70"
                    : "border-line bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="aggregationMode"
                    checked={form.aggregationMode === "AVERAGE"}
                    onChange={() =>
                      setForm({ ...form, aggregationMode: "AVERAGE" })
                    }
                  />
                  <span className="text-xs font-bold text-ink">
                    Rerata Sederhana (AVERAGE)
                  </span>
                </div>
                <p className="text-[11px] text-muted mt-1 pl-5">
                  Semua Tujuan Pembelajaran (DUDI &amp; Guru) memiliki porsi sama
                  (Hal. 65 &amp; 103).
                </p>
              </label>

              <label
                className={`rounded-lg border p-3.5 cursor-pointer transition-colors ${
                  form.aggregationMode === "WEIGHTED"
                    ? "border-brand-800 bg-brand-50/70"
                    : "border-line bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="aggregationMode"
                    checked={form.aggregationMode === "WEIGHTED"}
                    onChange={() =>
                      setForm({ ...form, aggregationMode: "WEIGHTED" })
                    }
                  />
                  <span className="text-xs font-bold text-ink">
                    Pembobotan TP (WEIGHTED)
                  </span>
                </div>
                <p className="text-[11px] text-muted mt-1 pl-5">
                  Menggunakan bobot masing-masing TP (Hal. 222 — wajib aktif
                  untuk rasio 70% DUDI : 30% Guru).
                </p>
              </label>
            </div>
          </div>

          {isAdminScope && (
            <label className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50/60 px-3.5 py-2.5 text-xs text-brand-950 cursor-pointer">
              <input
                type="checkbox"
                checked={applyKkmToAll}
                onChange={(e) => setApplyKkmToAll(e.target.checked)}
                className="rounded"
              />
              <span>
                Terapkan standar KKM, predikat &amp; pembobotan ini secara seragam
                ke seluruh akun guru pembimbing
              </span>
            </label>
          )}
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient text-white px-6 py-2.5 text-sm font-bold shadow-sm transition-all disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? "Menyimpan..." : "Simpan Pengaturan KKM"}
          </button>
        </div>
      </form>

      {/* IDENTITAS SEKOLAH, LOGO & KOP SURAT (READ-ONLY — KHUSUS ADMIN DI PENGATURAN SISTEM) */}
      <section className="xl:col-span-5 rounded-2xl border border-line card-glass p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
          <div className="flex items-center gap-2">
            <School className="w-4 h-4 text-brand-700" />
            <div>
              <h2 className="text-sm font-extrabold text-ink">
                Identitas Sekolah, Logo Web &amp; Kop Surat Resmi
              </h2>
              <p className="text-[11px] text-muted flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-700" />
                Hanya dapat diubah oleh Admin melalui menu{" "}
                <strong>Pengaturan Sistem</strong>.
              </p>
            </div>
          </div>
          {isAdminScope && (
            <Link
              href="/dashboard/admin/system-settings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3 py-1.5 text-xs font-bold"
            >
              <Settings2 className="w-3.5 h-3.5" />
              Edit di Pengaturan Sistem →
            </Link>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-line bg-white/80 p-3">
            <p className="text-[10px] uppercase font-bold text-muted">
              Nama Sekolah
            </p>
            <p className="font-bold text-brand-950 mt-0.5">
              {schoolIdentity.schoolName}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-white/80 p-3">
            <p className="text-[10px] uppercase font-bold text-muted">
              Kota (Titimangsa) &amp; Tahun Ajaran
            </p>
            <p className="font-bold text-brand-950 mt-0.5">
              {schoolIdentity.cityName} · {schoolIdentity.academicYear}
            </p>
          </div>
          <div className="sm:col-span-2 rounded-xl border border-line bg-white/80 p-3">
            <p className="text-[10px] uppercase font-bold text-muted">
              Alamat Sekolah
            </p>
            <p className="font-medium text-ink mt-0.5">
              {schoolIdentity.schoolAddress || "-"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-3">
          <BrandLogo
            logoUrl={schoolIdentity.logoUrl}
            alt="Logo Sekolah"
            sizeClass="w-11 h-11"
            iconClass="w-5 h-5"
          />
          <div className="min-w-0 text-xs">
            <p className="font-bold text-brand-950">Logo Web Aktif</p>
            <p className="text-[11px] text-muted truncate">
              Tersinkron untuk seluruh akun guru &amp; portal DUDI/Murid.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-300 bg-white p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted mb-2">
            Pratinjau Kop Surat Resmi Cetak A4
          </p>
          <PrintLetterhead
            letterheadUrl={
              schoolIdentity.letterheadUrl || BRANDING_DISABLED_VALUE
            }
            schoolName={schoolIdentity.schoolName}
            schoolAddress={schoolIdentity.schoolAddress}
            title="DAFTAR NILAI PRAKTIK KERJA LAPANGAN (PKL)"
            subtitle={`Tahun Ajaran ${schoolIdentity.academicYear}`}
          />
        </div>
      </section>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 bg-white border border-line rounded-xl animate-pulse" />
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
