"use client";

import {
  PROFIL_LULUSAN_OPTIONS,
  type TeachingModuleContent,
} from "@/lib/module-types";
import { formatDateId } from "@/lib/format";
import { BRANDING_DISABLED_VALUE } from "@/lib/branding";
import { PrintLetterhead } from "./BrandImages";

export interface ModuleDocumentData {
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
  teacherSignatureUrl?: string | null;
  dudiName: string;
  dudiAddress: string;
  instructorName: string;
  instructorSignatureUrl?: string | null;
  headmasterName?: string;
  headmasterNip?: string;
  academicYear: string;
  cityName: string;
  kkm: number;
  letterheadUrl: string;
  content: TeachingModuleContent;
}

export interface ModuleDocumentViewProps {
  data: ModuleDocumentData;
  useImageKop?: boolean;
  showAttachments?: boolean;
  showAnswerKey?: boolean;
  showRubricTables?: boolean;
  showSignatures?: boolean;
  compactPreview?: boolean;
}

/**
 * Tampilan dokumen resmi Perencanaan Pembelajaran Mendalam (Modul Ajar PKL 6 Bulan)
 * selaras Panduan Mapel PKL SMK Revisi 27/8/2026 (Hal. 40, 51–63, 75–97, 118–125, 210–215).
 * Dipakai bersama oleh Cetak PDF A4 (/reports/module/[id]) dan Live Preview (/dashboard/modules).
 */
export function ModuleDocumentView({
  data,
  useImageKop = true,
  showAttachments = true,
  showAnswerKey = false,
  showRubricTables = true,
  showSignatures = true,
  compactPreview = false,
}: ModuleDocumentViewProps) {
  const c = data.content;
  const effectiveKop = useImageKop
    ? data.letterheadUrl
    : BRANDING_DISABLED_VALUE;
  const instObjectives = c.objectives.filter(
    (o) => o.assessorRole === "INSTRUCTOR"
  );
  const teachObjectives = c.objectives.filter(
    (o) => o.assessorRole === "TEACHER"
  );

  const cleanViewLines = (arr: string[]) =>
    arr.map((x) => x.trim()).filter(Boolean);
  const lintasLines = cleanViewLines(c.lintasDisiplin);
  const kemitraanLines = cleanViewLines(c.kemitraanPembelajaran);
  const digitalLines = cleanViewLines(c.pemanfaatanDigital);
  const memahamiLines = cleanViewLines(c.aktivitasMemahami.langkah);
  const mengaplikasiLines = cleanViewLines(c.aktivitasMengaplikasi.langkah);
  const merefleksiLines = cleanViewLines(c.aktivitasMerefleksi.langkah);
  const k3lhLines = cleanViewLines(c.jobSheet.ketentuanK3lh);
  const refleksiLines = cleanViewLines(c.jurnalRefleksi);

  const sectionHeadingCls = compactPreview
    ? "text-[11px] font-extrabold uppercase tracking-wide bg-slate-100 border-l-4 border-brand-900 px-2.5 py-1 text-slate-900 mb-2"
    : "text-[10pt] font-extrabold uppercase tracking-wide bg-slate-100 border-l-4 border-slate-900 px-2.5 py-1 text-slate-900 mb-2";

  return (
    <article
      className={
        compactPreview
          ? "bg-white border border-slate-300 shadow-sm rounded-xl px-5 py-6 text-slate-900 text-[11px] leading-[1.45]"
          : "print-sheet max-w-[210mm] min-h-[297mm] mx-auto bg-white border border-slate-300 shadow-md px-[14mm] py-[11mm] text-slate-900 text-[9.3pt] leading-[1.4]"
      }
    >
      <PrintLetterhead
        letterheadUrl={effectiveKop}
        schoolName={data.schoolName}
        schoolAddress={data.schoolAddress}
        title="Perencanaan Pembelajaran Mendalam (Modul Ajar PKL — 6 Bulan)"
        subtitle={`${data.title} · Tahun Ajaran ${data.academicYear}`}
      />

      {/* Informasi Umum / Identitas Modul (Hal. 51 & 75) */}
      <table className="print-table w-full border-collapse text-[0.92em] mb-3.5">
        <tbody>
          <tr>
            <td className="border border-slate-900 bg-slate-50 px-2 py-1 font-bold w-[22%]">
              Satuan Pendidikan
            </td>
            <td className="border border-slate-900 px-2 py-1 w-[32%]">
              {data.schoolName}
            </td>
            <td className="border border-slate-900 bg-slate-50 px-2 py-1 font-bold w-[20%]">
              Mata Pelajaran
            </td>
            <td className="border border-slate-900 px-2 py-1">
              Praktik Kerja Lapangan (PKL)
            </td>
          </tr>
          <tr>
            <td className="border border-slate-900 bg-slate-50 px-2 py-1 font-bold">
              Program Keahlian
            </td>
            <td className="border border-slate-900 px-2 py-1">
              {data.programKeahlian}
            </td>
            <td className="border border-slate-900 bg-slate-50 px-2 py-1 font-bold">
              Fase / Kelas / Smt
            </td>
            <td className="border border-slate-900 px-2 py-1">
              Fase {data.phase} · {data.classSemester}
            </td>
          </tr>
          <tr>
            <td className="border border-slate-900 bg-slate-50 px-2 py-1 font-bold">
              Konsentrasi Keahlian
            </td>
            <td className="border border-slate-900 px-2 py-1 font-semibold">
              {data.concentration}
            </td>
            <td className="border border-slate-900 bg-slate-50 px-2 py-1 font-bold">
              Tahun Ajaran
            </td>
            <td className="border border-slate-900 px-2 py-1">
              {data.academicYear}
            </td>
          </tr>
          <tr>
            <td className="border border-slate-900 bg-slate-50 px-2 py-1 font-bold">
              Alokasi Waktu
            </td>
            <td className="border border-slate-900 px-2 py-1 font-semibold" colSpan={3}>
              {data.duration}
            </td>
          </tr>
          <tr>
            <td className="border border-slate-900 bg-slate-50 px-2 py-1 font-bold">
              Mitra Dunia Kerja (DUDI)
            </td>
            <td className="border border-slate-900 px-2 py-1" colSpan={3}>
              <strong>{data.dudiName}</strong>
              {data.dudiAddress ? ` — ${data.dudiAddress}` : ""}
            </td>
          </tr>
          <tr>
            <td className="border border-slate-900 bg-slate-50 px-2 py-1 font-bold">
              Instruktur DUDI
            </td>
            <td className="border border-slate-900 px-2 py-1">
              {data.instructorName}
            </td>
            <td className="border border-slate-900 bg-slate-50 px-2 py-1 font-bold">
              Posisi / Job Title
            </td>
            <td className="border border-slate-900 px-2 py-1">
              {c.posisiKerja || "Sesuai unit kerja DUDI"}
            </td>
          </tr>
          <tr>
            <td className="border border-slate-900 bg-slate-50 px-2 py-1 font-bold">
              Guru Pembimbing PKL
            </td>
            <td className="border border-slate-900 px-2 py-1" colSpan={3}>
              {data.teacherName}
              {data.teacherNip ? ` (NIP. ${data.teacherNip})` : ""}
            </td>
          </tr>
        </tbody>
      </table>

      {/* A. Identifikasi (Hal. 51 & 75–77) */}
      <section className="mb-3.5">
        <h2 className={sectionHeadingCls}>A. Identifikasi</h2>
        <div className="space-y-2 text-[0.94em]">
          <div>
            <p className="font-bold">1. Kesiapan Murid</p>
            <p className="text-justify">{c.kesiapanMurid}</p>
          </div>
          <div>
            <p className="font-bold">2. Karakteristik Materi Pelajaran</p>
            <p className="text-justify">{c.karakteristikMateri}</p>
          </div>
          <div>
            <p className="font-bold mb-1">
              3. Dimensi Profil Lulusan (8 Dimensi Pembelajaran Mendalam — Hal. 77)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 text-[0.88em]">
              {PROFIL_LULUSAN_OPTIONS.map((dim) => {
                const checked = c.dimensiProfilLulusan.some(
                  (d) => d.trim().toLowerCase() === dim.toLowerCase()
                );
                return (
                  <div
                    key={dim}
                    className={`border border-slate-700 px-2 py-1 flex items-start gap-1.5 ${
                      checked ? "bg-slate-100 font-semibold" : "text-slate-500"
                    }`}
                  >
                    <span className="font-mono leading-none mt-0.5">
                      {checked ? "☑" : "☐"}
                    </span>
                    <span className="leading-snug">{dim}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* B. Desain Pembelajaran (Hal. 51–53 & 77) */}
      <section className="mb-3.5">
        <h2 className={sectionHeadingCls}>B. Desain Pembelajaran</h2>
        <div className="space-y-2 text-[0.94em]">
          <div>
            <p className="font-bold mb-1">
              1. Tujuan Pembelajaran ({instObjectives.length} TP Instruktur DUDI +{" "}
              {teachObjectives.length} TP Guru Pembimbing)
            </p>
            {c.objectives.length > 0 ? (
              <table className="print-table w-full border-collapse text-[0.88em]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-900 px-1.5 py-1 w-7 text-center">
                      No
                    </th>
                    <th className="border border-slate-900 px-2 py-1 w-28 text-left">
                      Penilai
                    </th>
                    <th className="border border-slate-900 px-2 py-1 text-left">
                      Rumusan Tujuan Pembelajaran
                    </th>
                    <th className="border border-slate-900 px-1.5 py-1 w-14 text-center">
                      Ind.
                    </th>
                    <th className="border border-slate-900 px-1.5 py-1 w-12 text-center">
                      Bobot
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {c.objectives.map((o, i) => (
                    <tr key={o.id ?? i}>
                      <td className="border border-slate-900 px-1.5 py-1 text-center font-mono">
                        {i + 1}.
                      </td>
                      <td className="border border-slate-900 px-2 py-1 font-semibold">
                        {o.assessorRole === "INSTRUCTOR"
                          ? "Instruktur DUDI"
                          : "Guru Pembimbing"}
                      </td>
                      <td className="border border-slate-900 px-2 py-1">
                        {o.title}
                      </td>
                      <td className="border border-slate-900 px-1.5 py-1 text-center font-mono">
                        {o.indicators.length}
                      </td>
                      <td className="border border-slate-900 px-1.5 py-1 text-center font-mono">
                        {o.weight}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="italic text-slate-600">
                Tujuan Pembelajaran menyesuaikan kesepakatan unit kerja DUDI.
              </p>
            )}
          </div>

          {lintasLines.length > 0 && (
            <div>
              <p className="font-bold">2. Lintas Disiplin Ilmu</p>
              <ul className="list-disc pl-5 space-y-0.5">
                {lintasLines.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="font-bold">3. Praktik Pedagogis</p>
            <p className="text-justify">{c.praktikPedagogis}</p>
          </div>
          <div>
            <p className="font-bold">4. Lingkungan Pembelajaran</p>
            <p className="text-justify">{c.lingkunganPembelajaran}</p>
          </div>
          <div>
            <p className="font-bold">5. Kemitraan Pembelajaran</p>
            <ul className="list-disc pl-5 space-y-0.5">
              {kemitraanLines.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-bold">6. Pemanfaatan Digital</p>
            <ul className="list-disc pl-5 space-y-0.5">
              {digitalLines.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-bold">
              7. Deskripsi Pelaksanaan Pembelajaran (Program PKL 6 Bulan)
            </p>
            <p className="text-justify whitespace-pre-line">
              {c.deskripsiPelaksanaan}
            </p>
          </div>

          {c.rencanaEnamBulan && c.rencanaEnamBulan.length > 0 && (
            <div className="pt-1">
              <p className="font-bold mb-1">
                8. Matriks Pentahapan Pembelajaran PKL 6 Bulan (24 Minggu)
              </p>
              <table className="print-table w-full border-collapse text-[0.85em]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-900 px-1.5 py-1 w-[17%] text-left">
                      Periode
                    </th>
                    <th className="border border-slate-900 px-1.5 py-1 w-[20%] text-left">
                      Tahap &amp; Fokus
                    </th>
                    <th className="border border-slate-900 px-1.5 py-1 w-[20%] text-left">
                      Keterkaitan TP
                    </th>
                    <th className="border border-slate-900 px-1.5 py-1 text-left">
                      Kegiatan Utama &amp; Target Bukti
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {c.rencanaEnamBulan.map((m, idx) => (
                    <tr key={idx}>
                      <td className="border border-slate-900 px-1.5 py-1 font-bold align-top">
                        {m.bulanKe}
                      </td>
                      <td className="border border-slate-900 px-1.5 py-1 font-semibold align-top">
                        {m.fokusTahap}
                      </td>
                      <td className="border border-slate-900 px-1.5 py-1 align-top text-slate-800">
                        {m.keterkaitanTp || "-"}
                      </td>
                      <td className="border border-slate-900 px-1.5 py-1 align-top">
                        <p>{m.kegiatanUtama}</p>
                        {m.targetBukti && (
                          <p className="text-slate-700 mt-0.5 italic">
                            Bukti: {m.targetBukti}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* C. Langkah-langkah Pembelajaran (Hal. 53–56 & 78–82) */}
      <section className="mb-3.5">
        <h2 className={sectionHeadingCls}>
          C. Langkah-langkah Pembelajaran (Pengalaman Belajar &amp; Prinsip)
        </h2>
        <p className="text-[0.88em] mb-1.5">
          <strong>Lokasi:</strong> {c.orientasiLokasi} &nbsp;·&nbsp;{" "}
          <strong>Orientasi:</strong>{" "}
          {c.durasiOrientasi || "8 JP (Minggu 1 — Bulan 1)"} &nbsp;·&nbsp;{" "}
          <strong>Prinsip:</strong> ☑ Berkesadaran &nbsp; ☑ Bermakna &nbsp; ☑
          Menggembirakan
        </p>
        <table className="print-table w-full border-collapse text-[0.9em]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-900 px-2 py-1.5 w-[28%] text-left">
                Pengalaman Belajar &amp; Prinsip
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-left">
                Aktivitas Pembelajaran
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-900 px-2 py-1.5 align-top">
                <p className="font-bold">1. Memahami</p>
                <p className="italic text-[0.9em] text-slate-700">
                  ({c.aktivitasMemahami.prinsip})
                </p>
                <p className="mt-1 font-semibold text-[0.92em]">
                  {c.aktivitasMemahami.judul}
                </p>
              </td>
              <td className="border border-slate-900 px-2 py-1.5 align-top">
                <ol className="list-decimal pl-4 space-y-0.5">
                  {memahamiLines.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 px-2 py-1.5 align-top">
                <p className="font-bold">2. Mengaplikasi</p>
                <p className="italic text-[0.9em] text-slate-700">
                  ({c.aktivitasMengaplikasi.prinsip})
                </p>
                <p className="mt-1 font-semibold text-[0.92em]">
                  {c.aktivitasMengaplikasi.judul}
                </p>
              </td>
              <td className="border border-slate-900 px-2 py-1.5 align-top">
                <ol className="list-decimal pl-4 space-y-0.5">
                  {mengaplikasiLines.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 px-2 py-1.5 align-top">
                <p className="font-bold">3. Merefleksi</p>
                <p className="italic text-[0.9em] text-slate-700">
                  ({c.aktivitasMerefleksi.prinsip})
                </p>
                <p className="mt-1 font-semibold text-[0.92em]">
                  {c.aktivitasMerefleksi.judul}
                </p>
              </td>
              <td className="border border-slate-900 px-2 py-1.5 align-top">
                <ol className="list-decimal pl-4 space-y-0.5">
                  {merefleksiLines.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* D. Asesmen Pembelajaran & Tindak Lanjut (Hal. 58–63 & 82–97) */}
      <section className="mb-4">
        <h2 className={sectionHeadingCls}>
          D. Asesmen Pembelajaran &amp; Tindak Lanjut (KKM: {data.kkm})
        </h2>
        <ul className="list-disc pl-5 space-y-1 text-[0.92em] mb-2">
          <li>
            <strong>Asesmen Awal (Asesmen Mandiri):</strong>{" "}
            {c.strategiAsesmen.awal}
          </li>
          <li>
            <strong>Asesmen Proses (Formatif):</strong>{" "}
            {c.strategiAsesmen.proses}
          </li>
          <li>
            <strong>Asesmen Akhir (Sumatif):</strong> {c.strategiAsesmen.akhir}
          </li>
        </ul>
        <table className="print-table w-full border-collapse text-[0.88em]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-900 px-2 py-1 w-40 text-left">
                Kategori Ketercapaian
              </th>
              <th className="border border-slate-900 px-2 py-1 text-left">
                Rencana Tindak Lanjut
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-900 px-2 py-1 font-bold">
                Kompeten (81–100)
              </td>
              <td className="border border-slate-900 px-2 py-1">
                {c.tindakLanjut.kompetenTinggi}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 px-2 py-1 font-bold">
                Kompeten ({data.kkm}–80)
              </td>
              <td className="border border-slate-900 px-2 py-1">
                {c.tindakLanjut.kompetenPengulangan}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 px-2 py-1 font-bold">
                Belum Kompeten (&lt; {data.kkm})
              </td>
              <td className="border border-slate-900 px-2 py-1">
                {c.tindakLanjut.belumKompeten}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Pengesahan */}
      <section className="break-inside-avoid pt-2 mb-4 text-[0.92em]">
        <p className="text-right mb-3">
          {data.cityName}, {formatDateId(data.updatedAtIso)}
        </p>
        <div className="grid grid-cols-2 gap-6 text-center">
          <div>
            <p>Guru Pembimbing PKL,</p>
            {showSignatures && data.teacherSignatureUrl ? (
              <div className="h-14 flex items-center justify-center my-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={data.teacherSignatureUrl}
                  alt={`TTD ${data.teacherName}`}
                  className="max-h-14 max-w-[160px] object-contain"
                />
              </div>
            ) : (
              <div className="h-14" />
            )}
            <p className="font-bold underline">{data.teacherName}</p>
            {data.teacherNip && (
              <p className="text-[0.88em] font-mono">NIP. {data.teacherNip}</p>
            )}
          </div>
          <div>
            <p>Instruktur Dunia Kerja,</p>
            <p className="text-[0.88em] text-slate-700">{data.dudiName}</p>
            {showSignatures && data.instructorSignatureUrl ? (
              <div className="h-12 flex items-center justify-center my-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={data.instructorSignatureUrl}
                  alt={`TTD ${data.instructorName}`}
                  className="max-h-12 max-w-[160px] object-contain"
                />
              </div>
            ) : (
              <div className="h-10" />
            )}
            <p className="font-bold underline">{data.instructorName}</p>
          </div>
        </div>
        {(data.headmasterName || c.headmasterName) && (
          <div className="text-center mt-4">
            <p>Mengetahui,</p>
            <p>Kepala {data.schoolName}</p>
            <div className="h-14" />
            <p className="font-bold underline">
              {data.headmasterName || c.headmasterName}
            </p>
            {(data.headmasterNip || c.headmasterNip) && (
              <p className="text-[0.88em] font-mono">
                NIP. {data.headmasterNip || c.headmasterNip}
              </p>
            )}
          </div>
        )}
      </section>

      {/* LAMPIRAN 1–3 */}
      {showAttachments && (
        <>
          <section
            className={
              compactPreview
                ? "pt-4 mt-4 border-t-2 border-dashed border-slate-300 space-y-2"
                : "break-before-page pt-2 space-y-2"
            }
          >
            <h2 className={sectionHeadingCls}>
              Lampiran 1. Asesmen Mandiri / Kesiapan Belajar (Hal. 54 &amp; 210)
            </h2>
            <p className="text-[0.88em] italic">
              Petunjuk: Berilah tanda centang (✓) pada kolom <strong>Benar</strong>{" "}
              atau <strong>Salah</strong> berdasarkan pemahaman Anda sebelum
              memulai praktik kerja.
            </p>
            <table className="print-table w-full border-collapse text-[0.88em]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-900 px-1.5 py-1 w-8 text-center">
                    No
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-left">
                    Pernyataan Pemahaman Kerja
                  </th>
                  <th className="border border-slate-900 px-1.5 py-1 w-14 text-center">
                    Benar
                  </th>
                  <th className="border border-slate-900 px-1.5 py-1 w-14 text-center">
                    Salah
                  </th>
                  {showAnswerKey && (
                    <th className="border border-slate-900 px-1.5 py-1 w-16 text-center bg-amber-50">
                      Kunci
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {c.asesmenMandiri.map((item, idx) => (
                  <tr key={idx}>
                    <td className="border border-slate-900 px-1.5 py-1 text-center font-mono">
                      {idx + 1}.
                    </td>
                    <td className="border border-slate-900 px-2 py-1">
                      {item.category && (
                        <span className="font-bold mr-1">[{item.category}]</span>
                      )}
                      {item.statement}
                    </td>
                    <td className="border border-slate-900 px-1.5 py-1 text-center" />
                    <td className="border border-slate-900 px-1.5 py-1 text-center" />
                    {showAnswerKey && (
                      <td className="border border-slate-900 px-1.5 py-1 text-center font-bold bg-amber-50">
                        {item.expectedAnswer}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="mt-4 space-y-2 break-inside-avoid">
            <h2 className={sectionHeadingCls}>
              Lampiran 2. Lembar Kerja Murid / Job Sheet (Hal. 57, 86 &amp; 212)
            </h2>
            <p className="text-[0.9em]">
              <strong>Nama Pekerjaan:</strong> {c.jobSheet.namaPekerjaan}{" "}
              &nbsp;|&nbsp; <strong>Estimasi Durasi:</strong>{" "}
              {c.jobSheet.estimasiDurasi}
            </p>
            <div className="border border-slate-900 bg-slate-50 px-2.5 py-1.5 text-[0.88em]">
              <p className="font-bold mb-0.5">Ketentuan K3LH &amp; Etika Kerja Wajib:</p>
              <ol className="list-decimal pl-4 space-y-0.5">
                {k3lhLines.map((k, idx) => (
                  <li key={idx}>{k}</li>
                ))}
              </ol>
            </div>
            <table className="print-table w-full border-collapse text-[0.88em]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-900 px-1.5 py-1 w-8 text-center">
                    No
                  </th>
                  <th className="border border-slate-900 px-2 py-1 w-[30%] text-left">
                    Tahapan Kerja
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-left">
                    Panduan Isian / Catatan Hasil Kerja Murid
                  </th>
                </tr>
              </thead>
              <tbody>
                {c.jobSheet.langkahKerja.map((step, idx) => (
                  <tr key={idx}>
                    <td className="border border-slate-900 px-1.5 py-1.5 text-center font-mono align-top">
                      {idx + 1}.
                    </td>
                    <td className="border border-slate-900 px-2 py-1.5 font-bold align-top">
                      {step.title}
                    </td>
                    <td className="border border-slate-900 px-2 py-1.5 align-top">
                      <p>{step.instruction}</p>
                      <div className="h-6 border-b border-dotted border-slate-400 mt-1" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="mt-4 space-y-2 break-inside-avoid">
            <h2 className={sectionHeadingCls}>
              Lampiran 3. Jurnal Refleksi Murid (Hal. 56)
            </h2>
            <ol className="list-decimal pl-5 space-y-2.5 text-[0.9em]">
              {refleksiLines.map((q, idx) => (
                <li key={idx}>
                  <p className="font-medium">{q}</p>
                  <div className="h-5 border-b border-dotted border-slate-500 mt-1" />
                  <div className="h-5 border-b border-dotted border-slate-500" />
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      {/* LAMPIRAN 4: Ceklis Observasi Biner 0/1 */}
      {showRubricTables && c.objectives.length > 0 && (
        <section
          className={
            compactPreview
              ? "pt-4 mt-4 border-t-2 border-dashed border-slate-300 space-y-3"
              : "break-before-page pt-2 space-y-3"
          }
        >
          <h2 className={sectionHeadingCls}>
            Lampiran 4. Instrumen Observasi Biner 0/1 (Hal. 58–63 &amp; 90–97)
          </h2>
          <p className="text-[0.88em] italic">
            Petunjuk: Beri tanda centang (✓) pada kolom{" "}
            <strong>Skor 0 (Tidak dilakukan)</strong> atau{" "}
            <strong>Skor 1 (Dilakukan tanpa kesalahan)</strong>. Penugasan: 1 / 2
            / 3 / dst.
          </p>
          {c.objectives.map((o, i) => (
            <div key={o.id ?? i} className="break-inside-avoid space-y-1">
              <p className="text-[0.9em] font-bold">
                TP {i + 1} (
                {o.assessorRole === "INSTRUCTOR"
                  ? "Instruktur DUDI"
                  : "Guru Pembimbing"}{" "}
                · Bobot {o.weight}): {o.title}
              </p>
              <table className="print-table w-full border-collapse text-[0.85em]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-900 px-1.5 py-1 w-7 text-center">
                      No
                    </th>
                    <th className="border border-slate-900 px-2 py-1 text-left">
                      Indikator / Sub-Indikator Ketercapaian
                    </th>
                    <th className="border border-slate-900 px-1 py-1 w-12 text-center">
                      0
                    </th>
                    <th className="border border-slate-900 px-1 py-1 w-12 text-center">
                      1
                    </th>
                    <th className="border border-slate-900 px-2 py-1 w-28 text-left">
                      Catatan
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {o.indicators.map((ind, j) => (
                    <tr key={j}>
                      <td className="border border-slate-900 px-1.5 py-1 text-center font-mono">
                        {j + 1}.
                      </td>
                      <td className="border border-slate-900 px-2 py-1">
                        {ind.category && (
                          <span className="font-bold mr-1">[{ind.category}]</span>
                        )}
                        {ind.description}
                      </td>
                      <td className="border border-slate-900 px-1 py-1" />
                      <td className="border border-slate-900 px-1 py-1" />
                      <td className="border border-slate-900 px-2 py-1" />
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold">
                    <td
                      colSpan={2}
                      className="border border-slate-900 px-2 py-1 text-right"
                    >
                      JUMLAH SKOR (Maks. {o.indicators.length})
                    </td>
                    <td className="border border-slate-900 px-1 py-1" />
                    <td className="border border-slate-900 px-1 py-1" />
                    <td className="border border-slate-900 px-1.5 py-1 font-mono text-[0.88em]">
                      (Skor/{o.indicators.length})×100
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ))}
        </section>
      )}
    </article>
  );
}
