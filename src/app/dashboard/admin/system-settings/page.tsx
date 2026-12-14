"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  Image as ImageIcon,
  Lock,
  RotateCcw,
  Save,
  School,
  Settings2,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  BRANDING_DISABLED_VALUE,
  DEFAULT_LETTERHEAD_URL,
  DEFAULT_LOGO_URL,
  describeBrandingSource,
  isBrandingDisabled,
  isValidBrandingUrlInput,
} from "@/lib/branding";
import { isValidPortalBaseUrlInput } from "@/lib/portal-url";
import { BrandLogo, PrintLetterhead } from "@/components/BrandImages";

const MAX_UPLOAD_BYTES = 1_500_000;
const ALLOWED_IMAGE_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

interface ResetPreviewPayload {
  deletable: {
    students: number;
    placements: number;
    dudiPartners: number;
    learningObjectives: number;
    indicators: number;
    assessments: number;
    teachingModules: number;
    logbooks: number;
    taskSubmissions: number;
    auditLogs: number;
    masterStudents: number;
    masterTeachers: number;
    masterDudis: number;
    nonAdminTeachers: number;
  };
  preserved: {
    adminAccounts: number;
    adminNames: Array<{ name: string; email: string }>;
    systemSettingsCount: number;
    adminConfigsCount: number;
  };
}

export default function AdminSystemSettingsPage() {
  const router = useRouter();
  const logoFileRef = useRef<HTMLInputElement | null>(null);
  const kopFileRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [kopImgState, setKopImgState] = useState<
    "loading" | "loaded" | "fallback" | "disabled"
  >("loading");

  // Zona Reset / Hapus Data (Item 4)
  const [resetPreview, setResetPreview] = useState<ResetPreviewPayload | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetIncludeMaster, setResetIncludeMaster] = useState(true);
  const [resetIncludeTeachers, setResetIncludeTeachers] = useState(false);
  const [resetPhrase, setResetPhrase] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [showResetPw, setShowResetPw] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const [form, setForm] = useState({
    schoolName: "SMK Negeri 1 Klungkung",
    schoolAddress: "",
    cityName: "Klungkung",
    academicYear: "2026/2027",
    headmasterName: "",
    headmasterNip: "",
    logoUrl: DEFAULT_LOGO_URL,
    letterheadUrl: DEFAULT_LETTERHEAD_URL,
    auditLogMaxCount: 50,
    studentPortalEnabled: true,
    studentPortalShowInterimScore: false,
    portalBaseUrl: "",
  });

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [r, resetRes] = await Promise.all([
        fetch("/api/admin/system-settings", { cache: "no-store" }),
        fetch("/api/admin/system-settings/reset-data", { cache: "no-store" }),
      ]);
      const data = await r.json();
      if (r.ok && data.settings) {
        const s = data.settings;
        setForm({
          schoolName: s.schoolName ?? "SMK Negeri 1 Klungkung",
          schoolAddress: s.schoolAddress ?? "",
          cityName: s.cityName ?? "Klungkung",
          academicYear: s.academicYear ?? "2026/2027",
          headmasterName: s.headmasterName ?? "",
          headmasterNip: s.headmasterNip ?? "",
          logoUrl: s.logoUrl ?? DEFAULT_LOGO_URL,
          letterheadUrl: s.letterheadUrl ?? DEFAULT_LETTERHEAD_URL,
          auditLogMaxCount: Number(s.auditLogMaxCount) || 50,
          studentPortalEnabled: Boolean(s.studentPortalEnabled),
          studentPortalShowInterimScore: Boolean(
            s.studentPortalShowInterimScore
          ),
          portalBaseUrl: s.portalBaseUrl ?? "",
        });
      } else {
        setError(data.error ?? "Gagal memuat pengaturan sistem.");
      }

      if (resetRes.ok) {
        const previewJson = await resetRes.json();
        setResetPreview(previewJson as ResetPreviewPayload);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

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
        `Ukuran file "${file.name}" (${(file.size / 1024 / 1024).toFixed(
          2
        )} MB) melebihi batas 1,5 MB.`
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
    if (!isValidPortalBaseUrlInput(form.portalBaseUrl)) {
      setError(
        "URL Domain Portal harus dikosongkan (otomatis) atau diawali http:// / https:// yang valid."
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/system-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          logoUrl: form.logoUrl.trim() || DEFAULT_LOGO_URL,
          letterheadUrl: form.letterheadUrl.trim() || DEFAULT_LETTERHEAD_URL,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal menyimpan pengaturan sistem.");
        return;
      }
      setNotice(
        data.message ??
          "Pengaturan Sistem berhasil disimpan dan diterapkan ke seluruh akun & dokumen cetak."
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleExecuteReset(e: React.FormEvent) {
    e.preventDefault();
    setResetError(null);
    setNotice(null);

    if (resetPhrase.trim().toUpperCase() !== "HAPUS DATA") {
      setResetError('Ketik tepat "HAPUS DATA" (huruf kapital) untuk melanjutkan.');
      return;
    }
    if (!resetPassword.trim()) {
      setResetError("Masukkan password akun Admin untuk verifikasi.");
      return;
    }

    setResetting(true);
    try {
      const res = await fetch("/api/admin/system-settings/reset-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminPassword: resetPassword,
          confirmPhrase: resetPhrase.trim(),
          includeMasterDatabase: resetIncludeMaster,
          includeNonAdminTeachers: resetIncludeTeachers,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setResetError(json.error ?? "Gagal menghapus data.");
        return;
      }

      setResetModalOpen(false);
      setResetPhrase("");
      setResetPassword("");
      setNotice(
        json.message ??
          "Data PKL berhasil direset. Akun Admin dan pengaturan default tetap aman."
      );
      await loadSettings();
      router.refresh();
    } finally {
      setResetting(false);
    }
  }

  if (loading) {
    return (
      <div className="h-72 bg-white border border-line rounded-2xl animate-pulse" />
    );
  }

  const logoMeta = describeBrandingSource(form.logoUrl, "logo");
  const kopMeta = describeBrandingSource(form.letterheadUrl, "letterhead");
  const logoUrlInvalid = !isValidBrandingUrlInput(form.logoUrl);
  const kopUrlInvalid = !isValidBrandingUrlInput(form.letterheadUrl);

  return (
    <div className="w-full space-y-6">
      <div className="rounded-2xl bg-hero-banner p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100/90">
            Khusus Admin · Konfigurasi Global Web &amp; Sekolah
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Pengaturan Sistem
          </h1>
          <p className="text-xs text-emerald-50/90 max-w-3xl">
            Atur identitas resmi sekolah (Nama, Alamat, Kota Titimangsa, Tahun
            Ajaran, Kepala Sekolah), <strong>Logo Web &amp; Kop Surat A4</strong>,
            batas auto-bersih Log Audit, aktivasi <strong>Portal Murid</strong>, dan{" "}
            <strong>Reset / Hapus Data</strong> untuk pembuatan data baru.
            Pengaturan KKM &amp; predikat berada di menu terpisah{" "}
            <Link href="/dashboard/settings" className="underline font-semibold">
              Pengaturan KKM
            </Link>
            .
          </p>
        </div>
        <Link
          href="/dashboard/settings"
          className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-sky-50 text-brand-950 px-3.5 py-2 text-xs font-bold shadow-xs shrink-0"
        >
          <Settings2 className="w-3.5 h-3.5 text-brand-700" />
          Buka Pengaturan KKM →
        </Link>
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

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-6 space-y-6">
            {/* 1. Identitas Resmi Sekolah & Kepala Sekolah */}
        <section className="rounded-2xl border border-line card-glass p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-line">
            <School className="w-4 h-4 text-brand-700" />
            <div>
              <h2 className="text-sm font-extrabold text-ink">
                Identitas Sekolah, Titimangsa &amp; Kepala Sekolah
              </h2>
              <p className="text-[11px] text-muted">
                Otomatis berlaku untuk semua guru pembimbing dan seluruh dokumen
                cetak PDF / Word (`.doc`).
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Nama Sekolah *
              </label>
              <input
                required
                value={form.schoolName}
                onChange={(e) =>
                  setForm({ ...form, schoolName: e.target.value })
                }
                placeholder="SMK Negeri 1 Klungkung"
                className="w-full rounded-xl bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Kota (Titimangsa Tanda Tangan) *
              </label>
              <input
                required
                value={form.cityName}
                onChange={(e) => setForm({ ...form, cityName: e.target.value })}
                placeholder="Klungkung"
                className="w-full rounded-xl bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Tahun Ajaran *
              </label>
              <input
                required
                value={form.academicYear}
                onChange={(e) =>
                  setForm({ ...form, academicYear: e.target.value })
                }
                placeholder="2026/2027"
                className="w-full rounded-xl bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Alamat Lengkap Sekolah
              </label>
              <input
                value={form.schoolAddress}
                onChange={(e) =>
                  setForm({ ...form, schoolAddress: e.target.value })
                }
                placeholder="Jl. Teratai No. ..., Klungkung, Bali"
                className="w-full rounded-xl bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Nama Kepala Sekolah (opsional untuk pengesahan modul/rapor)
              </label>
              <input
                value={form.headmasterName}
                onChange={(e) =>
                  setForm({ ...form, headmasterName: e.target.value })
                }
                placeholder="Kosongkan jika tidak dicantumkan"
                className="w-full rounded-xl bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                NIP Kepala Sekolah (opsional)
              </label>
              <input
                value={form.headmasterNip}
                onChange={(e) =>
                  setForm({ ...form, headmasterNip: e.target.value })
                }
                placeholder="1970..."
                className="w-full rounded-xl bg-white px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>
        </section>

        {/* 3. Kebijakan Log Audit & Portal Murid */}
        <section className="rounded-2xl border border-line card-glass p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-line">
            <ShieldCheck className="w-4 h-4 text-brand-700" />
            <div>
              <h2 className="text-sm font-extrabold text-ink">
                Kebijakan Log Audit &amp; Portal Murid (`/murid`)
              </h2>
              <p className="text-[11px] text-muted">
                Kontrol pemangkasan otomatis log aktivitas sekolah dan akses
                portal mandiri murid PKL.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-start">
            <div className="rounded-xl border border-line bg-white p-4 space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-brand-950">
                <History className="w-3.5 h-3.5 text-brand-700" />
                Batas Maksimal Log Audit Sekolah (Auto-Prune)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={form.auditLogMaxCount}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      auditLogMaxCount: Math.max(
                        10,
                        Math.min(500, Number(e.target.value) || 50)
                      ),
                    })
                  }
                  className="w-24 rounded-lg bg-white px-3 py-1.5 text-sm font-mono font-bold tabular-nums"
                />
                <span className="text-xs text-muted">log terbaru (default 50)</span>
              </div>
              <p className="text-[11px] text-muted leading-relaxed">
                Setiap aktivitas baru dicatat, log terlama di luar batas ini akan
                otomatis dihapus agar database tetap ringan.
              </p>
            </div>

            <div className="rounded-xl border border-line bg-white p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-brand-950">
                <Users className="w-3.5 h-3.5 text-brand-700" />
                Kontrol Portal Murid (`/murid`)
              </div>
              <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.studentPortalEnabled}
                  onChange={(e) =>
                    setForm({ ...form, studentPortalEnabled: e.target.checked })
                  }
                  className="mt-0.5 rounded"
                />
                <span>
                  <strong className="text-ink block">
                    Aktifkan Portal Murid (NIS + PIN 6-Digit)
                  </strong>
                  <span className="text-[11px] text-muted">
                    Murid dapat melihat jadwal DUDI, target TP, modul 6 bulan
                    (tanpa kunci jawaban), dan mengisi Jurnal Harian &amp;
                    Refleksi.
                  </span>
                </span>
              </label>

              {form.studentPortalEnabled && (
                <label className="flex items-start gap-2.5 text-xs cursor-pointer pl-6">
                  <input
                    type="checkbox"
                    checked={form.studentPortalShowInterimScore}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        studentPortalShowInterimScore: e.target.checked,
                      })
                    }
                    className="mt-0.5 rounded"
                  />
                  <span>
                    <strong className="text-ink block">
                      Tampilkan Nilai Sementara Sebelum Finalisasi
                    </strong>
                    <span className="text-[11px] text-muted">
                      Jika dimatikan (direkomendasikan), murid hanya melihat nilai
                      akhir setelah rapor difinalisasi Guru.
                    </span>
                  </span>
                </label>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-white p-4 space-y-2">
            <label className="block text-xs font-bold text-brand-950">
              Domain / URL Portal Publik (Opsional — Kosongkan untuk Otomatis Mengikuti Domain Aktif)
            </label>
            <input
              value={form.portalBaseUrl}
              onChange={(e) =>
                setForm({ ...form, portalBaseUrl: e.target.value })
              }
              placeholder="Otomatis mengikuti domain browser (atau isi mis. https://pkl.smkn1klungkung.sch.id)"
              className="w-full rounded-xl bg-white px-3 py-2 text-xs font-mono"
            />
            <p className="text-[11px] text-muted leading-relaxed">
              Saat dikosongkan, seluruh tautan <strong>Portal Murid</strong> (<code>/murid</code>) dan{" "}
              <strong>Magic Link DUDI</strong> (<code>/dudi/...</code>) otomatis menyesuaikan domain/URL web yang sedang dibuka (termasuk domain hosting, Cloudflare Tunnel, atau IP lokal). Isi hanya jika Admin mencetak kartu dari <code>localhost</code> namun ingin tautan tercetak mengarah ke domain tetap.
            </p>
          </div>
        </section>

        {/* 2. Logo Web & Kop Surat Resmi */}
          </div>
          <div className="xl:col-span-6 space-y-6">
        <section className="rounded-2xl border border-line card-glass p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-line">
            <ImageIcon className="w-4 h-4 text-brand-700" />
            <div>
              <h2 className="text-sm font-extrabold text-ink">
                Logo Web &amp; Kop Surat Resmi (Cetak PDF A4 &amp; Word .doc)
              </h2>
              <p className="text-[11px] text-muted">
                Hanya Admin yang dapat mengubah Logo &amp; Kop Surat sekolah.
                Mendukung link <strong>Google Drive</strong>, URL HTTPS langsung,
                atau upload PNG/JPG/WebP (maks. 1,5 MB).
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
                  htmlFor="sysLogoUrl"
                  className="block text-xs font-bold text-brand-950"
                >
                  Logo Web Sekolah (Sidebar, Beranda, Login, Portal DUDI &amp; Murid)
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
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white hover:bg-sky-50 text-sky-900 px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <Upload className="w-3 h-3" />
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, logoUrl: DEFAULT_LOGO_URL }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-slate-50 text-ink px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <RotateCcw className="w-3 h-3" />
                  Default
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, logoUrl: BRANDING_DISABLED_VALUE }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-amber-50 text-muted hover:text-amber-900 px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <EyeOff className="w-3 h-3" />
                  Tanpa Gambar
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="shrink-0 flex items-center gap-2 rounded-xl border border-line bg-white p-2">
                <BrandLogo
                  logoUrl={logoUrlInvalid ? BRANDING_DISABLED_VALUE : form.logoUrl}
                  alt="Pratinjau Logo Sekolah"
                  sizeClass="w-12 h-12"
                  iconClass="w-6 h-6"
                />
                <span className="text-[10px] font-semibold text-muted pr-1">
                  Pratinjau
                </span>
              </div>
              <input
                id="sysLogoUrl"
                type="text"
                value={
                  isBrandingDisabled(form.logoUrl)
                    ? ""
                    : form.logoUrl.startsWith("data:")
                      ? "[Gambar Logo Terunggah Lokal — siap disimpan]"
                      : form.logoUrl
                }
                readOnly={form.logoUrl.startsWith("data:")}
                onChange={(e) =>
                  setForm({ ...form, logoUrl: e.target.value })
                }
                placeholder="https://drive.google.com/file/d/.../view?usp=drive_link"
                className={`flex-1 rounded-xl bg-white px-3 py-2 text-xs font-mono ${
                  logoUrlInvalid ? "border-red-400 bg-red-50/40" : ""
                }`}
              />
            </div>
          </div>

          {/* Kop Surat */}
          <div className="space-y-3 rounded-xl border border-line bg-canvas/60 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label
                  htmlFor="sysKopUrl"
                  className="block text-xs font-bold text-brand-950"
                >
                  Kop Surat Resmi Cetak PDF A4 &amp; Word (`.doc`)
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
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white hover:bg-sky-50 text-sky-900 px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <Upload className="w-3 h-3" />
                  Upload File Kop
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      letterheadUrl: DEFAULT_LETTERHEAD_URL,
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-slate-50 text-ink px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <RotateCcw className="w-3 h-3" />
                  Default
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      letterheadUrl: BRANDING_DISABLED_VALUE,
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-amber-50 text-muted hover:text-amber-900 px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <EyeOff className="w-3 h-3" />
                  Kop Teks Biasa
                </button>
              </div>
            </div>

            <input
              id="sysKopUrl"
              type="text"
              value={
                isBrandingDisabled(form.letterheadUrl)
                  ? ""
                  : form.letterheadUrl.startsWith("data:")
                    ? "[Gambar Kop Surat Terunggah Lokal — siap disimpan]"
                    : form.letterheadUrl
              }
              readOnly={form.letterheadUrl.startsWith("data:")}
              onChange={(e) =>
                setForm({ ...form, letterheadUrl: e.target.value })
              }
              placeholder="https://drive.google.com/file/d/.../view?usp=drive_link"
              className={`w-full rounded-xl bg-white px-3 py-2 text-xs font-mono ${
                kopUrlInvalid ? "border-red-400 bg-red-50/40" : ""
              }`}
            />

            <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-2xs space-y-2">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted">
                <span>Pratinjau Kop Surat pada Kertas A4</span>
                <span>
                  {kopImgState === "loaded"
                    ? "Gambar kop dimuat"
                    : kopImgState === "fallback"
                      ? "Fallback offline / teks"
                      : kopImgState === "disabled"
                        ? "Kop teks aktif"
                        : "Memuat..."}
                </span>
              </div>
              <PrintLetterhead
                letterheadUrl={
                  kopUrlInvalid ? BRANDING_DISABLED_VALUE : form.letterheadUrl
                }
                schoolName={form.schoolName || "SMK Negeri 1 Klungkung"}
                schoolAddress={form.schoolAddress}
                title="DAFTAR NILAI PRAKTIK KERJA LAPANGAN (PKL)"
                subtitle={`Tahun Ajaran ${form.academicYear || "2026/2027"}`}
                onImageStateChange={setKopImgState}
              />
            </div>
          </div>
        </section>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient text-white px-6 py-2.5 text-sm font-bold shadow-sm transition-all disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? "Menyimpan..." : "Simpan Pengaturan Sistem"}
          </button>
        </div>
      </form>

      {/* 4. Zona Reset / Hapus Data untuk Pembuatan Data Baru */}
      <section className="rounded-2xl border-2 border-red-200 bg-white/95 p-6 space-y-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-red-100">
          <div className="flex items-start gap-2.5">
            <span className="p-2 rounded-xl bg-red-50 border border-red-200 text-red-700 shrink-0">
              <Trash2 className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-red-950">
                Hapus Data / Reset Data Sekolah (Mulai Tahun Ajaran atau Data Baru)
              </h2>
              <p className="text-[11px] text-muted mt-0.5">
                Menghapus data operasional PKL (murid, penempatan DUDI, mitra DUDI, TP/rubrik,
                nilai, modul ajar, jurnal, dan opsional Database Master / akun guru) agar siap
                diisi data baru. <strong>Akun Administrator dan pengaturan default sekolah tidak terhapus.</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setResetError(null);
              setResetPhrase("");
              setResetPassword("");
              setResetModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 text-xs font-bold shadow-xs shrink-0 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Hapus Data Sekolah
          </button>
        </div>

        <div className="grid xl:grid-cols-12 gap-4 items-stretch">
          <div className="xl:col-span-7 rounded-xl border border-red-200/80 bg-red-50/45 p-4 space-y-2.5">
            <p className="text-xs font-bold text-red-950 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
              Ringkasan Data Saat Ini yang Dapat Direset
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="rounded-lg bg-white border border-red-100 px-3 py-2">
                <p className="text-[10px] font-semibold text-muted">Murid &amp; Nilai</p>
                <p className="text-base font-extrabold text-red-900 tabular-nums">
                  {resetPreview?.deletable.students ?? 0}
                </p>
                <p className="text-[10px] text-muted tabular-nums">
                  {resetPreview?.deletable.assessments ?? 0} penilaian
                </p>
              </div>
              <div className="rounded-lg bg-white border border-red-100 px-3 py-2">
                <p className="text-[10px] font-semibold text-muted">Mitra DUDI &amp; Rotasi</p>
                <p className="text-base font-extrabold text-red-900 tabular-nums">
                  {resetPreview?.deletable.dudiPartners ?? 0}
                </p>
                <p className="text-[10px] text-muted tabular-nums">
                  {resetPreview?.deletable.placements ?? 0} penempatan
                </p>
              </div>
              <div className="rounded-lg bg-white border border-red-100 px-3 py-2">
                <p className="text-[10px] font-semibold text-muted">TP, Rubrik &amp; Modul</p>
                <p className="text-base font-extrabold text-red-900 tabular-nums">
                  {resetPreview?.deletable.learningObjectives ?? 0}
                </p>
                <p className="text-[10px] text-muted tabular-nums">
                  {resetPreview?.deletable.teachingModules ?? 0} modul ajar
                </p>
              </div>
              <div className="rounded-lg bg-white border border-red-100 px-3 py-2">
                <p className="text-[10px] font-semibold text-muted">Database Master</p>
                <p className="text-base font-extrabold text-red-900 tabular-nums">
                  {(resetPreview?.deletable.masterStudents ?? 0) +
                    (resetPreview?.deletable.masterDudis ?? 0) +
                    (resetPreview?.deletable.masterTeachers ?? 0)}
                </p>
                <p className="text-[10px] text-muted tabular-nums">
                  {resetPreview?.deletable.nonAdminTeachers ?? 0} akun guru
                </p>
              </div>
            </div>
          </div>

          <div className="xl:col-span-5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2">
            <p className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-700" />
              Data yang Tetap Aman &amp; Tidak Terhapus
            </p>
            <ul className="text-[11.5px] text-emerald-900 space-y-1 leading-relaxed">
              <li>
                • <strong>{resetPreview?.preserved.adminAccounts ?? 1} Akun Administrator Sekolah</strong>{" "}
                {resetPreview?.preserved.adminNames.length
                  ? `(${resetPreview.preserved.adminNames.map((a) => a.name).join(", ")})`
                  : ""}
              </li>
              <li>
                • <strong>Identitas Sekolah &amp; Branding Default</strong> (Nama Sekolah, Kota,
                Tahun Ajaran, Logo Web, Kop Surat A4)
              </li>
              <li>
                • <strong>Pengaturan Sistem &amp; Default KKM</strong> ({resetPreview?.preserved.systemSettingsCount ?? 0}{" "}
                konfigurasi termasuk URL Portal &amp; Kunci API AI Gemini)
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Modal Konfirmasi 2-Langkah Hapus Data */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-red-300 max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="h-1.5 w-full bg-red-600" />
            <form onSubmit={handleExecuteReset} className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span className="p-2 rounded-xl bg-red-50 border border-red-200 text-red-700 shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold text-red-950">
                      Konfirmasi Hapus Data Sekolah
                    </h3>
                    <p className="text-[11px] text-muted mt-0.5">
                      Tindakan ini permanen. Akun Admin dan pengaturan default tetap dipertahankan.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setResetModalOpen(false)}
                  className="p-1.5 rounded-lg text-muted hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {resetError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                  {resetError}
                </div>
              )}

              <div className="rounded-xl border border-line bg-canvas/50 p-3.5 space-y-2.5 text-xs">
                <p className="font-bold text-brand-950">Cakupan Data yang Akan Dihapus:</p>
                <label className="flex items-start gap-2 text-ink">
                  <input type="checkbox" checked readOnly className="mt-0.5" />
                  <span>
                    <strong>Data Operasional PKL</strong> ({resetPreview?.deletable.students ?? 0} murid aktif,{" "}
                    {resetPreview?.deletable.dudiPartners ?? 0} mitra DUDI,{" "}
                    {resetPreview?.deletable.learningObjectives ?? 0} TP/rubrik,{" "}
                    {resetPreview?.deletable.assessments ?? 0} penilaian,{" "}
                    {resetPreview?.deletable.teachingModules ?? 0} modul ajar, jurnal &amp; tugas murid)
                  </span>
                </label>

                <label className="flex items-start gap-2 text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={resetIncludeMaster}
                    onChange={(e) => setResetIncludeMaster(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Database Induk Sekolah (Master)</strong> ({resetPreview?.deletable.masterStudents ?? 0} data murid master,{" "}
                    {resetPreview?.deletable.masterTeachers ?? 0} data guru master,{" "}
                    {resetPreview?.deletable.masterDudis ?? 0} data DUDI master)
                  </span>
                </label>

                <label className="flex items-start gap-2 text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={resetIncludeTeachers}
                    onChange={(e) => setResetIncludeTeachers(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Hapus Juga Akun Login Guru Pembimbing (Non-Admin)</strong> (
                    {resetPreview?.deletable.nonAdminTeachers ?? 0} akun guru) —{" "}
                    <span className="text-emerald-800 font-semibold">
                      Akun Admin TIDAK ikut terhapus
                    </span>
                  </span>
                </label>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Ketik <code className="bg-red-50 text-red-800 px-1.5 py-0.5 rounded font-mono">HAPUS DATA</code> untuk konfirmasi *
                  </label>
                  <input
                    required
                    value={resetPhrase}
                    onChange={(e) => setResetPhrase(e.target.value)}
                    placeholder="HAPUS DATA"
                    className="w-full rounded-xl bg-white px-3 py-2 text-xs font-mono font-bold uppercase tracking-wider"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Password Akun Administrator Anda *
                  </label>
                  <div className="relative">
                    <input
                      type={showResetPw ? "text" : "password"}
                      required
                      value={resetPassword}
                      onChange={(e) => setResetPassword(e.target.value)}
                      placeholder="Masukkan password Admin..."
                      className="w-full rounded-xl bg-white pl-3 pr-10 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPw((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink"
                      aria-label={showResetPw ? "Sembunyikan password" : "Tampilkan password"}
                    >
                      {showResetPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setResetModalOpen(false)}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-semibold hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={
                    resetting ||
                    resetPhrase.trim().toUpperCase() !== "HAPUS DATA" ||
                    !resetPassword.trim()
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {resetting ? "Menghapus Data..." : "Konfirmasi Hapus Data Sekarang"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
