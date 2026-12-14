"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  History,
  Image as ImageIcon,
  RotateCcw,
  Save,
  School,
  Settings2,
  ShieldCheck,
  Upload,
  Users,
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
      const r = await fetch("/api/admin/system-settings", { cache: "no-store" });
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
    <div className="max-w-4xl space-y-6">
      <div className="rounded-2xl bg-hero-banner p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100/90">
            Khusus Admin · Konfigurasi Global Web &amp; Sekolah
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Pengaturan Sistem
          </h1>
          <p className="text-xs text-emerald-50/90 max-w-2xl">
            Atur identitas resmi sekolah (Nama, Alamat, Kota Titimangsa, Tahun
            Ajaran, Kepala Sekolah), <strong>Logo Web &amp; Kop Surat A4</strong>,
            batas auto-bersih Log Audit, dan aktivasi <strong>Portal Murid</strong>.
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

        {/* 2. Logo Web & Kop Surat Resmi */}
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
    </div>
  );
}
