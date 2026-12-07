"use client";

import { useEffect, useMemo, useState } from "react";
import { GraduationCap } from "lucide-react";
import { buildBrandingImageCandidates } from "@/lib/branding";

interface BrandLogoProps {
  logoUrl?: string | null;
  alt?: string;
  /** Ukuran wrapper Tailwind, mis. "w-9 h-9" */
  sizeClass?: string;
  /** Ukuran ikon fallback */
  iconClass?: string;
  className?: string;
}

/**
 * Logo sekolah/aplikasi dengan fallback berantai:
 * Drive thumbnail -> lh3 -> Drive uc -> /branding/default-logo.png -> ikon GraduationCap.
 */
export function BrandLogo({
  logoUrl,
  alt = "Logo Sekolah",
  sizeClass = "w-9 h-9",
  iconClass = "w-5 h-5",
  className = "",
}: BrandLogoProps) {
  const candidates = useMemo(
    () => buildBrandingImageCandidates(logoUrl, "logo"),
    [logoUrl]
  );
  const key = candidates.join("|");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setAttempt(0);
  }, [key]);

  const currentSrc = candidates[attempt] ?? null;

  if (!currentSrc) {
    return (
      <div
        className={`${sizeClass} rounded-xl bg-brand-gradient text-white flex items-center justify-center shrink-0 shadow-xs ${className}`}
      >
        <GraduationCap className={iconClass} />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-xl bg-white border border-line/80 p-0.5 flex items-center justify-center shrink-0 shadow-xs overflow-hidden ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={currentSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        decoding="async"
        className="w-full h-full object-contain"
        onError={() => setAttempt((prev) => prev + 1)}
      />
    </div>
  );
}

interface PrintLetterheadProps {
  letterheadUrl?: string | null;
  schoolName: string;
  schoolAddress?: string | null;
  title: string;
  subtitle?: string | null;
  /** Callback opsional untuk menandai status muat gambar (berguna di halaman Pengaturan) */
  onImageStateChange?: (state: "loading" | "loaded" | "fallback" | "disabled") => void;
}

/**
 * Kop Surat resmi A4 untuk seluruh halaman cetak PDF.
 * - Jika gambar kop surat aktif & berhasil dimuat: tampil penuh selebar area cetak
 *   tanpa menggandakan teks nama/alamat sekolah (karena kop resmi sudah memuatnya
 *   beserta garis bawah kop).
 * - Jika dinonaktifkan ("NONE") atau semua kandidat gagal dimuat: otomatis beralih
 *   ke kop teks resmi berbatas garis bawah tebal.
 */
export function PrintLetterhead({
  letterheadUrl,
  schoolName,
  schoolAddress,
  title,
  subtitle,
  onImageStateChange,
}: PrintLetterheadProps) {
  const candidates = useMemo(
    () => buildBrandingImageCandidates(letterheadUrl, "letterhead"),
    [letterheadUrl]
  );
  const key = candidates.join("|");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setAttempt(0);
    if (candidates.length === 0) {
      onImageStateChange?.("disabled");
    } else {
      onImageStateChange?.("loading");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const currentSrc = candidates[attempt] ?? null;

  return (
    <header className="mb-4 text-center">
      {currentSrc ? (
        <div className="mb-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentSrc}
            alt={`Kop Surat ${schoolName}`}
            referrerPolicy="no-referrer"
            className="w-full h-auto max-h-[36mm] object-contain mx-auto block"
            style={{
              WebkitPrintColorAdjust: "exact",
              printColorAdjust: "exact",
            }}
            onLoad={() => onImageStateChange?.("loaded")}
            onError={() => {
              if (attempt + 1 >= candidates.length) {
                onImageStateChange?.("fallback");
              }
              setAttempt((prev) => prev + 1);
            }}
          />
        </div>
      ) : (
        <div className="border-b-2 border-slate-900 pb-2 mb-2.5">
          <p className="text-[11.5pt] font-extrabold uppercase tracking-wide text-slate-900">
            {schoolName}
          </p>
          {schoolAddress && (
            <p className="text-[8.5pt] text-slate-700 mt-0.5">{schoolAddress}</p>
          )}
        </div>
      )}

      <h1 className="text-[12pt] font-extrabold uppercase tracking-wider text-slate-900 leading-snug">
        {title}
      </h1>
      {subtitle && (
        <p className="text-[8.5pt] text-slate-700 mt-0.5">{subtitle}</p>
      )}
    </header>
  );
}
