"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Save,
  Trash2,
  User,
  XCircle,
} from "lucide-react";
import { SignaturePadField } from "@/components/SignaturePadField";

interface ProfileData {
  id: string;
  name: string;
  nip: string;
  email: string;
  username: string;
  phone: string;
  avatarUrl: string;
  signatureUrl: string;
  role: "ADMIN" | "TEACHER";
}

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

  const [profile, setProfile] = useState<ProfileData>({
    id: "",
    name: "",
    nip: "",
    email: "",
    username: "",
    phone: "",
    avatarUrl: "",
    signatureUrl: "",
    role: "TEACHER",
  });

  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      try {
        const res = await fetch("/api/profile", { cache: "no-store" });
        const data = await res.json();
        if (res.ok && data.profile) {
          setProfile(data.profile);
        }
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  function handleAvatarFile(file: File | null) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setFeedback({
        type: "err",
        msg: "Foto profil hanya mendukung format PNG, JPG, atau WEBP.",
      });
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setFeedback({
        type: "err",
        msg: "Ukuran foto profil maksimal 1,5 MB.",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProfile((prev) => ({ ...prev, avatarUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          nip: profile.nip,
          email: profile.email,
          username: profile.username,
          phone: profile.phone,
          avatarUrl: profile.avatarUrl,
          signatureUrl: profile.signatureUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          msg: data.error ?? "Gagal menyimpan profil.",
        });
        return;
      }
      if (data.profile) setProfile(data.profile);
      setFeedback({
        type: "ok",
        msg: "Profil & tanda tangan digital berhasil disimpan.",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setFeedback({
        type: "err",
        msg: "Konfirmasi password baru tidak sama.",
      });
      return;
    }
    setChangingPass(true);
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
        setFeedback({
          type: "err",
          msg: data.error ?? "Gagal mengganti password.",
        });
        return;
      }
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setFeedback({
        type: "ok",
        msg: data.message ?? "Password berhasil diperbarui.",
      });
    } finally {
      setChangingPass(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 rounded-2xl bg-white border border-line animate-pulse" />
        <div className="h-96 rounded-2xl bg-white border border-line animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-brand-gradient text-white p-6 shadow-md">
        <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100">
          Identitas &amp; Tanda Tangan Resmi
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">
          Profil Saya ({profile.role === "ADMIN" ? "Admin Sekolah" : "Guru Pembimbing"})
        </h1>
        <p className="text-xs text-sky-100/90 mt-1 max-w-2xl">
          Kelola foto profil, username login alternatif, identitas akun, password,{" "}
          {profile.role === "ADMIN"
            ? "serta tanda tangan elektronik Administrator Sekolah (jika diperlukan pengesahan dokumen)."
            : "serta tanda tangan digital Guru Pembimbing PKL untuk Modul Ajar, Daftar Nilai Akhir, dan Cetak TP per DUDI."}
        </p>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
            feedback.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-red-50 border-red-200 text-red-900"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Identity + Signature Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-8 bg-white rounded-2xl border border-line p-6 space-y-5 shadow-2xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-line">
            <div className="relative w-20 h-20 shrink-0">
              {profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt="Foto Profil"
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-line bg-slate-50"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-brand-gradient text-white flex items-center justify-center text-2xl font-extrabold shadow-xs">
                  {profile.name.trim().charAt(0).toUpperCase() || "G"}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div>
                <h2 className="text-sm font-bold text-brand-950 flex items-center gap-1.5">
                  <User className="w-4 h-4 text-brand-700" />
                  Foto Profil Pengguna
                </h2>
                <p className="text-[11px] text-muted">
                  Format PNG/JPG/WEBP maksimal 1,5 MB. Ditampilkan pada menu profil sidebar.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-line bg-white hover:bg-sky-50 px-3 py-1.5 text-xs font-semibold text-ink">
                  <Camera className="w-3.5 h-3.5 text-brand-700" />
                  Unggah / Ganti Foto
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      handleAvatarFile(e.target.files?.[0] ?? null);
                      e.target.value = "";
                    }}
                  />
                </label>
                {profile.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setProfile({ ...profile, avatarUrl: "" })}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-800"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus Foto
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Nama Lengkap &amp; Gelar *
              </label>
              <input
                required
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                NIP / NUPTK
              </label>
              <input
                value={profile.nip}
                onChange={(e) => setProfile({ ...profile, nip: e.target.value })}
                placeholder="19xxxxxxxxxxxxxx"
                className="w-full rounded-xl px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Email Login *
              </label>
              <input
                required
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Username Alternatif (Opsional)
              </label>
              <input
                value={profile.username}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    username: e.target.value.replace(/[^a-zA-Z0-9._-]/g, "").toLowerCase(),
                  })
                }
                placeholder="mis. ferry.dkv"
                className="w-full rounded-xl px-3 py-2 text-sm font-mono"
              />
              <p className="text-[11px] text-muted mt-1">
                Bisa dipakai login selain email (huruf kecil, angka, titik, `_`, `-`).
              </p>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink mb-1">
                No. HP / WhatsApp (Opsional)
              </label>
              <input
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                placeholder="0812xxxxxxxx"
                className="w-full rounded-xl px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <SignaturePadField
            label={
              profile.role === "ADMIN"
                ? "Tanda Tangan Digital Administrator Sekolah (Opsional)"
                : "Tanda Tangan Digital Guru Pembimbing PKL (Fleksibel)"
            }
            value={profile.signatureUrl}
            onChange={(val) => setProfile({ ...profile, signatureUrl: val ?? "" })}
            helperText={
              profile.role === "ADMIN"
                ? "Gambar atau unggah TTD (PNG/JPG/WEBP transparan disarankan) khusus untuk keperluan administrasi sekolah."
                : "Gambar atau unggah TTD (PNG/JPG/WEBP transparan disarankan). Otomatis tampil pada Cetak PDF & Unduh Word (.doc) Modul Ajar PKL, Daftar Nilai Akhir, dan Cetak TP per DUDI."
            }
          />

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient text-white px-5 py-2.5 text-sm font-bold shadow-sm disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? "Menyimpan..." : "Simpan Perubahan Profil"}
            </button>
          </div>
        </form>

        {/* Change Password Panel */}
        <form
          onSubmit={handleChangePassword}
          className="lg:col-span-4 bg-white rounded-2xl border border-line p-6 space-y-4 shadow-2xs"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-line">
            <KeyRound className="w-4 h-4 text-brand-700" />
            <h2 className="text-sm font-bold text-brand-950">Ganti Password</h2>
          </div>
          <p className="text-[11px] text-muted leading-relaxed">
            Mengganti password akan langsung mencabut sesi login yang aktif di perangkat lain.
          </p>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Password Saat Ini *
            </label>
            <div className="relative">
              <input
                type={showCurrentPw ? "text" : "password"}
                required
                value={pwForm.currentPassword}
                onChange={(e) =>
                  setPwForm({ ...pwForm, currentPassword: e.target.value })
                }
                className="w-full rounded-xl pl-3 pr-10 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPw((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink"
                aria-label="Toggle password saat ini"
              >
                {showCurrentPw ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Password Baru (Min. 6 Karakter) *
            </label>
            <div className="relative">
              <input
                type={showNewPw ? "text" : "password"}
                required
                minLength={6}
                value={pwForm.newPassword}
                onChange={(e) =>
                  setPwForm({ ...pwForm, newPassword: e.target.value })
                }
                className="w-full rounded-xl pl-3 pr-10 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowNewPw((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink"
                aria-label="Toggle password baru"
              >
                {showNewPw ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Ulangi Password Baru *
            </label>
            <div className="relative">
              <input
                type={showConfirmPw ? "text" : "password"}
                required
                minLength={6}
                value={pwForm.confirmPassword}
                onChange={(e) =>
                  setPwForm({ ...pwForm, confirmPassword: e.target.value })
                }
                className="w-full rounded-xl pl-3 pr-10 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPw((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink"
                aria-label="Toggle konfirmasi password baru"
              >
                {showConfirmPw ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={changingPass}
            className="w-full rounded-xl border border-brand-700 bg-sky-50 hover:bg-sky-100 text-brand-950 py-2.5 text-xs font-bold transition-colors disabled:opacity-60"
          >
            {changingPass ? "Memproses..." : "Perbarui Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
