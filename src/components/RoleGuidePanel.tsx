"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  GraduationCap,
  ShieldCheck,
} from "lucide-react";

export type PortalGuideRole = "ADMIN" | "TEACHER" | "INSTRUCTOR" | "STUDENT";

interface GuideStepItem {
  title: string;
  desc: string;
  href?: string;
  hrefLabel?: string;
}

const ROLE_META: Record<
  PortalGuideRole,
  {
    label: string;
    subtitle: string;
    badgeCls: string;
    steps: GuideStepItem[];
  }
> = {
  ADMIN: {
    label: "Administrator Sekolah",
    subtitle:
      "Mengatur identitas sekolah, KKM & kop surat, API Key AI, Database Induk, serta mengelola akun Guru Pembimbing & rekap nilai lintas jurusan.",
    badgeCls: "bg-sky-100 text-sky-900 border-sky-200",
    steps: [
      {
        title: "1. Atur Profil & Password Administrator",
        desc: "Buka menu Profil & TTD Saya untuk memperbarui foto profil, username login alternatif, password akun Administrator, serta tanda tangan digital administrasi.",
        href: "/dashboard/profile",
        hrefLabel: "Buka Profil & TTD",
      },
      {
        title: "2. Atur Pengaturan Sekolah & Reset Data (Khusus Admin)",
        desc: "Tetapkan Nama Sekolah, Alamat, Kota Titimangsa, Tahun Ajaran, Nama & NIP Kepala Sekolah, Logo Web, Kop Surat Resmi A4, batas Log Audit, Domain Portal Publik, aktivasi Portal Murid, serta fitur Hapus Data tahun ajaran baru (aman: akun Admin & pengaturan default tetap terjaga).",
        href: "/dashboard/admin/system-settings",
        hrefLabel: "Buka Pengaturan Sekolah",
      },
      {
        title: "3. Tetapkan Aturan Nilai & KKM Sekolah",
        desc: "Buka Aturan Nilai & KKM untuk mengatur nilai KKM (mis. 70), batas Tindak Lanjut, mode predikat (Kompeten/BK atau 4 Level), pembulatan, serta terapkan ke semua guru.",
        href: "/dashboard/settings",
        hrefLabel: "Buka Aturan Nilai & KKM",
      },
      {
        title: "4. Isi Database Induk (Data Murid, Data Guru, Data Dudi)",
        desc: "Buka grup menu Database (khusus Admin) untuk menyimpan Data Murid (lengkap plotting Guru Pembimbing), Data Guru (pembuatan akun cepat), dan Data Dudi (multi-guru). Guru tinggal klik 'Ambil dari Database'.",
        href: "/dashboard/admin/database/students",
        hrefLabel: "Buka Database Murid",
      },
      {
        title: "5. Kelola Akun Guru & Kunci API AI",
        desc: "Buat akun Guru Pembimbing pada menu Akun Guru & Rekap (termasuk ambil cepat dari Data Guru & Log Audit), serta pasang Gemini API Key di Kunci API AI agar fitur AI aktif.",
        href: "/dashboard/admin",
        hrefLabel: "Buka Akun Guru",
      },
      {
        title: "6. Cek Akun Portal Murid & DUDI serta Cetak Laporan",
        desc: "Buka menu Akun Portal Murid & DUDI untuk mengecek semua akun NIS + PIN Murid dan Magic Link + PIN DUDI dengan filter lalu cetak PDF (Tabel/Kartu) atau .doc.",
        href: "/dashboard/admin/portals",
        hrefLabel: "Cek Akun Portal",
      },
    ],
  },
  TEACHER: {
    label: "Guru Pembimbing PKL",
    subtitle:
      "Menyiapkan TTD digital, mitra DUDI & PIN, rubrik 4 TP (12/8 indikator), modul ajar 6 bulan, menilai TP Guru, dan memfinalisasi rapor PKL.",
    badgeCls: "bg-emerald-100 text-emerald-900 border-emerald-200",
    steps: [
      {
        title: "1. Lengkapi Profil & TTD Digital Guru",
        desc: "Buka menu Profil & TTD Saya untuk mengunggah atau menggambar Tanda Tangan Digital Guru Pembimbing PKL agar tampil otomatis pada seluruh dokumen PDF dan Word (.doc).",
        href: "/dashboard/profile",
        hrefLabel: "Buka Profil & TTD",
      },
      {
        title: "2. Daftarkan Mitra DUDI (Bisa Ambil dari Database), TTD & Magic Link",
        desc: "Klik 'Ambil dari Database' untuk memilih DUDI yang diplot Admin atau klik 'Tambah Mitra DUDI' (atau impor Excel), buat/unggah TTD Instruktur, lalu kirim Magic Link + PIN via WhatsApp.",
        href: "/dashboard/dudi",
        hrefLabel: "Kelola Mitra DUDI",
      },
      {
        title: "3. Muat Template 4 TP (12 DUDI + 8 Guru Indikator)",
        desc: "Buka Tujuan & Rubrik PKL -> klik 'Muat Template Resmi 2026'. Sistem menyediakan 2 TP Instruktur DUDI (12 indikator) + 2 TP Guru (8 indikator), serta cetak TP per DUDI ke PDF/.doc.",
        href: "/dashboard/rubrics",
        hrefLabel: "Buka Tujuan & Rubrik",
      },
      {
        title: "4. Ambil / Daftarkan Murid, Atur/Samakan PIN & Cek Akun Portal",
        desc: "Tambahkan murid pada Data Murid & Nilai lewat tombol 'Ambil dari Database' (hasil plotting Admin), input manual, atau impor Excel (bisa atur/samakan PIN), lalu cek/cetak kartu di Akun Portal Murid & DUDI.",
        href: "/dashboard/portals",
        hrefLabel: "Akun Portal Murid & DUDI",
      },
      {
        title: "5. Susun Modul Ajar PKL 6 Bulan",
        desc: "Buka Modul Ajar PKL, pilih Mitra DUDI sehingga seluruh 4 TP (DUDI & Guru) termuat, susun modul secara Lokal atau AI Gemini, pratinjau langsung, lalu cetak PDF atau unduh Word (.doc).",
        href: "/dashboard/modules",
        hrefLabel: "Buka Modul Ajar PKL",
      },
      {
        title: "6. Periksa Tugas Murid, Input Nilai TP Guru & Finalisasi Rapor",
        desc: "Buka Nilai Guru & Konsolidasi pada murid: (a) isi ceklis 0/1 pada TP 3 & TP 4 di Tab 2, (b) generate deskripsi Lokal/AI di Tab 1, (c) verifikasi Tugas/Job Sheet & Jurnal Murid (bisa cetak PDF/.doc) serta isi absensi S/I/A & Catatan Akhir di Tab 3, lalu Finalisasi & Kunci Rapor.",
        href: "/dashboard/students",
        hrefLabel: "Input Nilai & Konsolidasi",
      },
    ],
  },
  INSTRUCTOR: {
    label: "Instruktur Dunia Kerja (DUDI)",
    subtitle:
      "Menilai kompetensi teknis murid (TP 1 & TP 2 dengan 12 indikator 0/1 per TP) langsung lewat Magic Link & PIN tanpa akun.",
    badgeCls: "bg-teal-100 text-teal-900 border-teal-200",
    steps: [
      {
        title: "1. Buka Magic Link & Masukkan PIN 6-Digit",
        desc: "Klik tautan unik /dudi/... yang dikirim Guru Pembimbing melalui WhatsApp, lalu masukkan PIN 6-digit. Akses terisolasi khusus murid yang ditempatkan di DUDI Anda.",
      },
      {
        title: "2. Pilih Kartu Murid Binaan",
        desc: "Pilih murid yang hendak dinilai. Anda bisa langsung melihat status progres TP dan apakah ada TP di bawah KKM yang memerlukan tindak lanjut.",
      },
      {
        title: "3. Pilih TP Teknis (TP 1 / TP 2) & Nomor Penugasan",
        desc: "Pilih TP 1 atau TP 2 dan tentukan Tugas 1, Tugas 2, dst. Gunakan '+ Tugas' bila murid mengulang atau mendapat penugasan proyek baru.",
      },
      {
        title: "4. Isi Observasi Biner Ya (1) / Tidak (0)",
        desc: "Klik Ya (1) jika indikator dikuasai mandiri tanpa kesalahan fatal, atau Tidak (0) bila belum tuntas. Semua indikator wajib terisi agar skor tersimpan.",
      },
      {
        title: "5. Simpan Penugasan & Tulis Catatan Akhir DUDI",
        desc: "Klik Simpan di bilah bawah, lalu lengkapi Catatan Akhir Instruktur untuk DUDI Anda sebagai bahan konsolidasi rapor Guru Pembimbing.",
      },
    ],
  },
  STUDENT: {
    label: "Murid Peserta PKL",
    subtitle:
      "Memantau penempatan DUDI, mempelajari modul & target TP, serta mengisi Jurnal Kegiatan Harian & Refleksi PKL.",
    badgeCls: "bg-indigo-100 text-indigo-900 border-indigo-200",
    steps: [
      {
        title: "1. Masuk Menggunakan NIS & PIN 6-Digit",
        desc: "Minta PIN 6-digit akses Portal Murid kepada Guru Pembimbing (lihat pada menu Murid & Nilai -> Lihat). Buka halaman /murid lalu masuk dengan NIS dan PIN.",
      },
      {
        title: "2. Cek Penempatan DUDI, Instruktur & Target 4 TP",
        desc: "Pada tab Ringkasan & Target TP, periksa informasi lokasi DUDI, jadwal PKL, nama Instruktur DUDI, dan rumusan TP yang harus dikuasai.",
      },
      {
        title: "3. Pelajari Modul Ajar PKL, K3LH & Job Sheet",
        desc: "Buka tab Modul Ajar PKL untuk membaca rincian Job Sheet, ketentuan keselamatan kerja (K3LH), Asesmen Mandiri, dan pertanyaan Refleksi.",
      },
      {
        title: "4. Kerjakan Tugas Berurutan (Memahami → Mengaplikasi → Merefleksi → Bisnis)",
        desc: "Kerjakan berurutan: 1) Asesmen Mandiri B/S saat orientasi, 2) Job Sheet + Jurnal Harian saat praktik, 3) Jurnal Refleksi berkala, 4) Alur Bisnis & Wirausaha. Gunakan toggle switch untuk memilih Upload Foto/File atau Tautan URL sesuai penjelasan bukti.",
        href: "/murid",
        hrefLabel: "Buka Tugas & Jurnal",
      },
      {
        title: "5. Lengkapi Profil, Ubah PIN Pribadi & Ekspor PDF / .doc",
        desc: "Atur foto profil, TTD elektronik, serta ganti ke PIN pribadi (jika sekolah memberi PIN awal seragam) di tab 6. Profil & TTD, lalu klik Cetak PDF Tugas atau Unduh .doc.",
      },
    ],
  },
};

export function RoleGuidePanel({
  role,
  compact = false,
  defaultCollapsed = false,
}: {
  role: PortalGuideRole;
  compact?: boolean;
  defaultCollapsed?: boolean;
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const meta = ROLE_META[role];

  const Icon =
    role === "ADMIN"
      ? ShieldCheck
      : role === "INSTRUCTOR"
        ? Building2
        : role === "STUDENT"
          ? GraduationCap
          : ClipboardCheck;

  return (
    <section className="rounded-2xl border border-line bg-white shadow-2xs overflow-hidden">
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="w-full px-5 py-3.5 bg-soft-gradient border-b border-line flex items-center justify-between gap-3 text-left"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="p-2 rounded-xl bg-white border border-line text-brand-700 shrink-0">
            <Icon className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-extrabold text-brand-950">
                Panduan Alur Pengerjaan — {meta.label}
              </h2>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeCls}`}
              >
                {meta.steps.length} Tahap
              </span>
            </div>
            {!compact && (
              <p className="text-[11px] text-muted mt-0.5">{meta.subtitle}</p>
            )}
          </div>
        </div>
        <span className="p-1.5 rounded-lg bg-white/80 border border-line text-muted shrink-0">
          {collapsed ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronUp className="w-4 h-4" />
          )}
        </span>
      </button>

      {!collapsed && (
        <div
          className={`p-5 grid gap-3 ${
            compact
              ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
              : "grid-cols-1 md:grid-cols-2"
          }`}
        >
          {meta.steps.map((st, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-line bg-canvas/50 p-3.5 flex flex-col justify-between gap-2"
            >
              <div className="space-y-1">
                <p className="text-xs font-extrabold text-brand-950 flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{st.title}</span>
                </p>
                <p className="text-[11.5px] text-muted leading-relaxed pl-5">
                  {st.desc}
                </p>
              </div>
              {st.href && (
                <div className="pl-5 pt-1">
                  <Link
                    href={st.href}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-800 hover:underline"
                  >
                    <BookOpen className="w-3 h-3" />
                    {st.hrefLabel} →
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
