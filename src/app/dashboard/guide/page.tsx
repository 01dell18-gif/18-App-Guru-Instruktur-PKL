"use client";

import { useEffect, useState } from "react";
import { BookOpenCheck } from "lucide-react";
import { RoleGuidePanel, type PortalGuideRole } from "@/components/RoleGuidePanel";

export default function DashboardGuidePage() {
  const [roleTab, setRoleTab] = useState<PortalGuideRole>("TEACHER");

  useEffect(() => {
    async function detectRole() {
      try {
        const res = await fetch("/api/profile", { cache: "no-store" });
        const data = await res.json();
        if (res.ok && data.profile?.role === "ADMIN") {
          setRoleTab("ADMIN");
        }
      } catch {
        // fallback TEACHER
      }
    }
    detectRole();
  }, []);

  const tabs: Array<{ id: PortalGuideRole; label: string }> = [
    { id: "ADMIN", label: "Alur Admin Sekolah" },
    { id: "TEACHER", label: "Alur Guru Pembimbing" },
    { id: "INSTRUCTOR", label: "Alur Instruktur DUDI" },
    { id: "STUDENT", label: "Alur Murid PKL" },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-hero-banner p-6 text-white shadow-md">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-sky-100">
          <BookOpenCheck className="w-4 h-4" />
          Panduan Resmi Penggunaan Aplikasi (Panduan.md · SMK PKL 2026)
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight mt-1">
          Panduan Alur Kerja Lengkap PKL (Admin, Guru, DUDI &amp; Murid)
        </h1>
        <p className="text-xs text-emerald-50/90 mt-1 max-w-3xl">
          Ikuti tahapan terstruktur mulai dari pengaturan identitas sekolah &amp; KKM,
          penambahan mitra DUDI &amp; rubrik 4 TP (12 DUDI + 8 Guru indikator), modul ajar 6
          bulan, observasi biner 0/1, jurnal harian murid, hingga cetak PDF / Word (.doc) rapor
          PKL.
        </p>
      </div>

      <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-line w-full sm:w-fit overflow-x-auto no-scrollbar">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setRoleTab(t.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 morph-pill ${
              roleTab === t.id
                ? "bg-brand-gradient text-white"
                : "text-muted hover:text-brand-950 hover:bg-sky-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <RoleGuidePanel key={roleTab} role={roleTab} />

      <div className="rounded-2xl border border-line bg-white p-5 space-y-2 text-xs text-muted">
        <p className="font-extrabold text-brand-950 text-sm">
          Ringkasan Rumus Penilaian &amp; Ketercapaian (Panduan Mapel PKL SMK 2026)
        </p>
        <ul className="list-disc list-inside space-y-1">
          <li>
            <strong>Skor Tugas:</strong>{" "}
            <code>(Jumlah Indikator Ya [1] ÷ Total Indikator TP) × 100</code>. Default
            template 2026 memakai <strong>12 indikator</strong> untuk setiap TP Instruktur DUDI
            (TP 1 &amp; TP 2) dan <strong>8 indikator</strong> untuk setiap TP Guru Pembimbing
            (TP 3 &amp; TP 4).
          </li>
          <li>
            <strong>Skor per TP:</strong> Rerata seluruh penugasan (Tugas 1..n) pada TP
            tersebut.
          </li>
          <li>
            <strong>Nilai Akhir Rapor:</strong> Rerata Sederhana atau Rerata Berbobot (
            <code>70% TP DUDI [bobot 3.5 + 3.5] + 30% TP Guru [bobot 1.5 + 1.5]</code>) sesuai
            pengaturan KKM.
          </li>
          <li>
            <strong>Dokumentasi Cetak:</strong> Semua dokumen (Daftar Nilai Akhir, Rubrik TP per
            DUDI, dan Modul Ajar 6 Bulan) tersedia dalam format <strong>Cetak PDF A4</strong>{" "}
            dan <strong>Unduh Word (.doc Arial Narrow 12pt)</strong> lengkap dengan Kop Surat
            serta TTD Digital Guru Pembimbing &amp; Instruktur DUDI.
          </li>
        </ul>
      </div>
    </div>
  );
}
