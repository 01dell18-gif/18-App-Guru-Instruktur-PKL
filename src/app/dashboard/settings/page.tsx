"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  Image as ImageIcon,
  KeyRound,
  RotateCcw,
  Save,
  School,
  SlidersHorizontal,
  Upload,
} from "lucide-react";
import {
  BRANDING_DISABLED_VALUE,
  DEFAULT_LETTERHEAD_URL,
  DEFAULT_LOGO_URL,
  describeBrandingSource,
  isBrandingDisabled,
  isValidBrandingUrlInput,
} from "@/lib/branding";
import { BrandLogo, PrintLetterhead } from "@/components/BrandImages";

const MAX_UPLOAD_BYTES = 1_500_000; // 1.5 MB
const ALLOWED_IMAGE_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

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
  const logoFileRef = useRef<HTMLInputElement | null>(null);
  const kopFileRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAdminScope, setIsAdminScope] = useState(false);
  const [teacherOptions, setTeacherOptions] = useState<
    Array<{ id: string; name: string; role: "ADMIN" | "TEACHER"; isActive: boolean }>
  >([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("");
  const [applyBrandingToAll, setApplyBrandingToAll] = useState(false);
  const [kopImgState, setKopImgState] = useState<
    "loading" | "loaded" | "fallback" | "disabled"
  >("loading");
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [form, setForm] = useState({
    minPassingScore: 70,
    followUpThreshold: "" as string,
    predicateMode: "KOMPETEN_BK" as "KOMPETEN_BK" | "PREDIKAT_4_LEVEL",
    aggregationMode: "AVERAGE" as "AVERAGE" | "WEIGHTED",
    roundingMode: "ONE_DECIMAL" as "ONE_DECIMAL" | "INTEGER",
    academicYear: "2025/2026",
    cityName: "Jakarta",
    teacherName: "",
    teacherNip: "",
    schoolName: "",
    schoolAddress: "",
    logoUrl: DEFAULT_LOGO_URL,
    letterheadUrl: DEFAULT_LETTERHEAD_URL,
  });

  // Password change state
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingPw, setSavingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadConfig = useCallback(async (targetId?: string | null) => {
    setLoading(true);
    setNotice(null);
    setError(null);
    setUploadError(null);
    try {
      const qs = targetId ? `?teacherId=${encodeURIComponent(targetId)}` : "";
      const r = await fetch(`/api/config${qs}`, { cache: "no-store" });
      const data = await r.json();
      if (r.ok && data.config && data.teacher) {
        setIsAdminScope(Boolean(data.isAdminScope));
        setTeacherOptions(data.teacherOptions ?? []);
        setSelectedTeacherId(data.teacher.id ?? "");
        const resolvedLogo =
          data.config.logoUrl ??
          data.resolvedBranding?.logoUrl ??
          DEFAULT_LOGO_URL;
        const resolvedKop =
          data.config.letterheadUrl ??
          data.resolvedBranding?.letterheadUrl ??
          DEFAULT_LETTERHEAD_URL;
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
          academicYear: data.config.academicYear ?? "2025/2026",
          cityName: data.config.cityName ?? "Jakarta",
          teacherName: data.teacher.name ?? "",
          teacherNip: data.teacher.nip ?? "",
          schoolName: data.teacher.schoolName ?? "",
          schoolAddress: data.teacher.schoolAddress ?? "",
          logoUrl: resolvedLogo,
          letterheadUrl: resolvedKop,
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig(initialTeacherIdRef.current);
  }, [loadConfig]);

  function handleFilePick(kind: "logo" | "letterhead", file: File | undefined) {
    setUploadError(null);
    if (!file) return;
    if (!ALLOWED_IMAGE_MIME.has(file.type.toLowerCase())) {
      setUploadError(
        `Format file "${file.name}" tidak didukung. Gunakan PNG, JPG, WebP, atau GIF (SVG ditolak demi keamanan).`
      );
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(
        `Ukuran file "${file.name}" (${(file.size / 1024 / 1024).toFixed(2)} MB) melebihi batas 1,5 MB. Kompres gambar terlebih dahulu atau gunakan link Google Drive.`
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((prev) =>
          kind === "logo"
            ? { ...prev, logoUrl: reader.result as string }
            : { ...prev, letterheadUrl: reader.result as string }
        );
      }
    };
    reader.onerror = () => {
      setUploadError("Gagal membaca file gambar lokal.");
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    setUploadError(null);

    if (!isValidBrandingUrlInput(form.logoUrl)) {
      setError(
        "URL Logo Web tidak valid. Gunakan link Google Drive / HTTPS valid atau unggah PNG/JPG/WebP."
      );
      return;
    }
    if (!isValidBrandingUrlInput(form.letterheadUrl)) {
      setError(
        "URL Kop Surat tidak valid. Gunakan link Google Drive / HTTPS valid atau unggah PNG/JPG/WebP."
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          logoUrl: form.logoUrl.trim() || DEFAULT_LOGO_URL,
          letterheadUrl: form.letterheadUrl.trim() || DEFAULT_LETTERHEAD_URL,
          ...(isAdminScope && selectedTeacherId
            ? { targetTeacherId: selectedTeacherId }
            : {}),
          ...(isAdminScope ? { applyBrandingToAll } : {}),
          followUpThreshold: form.followUpThreshold.trim()
            ? Number(form.followUpThreshold)
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal menyimpan pengaturan.");
        return;
      }
      setNotice(
        isAdminScope && applyBrandingToAll
          ? `Pengaturan disimpan & logo/kop surat diterapkan ke seluruh ${data.appliedTeacherCount ?? ""} akun guru. Skor dan predikat murid telah disinkronkan ulang.`
          : "Pengaturan disimpan (termasuk logo & kop surat). Seluruh skor pembulatan dan predikat murid telah disinkronkan ulang."
      );
      setApplyBrandingToAll(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMsg({
        type: "err",
        text: "Konfirmasi password baru tidak cocok.",
      });
      return;
    }
    setSavingPw(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwMsg({ type: "err", text: data.error ?? "Gagal mengubah password." });
        return;
      }
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPwMsg({
        type: "ok",
        text: data.message ?? "Password berhasil diperbarui.",
      });
    } finally {
      setSavingPw(false);
    }
  }

  if (loading) {
    return (
      <div className="h-64 bg-white border border-line rounded-xl animate-pulse" />
    );
  }

  const logoMeta = describeBrandingSource(form.logoUrl, "logo");
  const kopMeta = describeBrandingSource(form.letterheadUrl, "letterhead");
  const logoUrlInvalid = !isValidBrandingUrlInput(form.logoUrl);
  const kopUrlInvalid = !isValidBrandingUrlInput(form.letterheadUrl);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="rounded-2xl bg-hero-banner p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100/90">
            {isAdminScope
              ? "Mode Admin · Konfigurasi per Akun Guru"
              : "Standar Ketuntasan, Logo & Kop Surat"}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Pengaturan Penilaian &amp; Identitas Rapor
          </h1>
          <p className="text-xs text-emerald-50/90">
            Sesuaikan KKM, batas tindak lanjut (Hal. 192), mode predikat,
            agregasi bobot 70:30 (Hal. 222), logo web, kop surat cetak PDF, dan
            keamanan akun.
          </p>
        </div>
        {isAdminScope && teacherOptions.length > 0 && (
          <div className="shrink-0">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-sky-100 mb-1">
              Akun yang Diatur
            </label>
            <select
              value={selectedTeacherId}
              onChange={(e) => loadConfig(e.target.value)}
              className="rounded-xl border border-white/30 bg-white/95 text-brand-950 px-3 py-2 text-xs font-semibold shadow-xs"
            >
              {teacherOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {t.role === "ADMIN" ? " (Admin)" : ""}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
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
                  className="w-24 rounded-lg border border-line px-3 py-2 text-sm font-mono font-bold tabular-nums"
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
                      : "border-line text-muted"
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
                      : "border-line text-muted"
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
                className="w-full rounded-lg border border-line px-3 py-2 text-sm font-mono tabular-nums"
              />
              <p className="text-[11px] text-muted mt-1">
                Kosongkan untuk menyamakan dengan KKM. Isi mis.{" "}
                <strong className="font-mono">75</strong> untuk pola Hal. 192
                (Kompeten ≥ 70, namun nilai &lt; 75 tetap memicu pendampingan).
              </p>
            </div>
          </div>

          <div className="max-w-xs">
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
              className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
            >
              <option value="ONE_DECIMAL">1 Desimal (contoh: 87,5)</option>
              <option value="INTEGER">Bilangan Bulat (contoh: 88)</option>
            </select>
            <p className="text-[11px] text-muted mt-1">
              Rerata TP &amp; nilai akhir dihitung dari rasio eksak (tanpa{" "}
              <em>double-rounding</em>) lalu dibulatkan di tahap akhir.
            </p>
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
                  Menggunakan bobot masing-masing TP berdasarkan kompleksitas
                  (Hal. 222 — wajib aktif untuk rasio 70:30).
                </p>
              </label>
            </div>
          </div>
        </section>

        {/* LOGO WEB & KOP SURAT CETAK PDF */}
        <section className="rounded-2xl border border-line card-glass p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-line">
            <ImageIcon className="w-4 h-4 text-brand-700" />
            <div>
              <h2 className="text-sm font-extrabold text-ink">
                Logo Web &amp; Kop Surat Resmi (Cetak PDF A4)
              </h2>
              <p className="text-[11px] text-muted">
                Tempel link berbagi <strong>Google Drive</strong> (pastikan akses
                &ldquo;Siapa saja yang memiliki link&rdquo;), URL HTTPS langsung,
                atau unggah file PNG/JPG/WebP (maks. 1,5 MB).
              </p>
            </div>
          </div>

          {uploadError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* Logo Web */}
          <div className="space-y-2.5 rounded-xl border border-line bg-canvas/60 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label
                  htmlFor="logoUrlInput"
                  className="block text-xs font-bold text-brand-950"
                >
                  Logo Web Sekolah (Sidebar, Beranda, Login &amp; Portal DUDI)
                </label>
                <p className="text-[11px] text-muted">{logoMeta.label}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  ref={logoFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    handleFilePick("logo", e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => logoFileRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-brand-950"
                >
                  <Upload className="w-3 h-3 text-brand-700" />
                  Unggah File
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, logoUrl: DEFAULT_LOGO_URL }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-ink"
                >
                  <RotateCcw className="w-3 h-3" />
                  Default Drive
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      logoUrl: BRANDING_DISABLED_VALUE,
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-muted"
                >
                  <EyeOff className="w-3 h-3" />
                  Ikon Saja
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white px-3 py-2 shrink-0">
                <BrandLogo
                  logoUrl={form.logoUrl}
                  alt="Pratinjau Logo"
                  sizeClass="w-11 h-11"
                  iconClass="w-5 h-5"
                />
                <div className="text-[11px] leading-tight pr-1">
                  <p className="font-extrabold text-brand-950">SIM-Nilai PKL</p>
                  <p className="text-muted text-[10px]">Pratinjau Sidebar</p>
                </div>
              </div>
              <div className="flex-1 w-full space-y-1">
                {form.logoUrl.startsWith("data:image/") ? (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950">
                    <span className="truncate font-medium">
                      Gambar unggahan lokal aktif ({Math.round((form.logoUrl.length * 0.75) / 1024)} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, logoUrl: "" })}
                      className="shrink-0 rounded border border-emerald-400 bg-white px-2 py-0.5 text-[10.5px] font-bold text-emerald-900 hover:bg-emerald-100"
                    >
                      Ganti ke URL
                    </button>
                  </div>
                ) : (
                  <input
                    id="logoUrlInput"
                    type="text"
                    value={isBrandingDisabled(form.logoUrl) ? "" : form.logoUrl}
                    onChange={(e) =>
                      setForm({ ...form, logoUrl: e.target.value })
                    }
                    placeholder={
                      isBrandingDisabled(form.logoUrl)
                        ? "Dinonaktifkan — tempel URL baru atau klik Default Drive"
                        : DEFAULT_LOGO_URL
                    }
                    className="w-full rounded-lg bg-white px-3 py-2 text-xs font-mono text-ink"
                  />
                )}
                {logoUrlInvalid && (
                  <p className="text-[11px] text-red-700 font-medium">
                    URL harus diawali https:// (termasuk link Google Drive) atau
                    hasil unggahan PNG/JPG/WebP.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Kop Surat */}
          <div className="space-y-3 rounded-xl border border-line bg-canvas/60 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label
                  htmlFor="kopUrlInput"
                  className="block text-xs font-bold text-brand-950"
                >
                  Kop Surat Resmi (Rapor Nilai Akhir, Lembar Observasi &amp; Cetak TP DUDI)
                </label>
                <p className="text-[11px] text-muted">{kopMeta.label}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  ref={kopFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    handleFilePick("letterhead", e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => kopFileRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-brand-950"
                >
                  <Upload className="w-3 h-3 text-brand-700" />
                  Unggah File
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      letterheadUrl: DEFAULT_LETTERHEAD_URL,
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-ink"
                >
                  <RotateCcw className="w-3 h-3" />
                  Default Drive
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      letterheadUrl: BRANDING_DISABLED_VALUE,
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-muted"
                >
                  <EyeOff className="w-3 h-3" />
                  Kop Teks
                </button>
              </div>
            </div>

            <div className="space-y-1">
              {form.letterheadUrl.startsWith("data:image/") ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950">
                  <span className="truncate font-medium">
                    Kop surat unggahan lokal aktif ({Math.round((form.letterheadUrl.length * 0.75) / 1024)} KB)
                  </span>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, letterheadUrl: "" })}
                    className="shrink-0 rounded border border-emerald-400 bg-white px-2 py-0.5 text-[10.5px] font-bold text-emerald-900 hover:bg-emerald-100"
                  >
                    Ganti ke URL
                  </button>
                </div>
              ) : (
                <input
                  id="kopUrlInput"
                  type="text"
                  value={
                    isBrandingDisabled(form.letterheadUrl)
                      ? ""
                      : form.letterheadUrl
                  }
                  onChange={(e) =>
                    setForm({ ...form, letterheadUrl: e.target.value })
                  }
                  placeholder={
                    isBrandingDisabled(form.letterheadUrl)
                      ? "Kop teks aktif — tempel URL gambar baru atau klik Default Drive"
                      : DEFAULT_LETTERHEAD_URL
                  }
                  className="w-full rounded-lg bg-white px-3 py-2 text-xs font-mono text-ink"
                />
              )}
              {kopUrlInvalid && (
                <p className="text-[11px] text-red-700 font-medium">
                  URL harus diawali https:// (termasuk link Google Drive) atau
                  hasil unggahan PNG/JPG/WebP.
                </p>
              )}
            </div>

            {/* Live mini-A4 preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-muted">
                  Pratinjau Kop Surat pada Kertas A4:
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                    kopImgState === "loaded"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : kopImgState === "fallback"
                        ? "bg-amber-50 text-amber-900 border-amber-300"
                        : kopImgState === "disabled"
                          ? "bg-slate-100 text-slate-700 border-slate-200"
                          : "bg-sky-50 text-sky-800 border-sky-200"
                  }`}
                >
                  {kopImgState === "loaded"
                    ? "Gambar kop aktif"
                    : kopImgState === "fallback"
                      ? "URL gagal dimuat — fallback kop teks"
                      : kopImgState === "disabled"
                        ? "Mode kop teks"
                        : "Memuat gambar..."}
                </span>
              </div>
              <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-2xs overflow-hidden">
                <PrintLetterhead
                  letterheadUrl={form.letterheadUrl}
                  schoolName={form.schoolName || "SMK Negeri 1 Klungkung"}
                  schoolAddress={form.schoolAddress}
                  title="Daftar Nilai Akhir Praktik Kerja Lapangan (PKL)"
                  subtitle={`Tahun Ajaran ${form.academicYear}`}
                  onImageStateChange={setKopImgState}
                />
              </div>
              <p className="text-[10.5px] text-muted">
                Tip cetak PDF: rasio ideal kop surat ±4,5:1 (lebar penuh A4,
                disarankan ≥ 1400×300 px agar tajam saat dicetak). Jika file
                default Google Drive tidak dapat dijangkau (offline), sistem
                otomatis memakai salinan lokal resmi.
              </p>
            </div>
          </div>

          {isAdminScope && teacherOptions.length > 1 && (
            <label className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/80 px-3.5 py-2.5 text-xs text-brand-950 cursor-pointer">
              <input
                type="checkbox"
                checked={applyBrandingToAll}
                onChange={(e) => setApplyBrandingToAll(e.target.checked)}
                className="mt-0.5 rounded"
              />
              <span>
                <strong>Terapkan logo &amp; kop surat ini ke seluruh akun guru</strong>{" "}
                ({teacherOptions.length} akun). Aturan KKM/identitas NIP masing-masing
                guru tidak ikut tertimpa.
              </span>
            </label>
          )}
        </section>

        <section className="rounded-2xl border border-line card-glass p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-line">
            <School className="w-4 h-4 text-brand-700" />
            <h2 className="text-sm font-extrabold text-ink">
              Identitas Sekolah &amp; Guru (untuk Cetak PDF A4)
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Nama Guru Pembimbing
              </label>
              <input
                required
                value={form.teacherName}
                onChange={(e) =>
                  setForm({ ...form, teacherName: e.target.value })
                }
                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">NIP</label>
              <input
                value={form.teacherNip}
                onChange={(e) => setForm({ ...form, teacherNip: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Nama Sekolah
              </label>
              <input
                required
                value={form.schoolName}
                onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Kota (Titimangsa Tanda Tangan)
              </label>
              <input
                required
                value={form.cityName}
                onChange={(e) => setForm({ ...form, cityName: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Tahun Ajaran
              </label>
              <input
                required
                value={form.academicYear}
                onChange={(e) =>
                  setForm({ ...form, academicYear: e.target.value })
                }
                className="w-full rounded-lg border border-line px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Alamat Sekolah
              </label>
              <input
                value={form.schoolAddress}
                onChange={(e) =>
                  setForm({ ...form, schoolAddress: e.target.value })
                }
                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || logoUrlInvalid || kopUrlInvalid}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient text-white px-5 py-2.5 text-sm font-bold shadow-sm transition-all disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? "Menyimpan & Menyinkronkan..." : "Simpan Pengaturan"}
          </button>
        </div>
      </form>

      {/* Change Password Card */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl border border-line card-glass p-6 space-y-4"
      >
        <div className="flex items-center gap-2 pb-3 border-b border-line">
          <KeyRound className="w-4 h-4 text-brand-700" />
          <div>
            <h2 className="text-sm font-extrabold text-ink">
              Keamanan Akun — Ubah Password Login Anda
            </h2>
            <p className="text-[11px] text-muted">
              Hanya mengubah password akun Anda yang sedang login (sesi lama di
              perangkat lain otomatis dicabut).
              {isAdminScope
                ? " Untuk reset password guru lain, gunakan tombol Reset di menu Kelola Guru & Rekap."
                : ""}
            </p>
          </div>
        </div>

        {pwMsg && (
          <div
            className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
              pwMsg.type === "ok"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-red-300 bg-red-50 text-red-800"
            }`}
          >
            {pwMsg.text}
          </div>
        )}

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Password Saat Ini
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={pwForm.currentPassword}
              onChange={(e) =>
                setPwForm({ ...pwForm, currentPassword: e.target.value })
              }
              className="w-full rounded-lg border border-line px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Password Baru (min. 6)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.newPassword}
              onChange={(e) =>
                setPwForm({ ...pwForm, newPassword: e.target.value })
              }
              className="w-full rounded-lg border border-line px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Ulangi Password Baru
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.confirmPassword}
              onChange={(e) =>
                setPwForm({ ...pwForm, confirmPassword: e.target.value })
              }
              className="w-full rounded-lg border border-line px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPw}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-800 text-brand-900 hover:bg-brand-50 px-4 py-2 text-xs font-bold disabled:opacity-60"
          >
            <KeyRound className="w-3.5 h-3.5" />
            {savingPw ? "Memperbarui..." : "Perbarui Password"}
          </button>
        </div>
      </form>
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
