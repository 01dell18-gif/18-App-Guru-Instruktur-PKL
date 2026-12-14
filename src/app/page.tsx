import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { getTeacherSession } from "@/lib/auth";
import { getGlobalSchoolBranding } from "@/lib/branding-server";
import { BrandLogo } from "@/components/BrandImages";

export default async function HomePage() {
  const teacher = await getTeacherSession();
  if (teacher) {
    redirect(teacher.role === "ADMIN" ? "/dashboard/admin" : "/dashboard");
  }
  const branding = await getGlobalSchoolBranding();

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Frosted Blue-Green-White Header */}
      <header className="sticky top-0 z-20 border-b border-line bg-white/85 backdrop-blur-md">
        <div className="h-[3px] w-full bg-accent-strip" />
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo
              logoUrl={branding.logoUrl}
              alt="Logo SIM-Nilai PKL SMK"
              sizeClass="w-9 h-9"
              iconClass="w-5 h-5"
            />
            <div>
              <p className="text-sm font-extrabold tracking-tight text-brand-950 leading-none">
                SIM-Nilai PKL SMK
              </p>
              <p className="text-[11px] text-muted mt-0.5">
                Selaras Panduan PKL SMK Revisi 2026
              </p>
            </div>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs transition-all"
          >
            Masuk Aplikasi
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Airy Editorial Hero */}
      <main className="flex-1 bg-dot-subtle">
        <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-20 grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 space-y-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-900 shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-700" />
              Admin Sekolah · Guru Pembimbing · Instruktur DUDI · Portal Murid
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight text-brand-950 leading-[1.12]">
              Penilaian PKL SMK yang{" "}
              <span className="text-brand-gradient">ringkas, kolaboratif</span>,
              dan siap cetak e-Rapor.
            </h1>

            <p className="text-base text-muted leading-relaxed max-w-2xl">
              Susun rubrik observasi skor biner{" "}
              <span className="font-mono font-semibold text-ink">0 / 1</span>,
              kirim <em>Magic Link + PIN 6-digit</em> ke Instruktur Dunia Kerja
              tanpa registrasi akun, konsolidasikan rotasi lintas DUDI (
              <strong>Training Rotation System</strong>), dan cetak Daftar Nilai
              Akhir A4 sesuai tata letak resmi Panduan 2026.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient text-white px-5 py-3 text-sm font-bold shadow-md transition-all"
              >
                Masuk Admin / Guru
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/murid"
                className="inline-flex items-center gap-2 rounded-xl border border-sky-300 bg-white hover:bg-sky-50 text-brand-950 px-5 py-3 text-sm font-bold shadow-xs transition-all"
              >
                <GraduationCap className="w-4 h-4 text-brand-700" />
                Portal Murid (NIS + PIN)
              </Link>
            </div>

            {/* Clean 2x2 capability grid */}
            <div className="grid sm:grid-cols-2 gap-4 pt-6">
              <div className="rounded-2xl border border-line card-glass p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-100 to-emerald-100 text-brand-900 flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-brand-950">
                    Template Resmi 8 Jurusan (4 TP)
                  </p>
                  <p className="text-xs text-muted mt-0.5 leading-relaxed">
                    25 preset bidang DUDI (2 DUDI + 2 Guru · 70:30) untuk DKV,
                    TKJ, Farmasi, Perbankan, Akuntansi, Bisnis Digital, MP &amp;
                    TSM.
                  </p>
                </div>
              </div>
              <div className="rounded-2xl border border-line card-glass p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-100 to-teal-100 text-brand-900 flex items-center justify-center shrink-0">
                  <Building2 className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-brand-950">
                    Dukungan Rotasi DUDI (TRS)
                  </p>
                  <p className="text-xs text-muted mt-0.5 leading-relaxed">
                    Konsolidasi otomatis lintas tempat PKL dengan opsi rerata
                    sederhana atau pembobotan (Hal. 222).
                  </p>
                </div>
              </div>
              <div className="rounded-2xl border border-line card-glass p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-100 to-emerald-100 text-brand-900 flex items-center justify-center shrink-0">
                  <Printer className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-brand-950">
                    PDF A4 Resmi + Auto-Deskripsi
                  </p>
                  <p className="text-xs text-muted mt-0.5 leading-relaxed">
                    Daftar Nilai Akhir (Hal. 65 &amp; 103–104) &amp; Lembar
                    Observasi (Hal. 98–99) dari penugasan terakhir.
                  </p>
                </div>
              </div>
              <div className="rounded-2xl border border-line card-glass p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-100 to-sky-100 text-brand-900 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-brand-950">
                    Ekspor Excel &amp; CSV e-Rapor
                  </p>
                  <p className="text-xs text-muted mt-0.5 leading-relaxed">
                    Unduh rekap per guru atau lintas sekolah (.xlsx &amp; CSV
                    UTF-8 BOM) lengkap dengan absensi S/I/A.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Clean Role Matrix & Demo Access */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-line card-glass p-6 space-y-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                  Pembagian Kewenangan (RBAC)
                </p>
                <h2 className="text-lg font-extrabold text-brand-950 mt-1">
                  Empat Peran Terstruktur &amp; Terisolasi
                </h2>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-sky-200/80 bg-gradient-to-r from-sky-50/90 to-white p-3.5">
                  <p className="text-xs font-extrabold text-brand-950">
                    1. Admin Sekolah / Koordinator PKL
                  </p>
                  <p className="text-[11.5px] text-muted mt-1 leading-relaxed">
                    Akses penuh memantau &amp; mengelola seluruh data murid, DUDI,
                    rubrik TP, nilai, cetak PDF, log audit lintas guru, serta
                    membuat/reset akun Guru Pembimbing.
                  </p>
                </div>

                <div className="rounded-xl border border-teal-200/80 bg-gradient-to-r from-white to-teal-50/70 p-3.5">
                  <p className="text-xs font-extrabold text-brand-950">
                    2. Guru Pembimbing PKL
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[11.5px] text-muted">
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-brand-700 shrink-0 mt-0.5" />
                      Kelola murid, DUDI mitra, rotasi TRS, dan rubrik TP.
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-brand-700 shrink-0 mt-0.5" />
                      Menilai TP Guru (Logbook &amp; Presentasi), input S/I/A,
                      finalisasi, dan cetak PDF A4.
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50/90 to-sky-50/50 p-3.5">
                  <p className="text-xs font-extrabold text-brand-950">
                    3. Instruktur Dunia Kerja (DUDI)
                  </p>
                  <p className="text-[11.5px] text-brand-900/80 mt-1 leading-relaxed">
                    Masuk lewat <em>Magic Link</em> + PIN 6-digit (ramah HP,
                    tanpa akun), menilai TP teknis DUDI miliknya dengan toggle{" "}
                    <strong>Ya (1) / Tidak (0)</strong>.
                  </p>
                </div>

                <div className="rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50/80 to-white p-3.5">
                  <p className="text-xs font-extrabold text-brand-950">
                    4. Murid Peserta PKL (/murid)
                  </p>
                  <p className="text-[11.5px] text-muted mt-1 leading-relaxed">
                    Masuk dengan <strong>NIS + PIN 6-digit</strong> dari Guru
                    Pembimbing untuk melihat target TP, Modul Ajar &amp; Job
                    Sheet, nilai final, serta mengisi{" "}
                    <strong>Jurnal Kegiatan Harian</strong>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-white py-4">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
          <p>SIM-Nilai PKL SMK · Selaras Panduan PKL SMK 2026</p>
          <p>Mendukung Cetak PDF A4 &amp; Unduh Word (.doc Arial Narrow 12pt).</p>
        </div>
      </footer>
    </div>
  );
}
