"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, Mail, AlertCircle, Eye, EyeOff } from "lucide-react";
import { BrandLogo } from "./BrandImages";

export function LoginFormClient({ logoUrl }: { logoUrl?: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Gagal login. Periksa kembali kredensial Anda.");
        return;
      }
      const target =
        data.teacher?.role === "ADMIN" ? "/dashboard/admin" : "/dashboard";
      router.push(target);
      router.refresh();
    } catch {
      setError("Koneksi ke server gagal. Pastikan server lokal sedang berjalan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-dot-subtle relative overflow-hidden flex flex-col justify-center px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 bg-sky-200/35 morph-orb"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 bg-emerald-200/35 morph-orb"
      />
      <div className="relative max-w-md w-full mx-auto space-y-6 morph-view">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Beranda
          </Link>
          <Link
            href="/murid"
            className="text-xs font-bold text-brand-800 hover:underline"
          >
            Portal Murid →
          </Link>
        </div>

        <div className="rounded-2xl border border-line card-glass overflow-hidden">
          <div className="h-1.5 w-full bg-accent-strip" />
          <div className="p-6 sm:p-7 space-y-6">
            <div className="flex items-center gap-3">
              <BrandLogo
                logoUrl={logoUrl}
                alt="Logo Sekolah"
                sizeClass="w-11 h-11"
                iconClass="w-5.5 h-5.5"
                className="shadow-sm"
              />
              <div>
                <h1 className="text-lg font-extrabold text-brand-950 leading-tight">
                  Masuk Admin &amp; Guru Pembimbing
                </h1>
                <p className="text-xs text-muted">
                  SIM-Nilai PKL SMK · Panduan 2026
                </p>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Email Sekolah atau Username
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="email"
                    type="text"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@smk.sch.id atau username"
                    className="w-full rounded-xl border border-line bg-white pl-10 pr-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-700/25 focus:border-brand-700"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full rounded-xl border border-line bg-white pl-10 pr-11 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-700/25 focus:border-brand-700"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-muted hover:text-brand-950 hover:bg-slate-100 transition-colors"
                    aria-label={
                      showPassword
                        ? "Sembunyikan password"
                        : "Tampilkan password"
                    }
                    aria-pressed={showPassword}
                    title={
                      showPassword
                        ? "Sembunyikan password"
                        : "Tampilkan password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-brand-gradient text-white py-2.5 text-sm font-bold morph-btn disabled:opacity-60"
              >
                {loading ? "Memverifikasi..." : "Masuk ke Dashboard"}
              </button>
            </form>
          </div>
        </div>

        <p className="text-center text-xs text-muted">
          Instruktur DUDI tidak login di halaman ini — gunakan{" "}
          <strong>Magic Link + PIN 6-digit</strong> dari Guru Pembimbing.
        </p>
      </div>
    </div>
  );
}
