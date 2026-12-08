"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileDown, Printer } from "lucide-react";
import type { TeachingModuleContent } from "@/lib/module-types";
import { formatDateId } from "@/lib/format";
import { BRANDING_DISABLED_VALUE, isBrandingDisabled } from "@/lib/branding";
import { PrintLetterhead } from "./BrandImages";

export interface ModulePrintPayload {
  id: string;
  title: string;
  programKeahlian: string;
  concentration: string;
  phase: string;
  classSemester: string;
  duration: string;
  sourceMode: "TEMPLATE" | "AI_GEMINI";
  aiModelUsed: string | null;
  updatedAtIso: string;
  schoolName: string;
  schoolAddress: string;
  teacherName: string;
  teacherNip: string;
  dudiName: string;
  dudiAddress: string;
  instructorName: string;
  academicYear: string;
  cityName: string;
  kkm: number;
  letterheadUrl: string;
  content: TeachingModuleContent;
}

export function ModulePrintClient({ data }: { data: ModulePrintPayload }) {
  const [useImageKop, setUseImageKop] = useState(
    !isBrandingDisabled(data.letterheadUrl)
  );
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [showAttachments, setShowAttachments] = useState(true);
  const [showRubricTables, setShowRubricTables] = useState(true);

  const c = data.content;
  const effectiveKop = useImageKop
    ? data.letterheadUrl
    : BRANDING_DISABLED_VALUE;

  return (
    <div className="min-h-screen bg-app-gradient py-6 px-4 print:bg-white print:p-0">
      {/* Toolbar (non-printable) */}
      <div className="no-print max-w-[210mm] mx-auto mb-4 rounded-2xl border border-line card-glass px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/dashboard/modules"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Generator Modul
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/api/modules/${data.id}/export-word`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3.5 py-2 text-xs font-bold transition-colors"
            >
              <FileDown className="w-4 h-4" />
              Unduh Word (.doc)
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-sm"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-line/70 text-[11px]">
          {!isBrandingDisabled(data.letterheadUrl) && (
            <label className="inline-flex items-center gap-1.5 font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={useImageKop}
                onChange={(e) => setUseImageKop(e.target.checked)}
              />
              Kop Gambar
            </label>
          )}
          <label className="inline-flex items-center gap-1.5 font-semibold text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={showAttachments}
              onChange={(e) => setShowAttachments(e.target.checked)}
            />
            Lampiran Asesmen Mandiri, Job Sheet &amp; Refleksi
          </label>
          {showAttachments && (
            <label className="inline-flex items-center gap-1.5 font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={showAnswerKey}
                onChange={(e) => setShowAnswerKey(e.target.checked)}
              />
              Tampilkan Kunci Asesmen Mandiri (versi guru)
            </label>
          )}
          {c.objectives.length > 0 && (
            <label className="inline-flex items-center gap-1.5 font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={showRubricTables}
                onChange={(e) => setShowRubricTables(e.target.checked)}
              />
              Lampiran Ceklis Observasi 0/1 ({c.objectives.length} TP)
            </label>
          )}
        </div>
      </div>

      {/* A4 Sheet */}
      <article className="print-sheet max-w-[210mm] min-h-[297mm] mx-auto bg-white border border-slate-300 shadow-md px-[14mm] py-[11mm] text-slate-900 text-[9.5pt] leading-[1.4]">
        <PrintLetterhead
          letterheadUrl={effectiveKop}
          schoolName={data.schoolName}
          schoolAddress={data.schoolAddress}
          title="Perencanaan Pembelajaran Mendalam (Modul Ajar) PKL"
          subtitle={`${data.title} · Tahun Ajaran ${data.academicYear}`}
        />

        {/* Identitas Modul (Selaras Hal. 51) */}
        <table className="print-table w-full border-collapse text-[8.8pt] mb-3.5">
          <tbody>
            <tr>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold w-48">
                Program Keahlian
              </td>
              <td className="border border-slate-900 px-2.5 py-1">
                {data.programKeahlian}
              </td>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold w-36">
                Mata Pelajaran
              </td>
              <td className="border border-slate-900 px-2.5 py-1">
                Praktik Kerja Lapangan (PKL)
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                Konsentrasi Keahlian
              </td>
              <td className="border border-slate-900 px-2.5 py-1 font-semibold">
                {data.concentration}
              </td>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                Fase / Kelas
              </td>
              <td className="border border-slate-900 px-2.5 py-1">
                Fase {data.phase} · {data.classSemester}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                Mitra Dunia Kerja (DUDI)
              </td>
              <td className="border border-slate-900 px-2.5 py-1 font-bold">
                {data.dudiName}
                {data.dudiAddress ? (
                  <span className="block text-[7.6pt] font-normal text-slate-700">
                    {data.dudiAddress}
                  </span>
                ) : null}
              </td>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                Alokasi Waktu
              </td>
              <td className="border border-slate-900 px-2.5 py-1 text-[8.2pt]">
                {data.duration}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                Guru Pembimbing PKL
              </td>
              <td className="border border-slate-900 px-2.5 py-1">
                {data.teacherName}
                {data.teacherNip ? ` (NIP. ${data.teacherNip})` : ""}
              </td>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                Instruktur DUDI
              </td>
              <td className="border border-slate-900 px-2.5 py-1">
                {data.instructorName}
              </td>
            </tr>
            {c.posisiKerja && (
              <tr>
                <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                  Posisi / Job Title
                </td>
                <td colSpan={3} className="border border-slate-900 px-2.5 py-1">
                  {c.posisiKerja}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* A. IDENTIFIKASI (Hal. 50–51) */}
        <section className="mb-3.5 space-y-1.5">
          <h2 className="text-[10pt] font-extrabold uppercase bg-slate-100 border border-slate-900 px-2.5 py-1">
            A. Identifikasi
          </h2>
          <div className="px-1 space-y-1.5 text-[8.9pt]">
            <div>
              <p className="font-bold">1. Dimensi Profil Lulusan:</p>
              <div className="flex flex-wrap gap-1.5 mt-1 pl-4">
                {c.dimensiProfilLulusan.map((dim, i) => (
                  <span
                    key={i}
                    className="border border-slate-700 rounded px-2 py-0.5 text-[8pt] font-semibold"
                  >
                    {i + 1}. {dim}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="font-bold">2. Kesiapan Murid:</p>
              <p className="pl-4 text-justify">{c.kesiapanMurid}</p>
            </div>
            <div>
              <p className="font-bold">3. Karakteristik Materi Pelajaran:</p>
              <p className="pl-4 text-justify">{c.karakteristikMateri}</p>
            </div>
          </div>
        </section>

        {/* B. DESAIN PEMBELAJARAN (Hal. 51–53) */}
        <section className="mb-3.5 space-y-1.5">
          <h2 className="text-[10pt] font-extrabold uppercase bg-slate-100 border border-slate-900 px-2.5 py-1">
            B. Desain Pembelajaran
          </h2>
          <div className="px-1 space-y-1.5 text-[8.9pt]">
            <div>
              <p className="font-bold">1. Tujuan Pembelajaran ({c.objectives.length} TP):</p>
              {c.objectives.length > 0 ? (
                <ol className="list-decimal pl-8 space-y-0.5 mt-0.5">
                  {c.objectives.map((o, i) => (
                    <li key={i} className="leading-snug">
                      <span className="font-medium">{o.title}</span>{" "}
                      <span className="text-[7.8pt] italic text-slate-600">
                        [{o.assessorRole === "INSTRUCTOR" ? "Instruktur DUDI" : "Guru Pembimbing"} · {o.indicators.length} indikator · bobot {o.weight}]
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="pl-4 italic text-slate-600">
                  Menyesuaikan bidang pekerjaan dan kesepakatan dengan {data.dudiName}.
                </p>
              )}
            </div>
            {c.lintasDisiplin.length > 0 && (
              <div>
                <p className="font-bold">2. Lintas Disiplin Ilmu:</p>
                <ul className="list-disc pl-8 space-y-0.5">
                  {c.lintasDisiplin.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <p className="font-bold">3. Praktik Pedagogis:</p>
              <p className="pl-4 text-justify">{c.praktikPedagogis}</p>
            </div>
            <div>
              <p className="font-bold">4. Lingkungan Pembelajaran:</p>
              <p className="pl-4 text-justify">{c.lingkunganPembelajaran}</p>
            </div>
            <div>
              <p className="font-bold">5. Kemitraan Pembelajaran:</p>
              <ul className="list-disc pl-8 space-y-0.5">
                {c.kemitraanPembelajaran.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-bold">6. Pemanfaatan Digital:</p>
              <ul className="list-disc pl-8 space-y-0.5">
                {c.pemanfaatanDigital.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-bold">7. Deskripsi Pelaksanaan Pembelajaran:</p>
              <p className="pl-4 text-justify whitespace-pre-line">
                {c.deskripsiPelaksanaan}
              </p>
            </div>
          </div>
        </section>

        {/* C. LANGKAH-LANGKAH PEMBELAJARAN (Hal. 53–56 & 79–82) */}
        <section className="mb-3.5 space-y-1.5">
          <h2 className="text-[10pt] font-extrabold uppercase bg-slate-100 border border-slate-900 px-2.5 py-1">
            C. Langkah-langkah Pembelajaran (Lokasi: {c.orientasiLokasi})
          </h2>
          <table className="print-table w-full border-collapse text-[8.5pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-900 px-2 py-1.5 text-left w-[27%]">
                  Pengalaman Belajar &amp; Prinsip
                </th>
                <th className="border border-slate-900 px-2.5 py-1.5 text-left">
                  Aktivitas Pembelajaran
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                { label: "1. Memahami", block: c.aktivitasMemahami },
                { label: "2. Mengaplikasi", block: c.aktivitasMengaplikasi },
                { label: "3. Merefleksi", block: c.aktivitasMerefleksi },
              ].map(({ label, block }) => (
                <tr key={label}>
                  <td className="border border-slate-900 px-2 py-2 align-top">
                    <p className="font-extrabold text-[8.8pt]">{label}</p>
                    <p className="text-[7.6pt] italic text-slate-700 mt-0.5">
                      ({block.prinsip})
                    </p>
                    <p className="text-[8pt] font-semibold mt-1.5 leading-snug">
                      {block.judul}
                    </p>
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2 align-top">
                    <ol className="list-decimal pl-4 space-y-1 leading-snug">
                      {block.langkah.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* D. ASESMEN & TINDAK LANJUT (Hal. 58–63, 82, 93) */}
        <section className="avoid-break mb-4 space-y-1.5">
          <h2 className="text-[10pt] font-extrabold uppercase bg-slate-100 border border-slate-900 px-2.5 py-1">
            D. Asesmen Pembelajaran &amp; Tindak Lanjut (KKM: {data.kkm})
          </h2>
          <table className="print-table w-full border-collapse text-[8.4pt]">
            <tbody>
              <tr>
                <td className="border border-slate-900 bg-slate-50 px-2 py-1.5 font-bold w-40">
                  Asesmen Awal (Mandiri)
                </td>
                <td className="border border-slate-900 px-2.5 py-1.5">
                  {c.strategiAsesmen.awal}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50 px-2 py-1.5 font-bold">
                  Asesmen Proses (Formatif)
                </td>
                <td className="border border-slate-900 px-2.5 py-1.5">
                  {c.strategiAsesmen.proses}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50 px-2 py-1.5 font-bold">
                  Asesmen Akhir (Sumatif)
                </td>
                <td className="border border-slate-900 px-2.5 py-1.5">
                  {c.strategiAsesmen.akhir}
                </td>
              </tr>
            </tbody>
          </table>

          <table className="print-table w-full border-collapse text-[8.2pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-900 px-2 py-1 text-left w-44">
                  Rentang / Predikat
                </th>
                <th className="border border-slate-900 px-2.5 py-1 text-left">
                  Tindak Lanjut
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-900 px-2 py-1 font-bold">
                  81 – 100 (Kompeten)
                </td>
                <td className="border border-slate-900 px-2.5 py-1">
                  {c.tindakLanjut.kompetenTinggi}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 px-2 py-1 font-bold">
                  {data.kkm} – 80 (Kompeten)
                </td>
                <td className="border border-slate-900 px-2.5 py-1">
                  {c.tindakLanjut.kompetenPengulangan}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 px-2 py-1 font-bold">
                  0 – {Math.max(0, data.kkm - 1)} (Belum Kompeten)
                </td>
                <td className="border border-slate-900 px-2.5 py-1">
                  {c.tindakLanjut.belumKompeten}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Tanda Tangan Pengesahan Modul */}
        <section className="avoid-break mt-5 mb-2 text-[8.8pt]">
          <p className="text-right mb-3">
            {data.cityName}, {formatDateId(data.updatedAtIso)}
          </p>
          <div className="grid grid-cols-2 gap-8 text-center">
            <div>
              <p>Guru Pembimbing PKL</p>
              <div className="h-14" />
              <p className="font-bold underline">{data.teacherName}</p>
              {data.teacherNip && (
                <p className="text-[7.6pt] font-mono">NIP. {data.teacherNip}</p>
              )}
            </div>
            <div>
              <p>Instruktur Dunia Kerja</p>
              <p className="text-[7.5pt] text-slate-600">{data.dudiName}</p>
              <div className="h-10" />
              <p className="font-bold underline">{data.instructorName}</p>
            </div>
          </div>
          {c.headmasterName && (
            <div className="text-center mt-5">
              <p>Mengetahui,</p>
              <p>Kepala {data.schoolName}</p>
              <div className="h-14" />
              <p className="font-bold underline">{c.headmasterName}</p>
              {c.headmasterNip && (
                <p className="text-[7.6pt] font-mono">NIP. {c.headmasterNip}</p>
              )}
            </div>
          )}
        </section>

        {/* LAMPIRAN 1–3: ASESMEN MANDIRI, JOB SHEET, JURNAL REFLEKSI */}
        {showAttachments && (
          <div className="print-break-before mt-8 pt-6 border-t-2 border-dashed border-slate-300 print:mt-0 print:pt-0 print:border-t-0 space-y-4">
            <PrintLetterhead
              letterheadUrl={effectiveKop}
              schoolName={data.schoolName}
              schoolAddress={data.schoolAddress}
              title="Lampiran Modul Ajar PKL"
              subtitle={`Asesmen Mandiri, Job Sheet & Jurnal Refleksi · ${data.dudiName}`}
            />

            {/* Lampiran 1: Asesmen Mandiri (Hal. 54 & 210) */}
            <section className="space-y-1.5">
              <h3 className="text-[9.5pt] font-extrabold uppercase bg-slate-100 border border-slate-900 px-2.5 py-1">
                Lampiran 1. Asesmen Mandiri / Kesiapan Belajar (Hal. 54 &amp; 210)
              </h3>
              <p className="text-[8pt]">
                Nama Murid: ................................................ &nbsp;|&nbsp;
                Kelas: ...................... &nbsp;|&nbsp; Tanggal: ........................
              </p>
              <p className="text-[7.8pt] italic text-slate-700">
                Petunjuk: Berilah tanda centang (✓) pada kolom Benar atau Salah
                berdasarkan pemahaman Anda saat ini.
              </p>
              <table className="print-table w-full border-collapse text-[8.2pt]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-900 px-1.5 py-1 w-8 text-center">
                      No
                    </th>
                    <th className="border border-slate-900 px-2 py-1 text-left">
                      Pernyataan
                    </th>
                    <th className="border border-slate-900 px-1.5 py-1 w-14 text-center">
                      Benar
                    </th>
                    <th className="border border-slate-900 px-1.5 py-1 w-14 text-center">
                      Salah
                    </th>
                    {showAnswerKey && (
                      <th className="border border-slate-900 px-1.5 py-1 w-14 text-center">
                        Kunci
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {c.asesmenMandiri.map((item, i) => (
                    <tr key={i}>
                      <td className="border border-slate-900 px-1.5 py-1 text-center tabular-nums">
                        {i + 1}.
                      </td>
                      <td className="border border-slate-900 px-2 py-1 leading-snug">
                        {item.category ? (
                          <span className="font-bold mr-1">[{item.category}]</span>
                        ) : null}
                        {item.statement}
                      </td>
                      <td className="border border-slate-900 px-1 py-1 text-center" />
                      <td className="border border-slate-900 px-1 py-1 text-center" />
                      {showAnswerKey && (
                        <td className="border border-slate-900 px-1 py-1 text-center font-bold text-[7.6pt]">
                          {item.expectedAnswer}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* Lampiran 2: Lembar Kerja Murid / Job Sheet (Hal. 57, 86 & 212) */}
            <section className="space-y-1.5">
              <h3 className="text-[9.5pt] font-extrabold uppercase bg-slate-100 border border-slate-900 px-2.5 py-1">
                Lampiran 2. Lembar Kerja Murid / Job Sheet (Hal. 57, 86 &amp; 212)
              </h3>
              <div className="text-[8.2pt] space-y-0.5">
                <p>
                  <strong>Nama Pekerjaan:</strong> {c.jobSheet.namaPekerjaan}
                </p>
                <p>
                  <strong>Estimasi Durasi:</strong> {c.jobSheet.estimasiDurasi} &nbsp;|&nbsp;{" "}
                  <strong>Penugasan ke-:</strong> 1 / 2 / 3 / dst
                </p>
                <p className="font-bold pt-1">
                  Ketentuan Umum &amp; K3LH (Wajib diperiksa Instruktur DUDI):
                </p>
                <ol className="list-decimal pl-5 space-y-0.5 text-[8pt]">
                  {c.jobSheet.ketentuanK3lh.map((k, i) => (
                    <li key={i}>{k}</li>
                  ))}
                </ol>
              </div>
              <table className="print-table w-full border-collapse text-[8.2pt]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-900 px-1.5 py-1 w-8 text-center">
                      No
                    </th>
                    <th className="border border-slate-900 px-2 py-1 text-left w-[28%]">
                      Tahapan Kerja
                    </th>
                    <th className="border border-slate-900 px-2 py-1 text-left">
                      Isian Proses Kerja / Hasil / Bukti Verifikasi Murid
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {c.jobSheet.langkahKerja.map((step, i) => (
                    <tr key={i}>
                      <td className="border border-slate-900 px-1.5 py-2 text-center align-top tabular-nums">
                        {i + 1}.
                      </td>
                      <td className="border border-slate-900 px-2 py-2 align-top font-bold leading-snug">
                        {step.title}
                      </td>
                      <td className="border border-slate-900 px-2 py-2 align-top">
                        <p className="text-[7.5pt] italic text-slate-600 mb-4">
                          {step.instruction}
                        </p>
                        <div className="border-b border-dotted border-slate-400 h-4" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* Lampiran 3: Jurnal Refleksi Murid (Hal. 56) */}
            <section className="avoid-break space-y-1.5">
              <h3 className="text-[9.5pt] font-extrabold uppercase bg-slate-100 border border-slate-900 px-2.5 py-1">
                Lampiran 3. Jurnal Refleksi Murid (Hal. 56)
              </h3>
              <ol className="list-decimal pl-5 space-y-2.5 text-[8.4pt]">
                {c.jurnalRefleksi.map((q, i) => (
                  <li key={i}>
                    <p className="font-medium">{q}</p>
                    <div className="border-b border-dotted border-slate-500 h-5" />
                    <div className="border-b border-dotted border-slate-500 h-5" />
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}

        {/* LAMPIRAN 4: INSTRUMEN CEKLIS 0/1 AKTUAL */}
        {showRubricTables && c.objectives.length > 0 && (
          <div className="print-break-before mt-8 pt-6 border-t-2 border-dashed border-slate-300 print:mt-0 print:pt-0 print:border-t-0 space-y-4">
            <PrintLetterhead
              letterheadUrl={effectiveKop}
              schoolName={data.schoolName}
              schoolAddress={data.schoolAddress}
              title="Lampiran 4. Instrumen Observasi Skor Biner (0 / 1)"
              subtitle={`Selaras Panduan PKL SMK Revisi 2026 (Hal. 58–63 & 90–97) · ${data.dudiName}`}
            />
            {c.objectives.map((obj, idx) => (
              <section key={idx} className="avoid-break space-y-1">
                <div className="border border-slate-900 bg-slate-50 px-2.5 py-1.5 text-[8.4pt]">
                  <span className="font-bold uppercase text-[7.6pt]">
                    TP {idx + 1} (
                    {obj.assessorRole === "INSTRUCTOR"
                      ? "Instruktur DUDI"
                      : "Guru Pembimbing"}{" "}
                    · Bobot {obj.weight}):{" "}
                  </span>
                  <span className="font-bold">{obj.title}</span>
                </div>
                <table className="print-table w-full border-collapse text-[7.9pt]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-900 px-1 py-0.5 w-7 text-center">
                        No
                      </th>
                      <th className="border border-slate-900 px-2 py-0.5 text-left">
                        Komponen / Indikator Ketercapaian
                      </th>
                      <th className="border border-slate-900 px-1 py-0.5 w-12 text-center">
                        Tidak (0)
                      </th>
                      <th className="border border-slate-900 px-1 py-0.5 w-10 text-center">
                        Ya (1)
                      </th>
                      <th className="border border-slate-900 px-1.5 py-0.5 w-[22%] text-left">
                        Catatan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {obj.indicators.map((ind, j) => (
                      <tr key={j}>
                        <td className="border border-slate-900 px-1 py-1 text-center tabular-nums">
                          {j + 1}.
                        </td>
                        <td className="border border-slate-900 px-2 py-1 leading-snug">
                          {ind.category ? (
                            <span className="font-bold mr-1">[{ind.category}]</span>
                          ) : null}
                          {ind.description}
                        </td>
                        <td className="border border-slate-900 px-1 py-1" />
                        <td className="border border-slate-900 px-1 py-1" />
                        <td className="border border-slate-900 px-1.5 py-1" />
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-bold">
                      <td
                        colSpan={2}
                        className="border border-slate-900 px-2 py-1 text-right"
                      >
                        Jumlah Skor (Maks. {obj.indicators.length}) · Nilai = (Skor ÷{" "}
                        {obj.indicators.length}) × 100 =
                      </td>
                      <td className="border border-slate-900 px-1 py-1" />
                      <td className="border border-slate-900 px-1 py-1" />
                      <td className="border border-slate-900 px-1.5 py-1 font-normal text-[7.2pt]">
                        ☐ Kompeten &nbsp; ☐ BK
                      </td>
                    </tr>
                  </tbody>
                </table>
              </section>
            ))}
          </div>
        )}

        <footer className="mt-5 pt-2 border-t border-slate-300 text-[7.3pt] text-slate-600 flex flex-wrap justify-between gap-2">
          <span>
            Acuan: Panduan Mapel PKL SMK Revisi 27/8/2026 (Hal. 51–63, 79–97, 210–215)
          </span>
          <span>
            Sumber draf:{" "}
            {data.sourceMode === "AI_GEMINI"
              ? `AI Gemini (${data.aiModelUsed || "auto"}) · Terverifikasi Guru`
              : "Template Lokal Database TP"}
          </span>
        </footer>
      </article>
    </div>
  );
}
