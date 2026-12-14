"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ClipboardCheck,
  FileDown,
  Files,
  Printer,
  Sparkles,
  Table2,
} from "lucide-react";
import type { ScoringConfig } from "@/lib/scoring";
import { formatDateId } from "@/lib/format";
import { BRANDING_DISABLED_VALUE, isBrandingDisabled } from "@/lib/branding";
import { PrintLetterhead } from "./BrandImages";

export type RubricPrintMode = "instrument" | "matrix" | "bundle";

export interface PrintableIndicator {
  id: string;
  category: string | null;
  description: string;
}

export interface PrintableObjective {
  id: string;
  title: string;
  description: string | null;
  assessorRole: "INSTRUCTOR" | "TEACHER";
  concentration: string | null;
  templateGroup: string | null;
  weight: number;
  defaultFollowUp: string | null;
  indicators: PrintableIndicator[];
}

export interface DudiRubricPrintData {
  dudi: {
    id: string;
    name: string;
    address: string;
    instructorName: string;
    instructorContact: string;
    concentration: string;
    instructorSignatureUrl?: string | null;
  };
  teacher: {
    id: string;
    name: string;
    nip: string;
    schoolName: string;
    schoolAddress: string;
    signatureUrl?: string | null;
  };
  config: ScoringConfig & {
    academicYear: string;
    cityName: string;
    headmasterName?: string;
    headmasterNip?: string;
  };
  letterheadUrl: string;
  instructorObjectives: PrintableObjective[];
  teacherObjectives: PrintableObjective[];
  placements: Array<{
    id: string;
    jobTitle: string;
    startDate: string;
    endDate: string;
    status: string;
    rotationOrder: number;
    student: {
      id: string;
      nis: string;
      name: string;
      className: string;
      programKeahlian: string;
      concentration: string;
    };
  }>;
  printedDateIso: string;
}

interface GroupedIndicatorRow {
  type: "category" | "item";
  label?: string;
  num?: number;
  description?: string;
  key: string;
}

function groupIndicatorsByCategory(
  indicators: PrintableIndicator[]
): GroupedIndicatorRow[] {
  const rows: GroupedIndicatorRow[] = [];
  let lastCategory: string | null = null;
  indicators.forEach((ind, idx) => {
    const cat = ind.category?.trim() || null;
    if (cat && cat !== lastCategory) {
      rows.push({
        type: "category",
        label: cat,
        key: `cat-${idx}-${cat}`,
      });
      lastCategory = cat;
    } else if (!cat) {
      lastCategory = null;
    }
    rows.push({
      type: "item",
      num: idx + 1,
      description: ind.description,
      key: ind.id,
    });
  });
  return rows;
}

function buildCriteriaRows(
  config: ScoringConfig,
  defaultFollowUp: string | null,
  role: "INSTRUCTOR" | "TEACHER"
): Array<{
  range: string;
  desc: string;
  predicate: string;
  followUp: string;
}> {
  const kkm = Math.round(config.minPassingScore);
  const tl = Math.round(config.followUpThreshold ?? config.minPassingScore);
  const is4Level = config.predicateMode === "PREDIKAT_4_LEVEL";
  const failFollowUp =
    defaultFollowUp?.trim() ||
    (role === "INSTRUCTOR"
      ? "Mendapat pendampingan intensif dari instruktur dunia kerja & guru pembimbing, serta wajib mengulangi item pekerjaan yang belum dikuasai."
      : "Diberikan penguatan karakter, pembimbingan penyusunan logbook/laporan, serta pendampingan oleh guru pembimbing PKL.");
  const midFollowUp =
    tl > kkm
      ? `Nilai < ${tl} mendapat pendampingan & pengulangan pada indikator yang belum tuntas (Panduan Hal. 192).`
      : "Mendapatkan pendampingan dan mengulangi item pekerjaan yang belum dikuasai.";
  const topFollowUp =
    role === "INSTRUCTOR"
      ? "Diberikan penguatan dan penugasan yang lebih kompleks secara mandiri dengan supervisi."
      : "Dipertahankan dan dapat dijadikan rujukan/bahan berbagi praktik baik.";

  const rows: Array<{
    range: string;
    desc: string;
    predicate: string;
    followUp: string;
  }> = [];

  if (kkm <= 90) {
    rows.push({
      range: "91 – 100",
      desc: "Memenuhi seluruh kriteria unjuk kerja dengan tambahan mutu/kualitas hasil pekerjaan atau menunjukkan kreativitas yang luar biasa.",
      predicate: is4Level ? "Sangat Baik" : "Kompeten",
      followUp: topFollowUp,
    });
  } else {
    rows.push({
      range: `${kkm} – 100`,
      desc: "Memenuhi seluruh kriteria unjuk kerja sesuai batas ketuntasan minimal sekolah.",
      predicate: is4Level ? "Sangat Baik" : "Kompeten",
      followUp: topFollowUp,
    });
  }

  if (kkm <= 81) {
    rows.push({
      range: "81 – 90",
      desc: "Memenuhi seluruh kriteria unjuk kerja tanpa pengulangan.",
      predicate: is4Level ? "Baik" : "Kompeten",
      followUp: topFollowUp,
    });
  } else if (kkm <= 90) {
    rows.push({
      range: `${kkm} – 90`,
      desc: "Memenuhi seluruh kriteria unjuk kerja tanpa pengulangan.",
      predicate: is4Level ? "Baik" : "Kompeten",
      followUp: topFollowUp,
    });
  }

  if (kkm <= 80) {
    rows.push({
      range: `${kkm} – 80`,
      desc: "Memenuhi seluruh kriteria unjuk kerja dengan pengulangan/revisi.",
      predicate: is4Level ? "Cukup" : "Kompeten",
      followUp: midFollowUp,
    });
  }

  rows.push({
    range: `0 – ${Math.max(0, kkm - 1)}`,
    desc: "Belum memenuhi seluruh kriteria unjuk kerja yang ditetapkan.",
    predicate: is4Level ? "Perlu Bimbingan" : "Belum Kompeten",
    followUp: failFollowUp,
  });

  return rows;
}

export function DudiRubricPrintClient({
  data,
  initialMode,
}: {
  data: DudiRubricPrintData;
  initialMode: RubricPrintMode;
}) {
  const [mode, setMode] = useState<RubricPrintMode>(initialMode);
  const [selectedPlacementId, setSelectedPlacementId] = useState<string>("");
  const [oneTpPerPage, setOneTpPerPage] = useState<boolean>(true);
  const [showNoteCol, setShowNoteCol] = useState<boolean>(true);
  const [showStudentRoster, setShowStudentRoster] = useState<boolean>(true);
  const [useImageKop, setUseImageKop] = useState<boolean>(
    !isBrandingDisabled(data.letterheadUrl)
  );
  const [showSignatures, setShowSignatures] = useState<boolean>(true);

  const { dudi, teacher, config, instructorObjectives, teacherObjectives, placements } =
    data;

  const selectedPlacement = useMemo(
    () => placements.find((p) => p.id === selectedPlacementId) ?? null,
    [placements, selectedPlacementId]
  );

  const allObjectives = useMemo(
    () => [...instructorObjectives, ...teacherObjectives],
    [instructorObjectives, teacherObjectives]
  );

  const instWeight = instructorObjectives.reduce((a, o) => a + o.weight, 0);
  const teachWeight = teacherObjectives.reduce((a, o) => a + o.weight, 0);
  const totalWeight = instWeight + teachWeight;
  const isWeighted = config.aggregationMode === "WEIGHTED";

  const uniqueJobTitles = Array.from(
    new Set(placements.map((p) => p.jobTitle.trim()).filter(Boolean))
  );

  const effectiveKopUrl = useImageKop
    ? data.letterheadUrl
    : BRANDING_DISABLED_VALUE;

  const yearLabel = new Date(data.printedDateIso).getFullYear();

  function renderInstrumentBlock(
    obj: PrintableObjective,
    tpNumber: number,
    forceBreakBefore: boolean,
    repeatKop: boolean
  ) {
    const isInstructor = obj.assessorRole === "INSTRUCTOR";
    const grouped = groupIndicatorsByCategory(obj.indicators);
    const maxScore = obj.indicators.length;
    const criteriaRows = buildCriteriaRows(
      config,
      obj.defaultFollowUp,
      obj.assessorRole
    );
    const pct =
      totalWeight > 0 ? Math.round((obj.weight / totalWeight) * 100) : 0;

    return (
      <section
        key={obj.id}
        className={`${forceBreakBefore ? "print-break-before mt-8 pt-6 border-t-2 border-dashed border-slate-300 print:mt-0 print:pt-0 print:border-t-0" : ""}`}
      >
        {repeatKop && (
          <PrintLetterhead
            letterheadUrl={effectiveKopUrl}
            schoolName={teacher.schoolName}
            schoolAddress={teacher.schoolAddress}
            title={
              isInstructor
                ? "Instrumen Asesmen Pembelajaran PKL"
                : "Instrumen Asesmen PKL oleh Guru Pembimbing"
            }
            subtitle={
              isInstructor
                ? `Dilaksanakan oleh Instruktur Dunia Kerja · Tahun Ajaran ${config.academicYear}`
                : `Monitoring, Logbook, Laporan & Presentasi · Tahun Ajaran ${config.academicYear}`
            }
          />
        )}

        {/* Identitas Lembar Asesmen (Hal. 58 & 90) */}
        <table className="w-full text-[8.8pt] mb-2.5 border-collapse">
          <tbody>
            <tr>
              <td className="py-0.5 w-44 font-semibold align-top">Nama Dunia Kerja</td>
              <td className="py-0.5 w-3 align-top">:</td>
              <td className="py-0.5 font-bold w-[38%]">{dudi.name}</td>
              <td className="py-0.5 w-32 font-semibold align-top pl-3">Penugasan ke-</td>
              <td className="py-0.5 w-3 align-top">:</td>
              <td className="py-0.5">1 / 2 / 3 / 4 / dst</td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">Nama Murid</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">
                {selectedPlacement ? (
                  <strong>{selectedPlacement.student.name}</strong>
                ) : (
                  "...................................................."
                )}
              </td>
              <td className="py-0.5 font-semibold align-top pl-3">NIS / Kelas</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">
                {selectedPlacement
                  ? `${selectedPlacement.student.nis} / ${selectedPlacement.student.className}`
                  : "............. / ..............."}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">Konsentrasi Keahlian</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">
                {selectedPlacement?.student.concentration ||
                  dudi.concentration ||
                  obj.concentration ||
                  "...................................................."}
              </td>
              <td className="py-0.5 font-semibold align-top pl-3">Tanggal Asesmen</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">....................................</td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold align-top">
                {isInstructor ? "Instruktur Dunia Kerja" : "Guru Pembimbing PKL"}
              </td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5">
                {isInstructor
                  ? dudi.instructorName
                  : `${teacher.name}${teacher.nip ? ` (NIP. ${teacher.nip})` : ""}`}
              </td>
              <td className="py-0.5 font-semibold align-top pl-3">Bobot TP</td>
              <td className="py-0.5 align-top">:</td>
              <td className="py-0.5 font-mono text-[8.2pt]">
                {isWeighted
                  ? `${obj.weight} (${pct}% dr total ${Number(totalWeight.toFixed(2))})`
                  : "Rerata sama"}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Box Tujuan Pembelajaran */}
        <div className="border border-slate-900 bg-slate-50 px-3 py-2 mb-2 text-[9pt]">
          <p className="text-[7.8pt] font-bold uppercase tracking-wide text-slate-700">
            Tujuan Pembelajaran {tpNumber} ({isInstructor ? "Penilai: Instruktur DUDI" : "Penilai: Guru Pembimbing PKL"})
          </p>
          <p className="font-bold text-slate-900 leading-snug mt-0.5">
            {obj.title}
          </p>
          {obj.description && (
            <p className="text-[7.8pt] text-slate-700 italic mt-0.5">
              {obj.description}
            </p>
          )}
        </div>

        {/* Petunjuk Pengisian (Verbatim selaras Hal. 58 & 90) */}
        <p className="text-[8pt] text-slate-800 mb-2 leading-snug">
          <strong>Petunjuk Pengisian:</strong> Berilah tanda centang ({" "}
          <strong>✓</strong> ) untuk setiap komponen dan indikator ketercapaian
          yang dilakukan oleh murid pada kolom yang disediakan (
          <strong>Tidak / 0</strong> = tidak dilakukan / belum sesuai harapan;{" "}
          <strong>Ya / 1</strong> = dilakukan dengan benar tanpa kesalahan).
        </p>

        {/* Tabel Indikator Skor Biner 0 / 1 (Hal. 58-59 & 90-92) */}
        <table className="print-table w-full border-collapse text-[8.4pt] mb-2">
          <thead>
            <tr className="bg-slate-100">
              <th
                rowSpan={2}
                className="border border-slate-900 px-1.5 py-1 text-center w-8"
              >
                No.
              </th>
              <th
                rowSpan={2}
                className="border border-slate-900 px-2 py-1 text-left"
              >
                Komponen dan Indikator Ketercapaian
              </th>
              <th
                colSpan={2}
                className="border border-slate-900 px-1.5 py-0.5 text-center w-24"
              >
                Skor
              </th>
              {showNoteCol && (
                <th
                  rowSpan={2}
                  className="border border-slate-900 px-2 py-1 text-left w-[24%]"
                >
                  Catatan Penting{" "}
                  {isInstructor ? "Instruktur" : "Guru"}
                </th>
              )}
            </tr>
            <tr className="bg-slate-100 text-[7.6pt]">
              <th className="border border-slate-900 px-1 py-0.5 text-center w-12">
                Tidak (0)
              </th>
              <th className="border border-slate-900 px-1 py-0.5 text-center w-12">
                Ya (1)
              </th>
            </tr>
          </thead>
          <tbody>
            {grouped.map((row) =>
              row.type === "category" ? (
                <tr key={row.key} className="bg-slate-50">
                  <td
                    colSpan={showNoteCol ? 5 : 4}
                    className="border border-slate-900 px-2 py-1 font-bold uppercase text-[7.6pt] tracking-wide text-slate-900"
                  >
                    {row.label}
                  </td>
                </tr>
              ) : (
                <tr key={row.key}>
                  <td className="border border-slate-900 px-1.5 py-1.5 text-center align-top tabular-nums">
                    {row.num}.
                  </td>
                  <td className="border border-slate-900 px-2 py-1.5 align-top leading-snug">
                    {row.description}
                  </td>
                  <td className="border border-slate-900 px-1 py-1.5 text-center align-middle" />
                  <td className="border border-slate-900 px-1 py-1.5 text-center align-middle" />
                  {showNoteCol && (
                    <td className="border border-slate-900 px-2 py-1.5 align-top" />
                  )}
                </tr>
              )
            )}
            <tr className="bg-slate-50 font-bold text-[8.4pt]">
              <td
                colSpan={2}
                className="border border-slate-900 px-2 py-1.5 text-right uppercase"
              >
                Jumlah Skor (Maksimal = {maxScore})
              </td>
              <td className="border border-slate-900 px-1 py-1.5 text-center" />
              <td className="border border-slate-900 px-1 py-1.5 text-center" />
              {showNoteCol && (
                <td className="border border-slate-900 px-2 py-1.5 text-[7.8pt] font-normal">
                  Total Ya (1) = ....... / {maxScore}
                </td>
              )}
            </tr>
          </tbody>
        </table>

        {/* Rumus Nilai Akhir (Hal. 59 & 92) */}
        <div className="avoid-break border border-slate-900 px-3 py-1.5 mb-2.5 text-[8.4pt] flex flex-wrap items-center justify-between gap-2 bg-white">
          <span className="font-bold">
            NILAI = ( JUMLAH SKOR ÷ SKOR MAKSIMAL ) × 100
          </span>
          <span className="font-mono">
            NILAI = ( ........ ÷ {maxScore} ) × 100 = <strong>..............</strong>
          </span>
        </div>

        {/* Kriteria Penilaian & Tindak Lanjut (Hal. 60 & 93) */}
        <div className="avoid-break mb-3">
          <p className="text-[8pt] font-bold uppercase mb-1">
            Kriteria Penilaian &amp; Tindak Lanjut (KKM: {config.minPassingScore}
            {config.followUpThreshold &&
            config.followUpThreshold !== config.minPassingScore
              ? ` · Batas Tindak Lanjut: ${config.followUpThreshold}`
              : ""}
            ):
          </p>
          <table className="print-table w-full border-collapse text-[7.6pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-900 px-1.5 py-1 text-center w-16">
                  Rentang
                </th>
                <th className="border border-slate-900 px-2 py-1 text-left w-[36%]">
                  Keterangan Ketercapaian
                </th>
                <th className="border border-slate-900 px-1.5 py-1 text-center w-24">
                  Predikat
                </th>
                <th className="border border-slate-900 px-2 py-1 text-left">
                  Tindak Lanjut
                </th>
              </tr>
            </thead>
            <tbody>
              {criteriaRows.map((cr) => (
                <tr key={cr.range}>
                  <td className="border border-slate-900 px-1.5 py-1 text-center font-mono font-bold tabular-nums align-top">
                    {cr.range}
                  </td>
                  <td className="border border-slate-900 px-2 py-1 align-top leading-snug">
                    {cr.desc}
                  </td>
                  <td className="border border-slate-900 px-1.5 py-1 text-center font-bold align-top">
                    {cr.predicate}
                  </td>
                  <td className="border border-slate-900 px-2 py-1 align-top leading-snug">
                    {cr.followUp}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Rekomendasi Ketercapaian (Hal. 93) & Tanda Tangan */}
        <div className="avoid-break flex flex-wrap items-end justify-between gap-4 pt-1 text-[8.5pt]">
          <div className="space-y-1.5">
            <p className="font-bold">Rekomendasi Ketercapaian:</p>
            {config.predicateMode === "PREDIKAT_4_LEVEL" ? (
              <div className="flex flex-wrap gap-3 text-[8pt] font-semibold">
                <span>☐ SANGAT BAIK</span>
                <span>☐ BAIK</span>
                {config.minPassingScore <= 80 && <span>☐ CUKUP</span>}
                <span>☐ PERLU BIMBINGAN</span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-5 text-[8.5pt] font-bold">
                <span>☐ KOMPETEN</span>
                <span>☐ BELUM KOMPETEN</span>
              </div>
            )}
            <p className="text-[7.5pt] text-slate-600 pt-1">
              *Sumber format: Panduan Mapel PKL SMK Revisi 2026 (Hal. 58–63 &amp; 90–97).
            </p>
          </div>
          <div className="text-center min-w-[200px]">
            <p>
              {config.cityName}, ................................ {yearLabel}
            </p>
            <p className="mt-0.5">
              {isInstructor ? "Instruktur Dunia Kerja" : "Guru Pembimbing PKL"}
            </p>
            {showSignatures &&
            (isInstructor
              ? dudi.instructorSignatureUrl
              : teacher.signatureUrl) ? (
              <div className="h-12 flex items-center justify-center my-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    (isInstructor
                      ? dudi.instructorSignatureUrl
                      : teacher.signatureUrl) ?? ""
                  }
                  alt="Tanda Tangan Digital"
                  className="max-h-12 max-w-[155px] object-contain"
                />
              </div>
            ) : (
              <div className="h-12" />
            )}
            <p className="font-bold underline">
              {isInstructor ? dudi.instructorName : teacher.name}
            </p>
            {!isInstructor && teacher.nip && (
              <p className="text-[7.6pt] font-mono">NIP. {teacher.nip}</p>
            )}
            {isInstructor && (
              <p className="text-[7.5pt] text-slate-600">{dudi.name}</p>
            )}
          </div>
        </div>
      </section>
    );
  }

  function renderMatrixSection() {
    return (
      <section>
        <PrintLetterhead
          letterheadUrl={effectiveKopUrl}
          schoolName={teacher.schoolName}
          schoolAddress={teacher.schoolAddress}
          title="Daftar Tujuan Pembelajaran (ATP) & Lembar Observasi PKL"
          subtitle={`Kesepakatan Perencanaan & Instrumen Dunia Kerja · Tahun Ajaran ${config.academicYear}`}
        />

        {/* Tabel Pengorganisasian PKL pada Dunia Kerja (Selaras Tabel 4 Hal. 40) */}
        <table className="print-table w-full border-collapse text-[8.8pt] mb-3.5">
          <tbody>
            <tr>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold w-52">
                Nama Dunia Kerja (DUDI)
              </td>
              <td className="border border-slate-900 px-2.5 py-1 font-bold">
                {dudi.name}
              </td>
            </tr>
            {dudi.address && (
              <tr>
                <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                  Alamat Dunia Kerja
                </td>
                <td className="border border-slate-900 px-2.5 py-1">
                  {dudi.address}
                </td>
              </tr>
            )}
            <tr>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                Konsentrasi Keahlian
              </td>
              <td className="border border-slate-900 px-2.5 py-1">
                {dudi.concentration || "—"}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                Posisi / Bidang Kerja (Job Title)
              </td>
              <td className="border border-slate-900 px-2.5 py-1">
                {uniqueJobTitles.length > 0
                  ? uniqueJobTitles.join(", ")
                  : "Sesuai penugasan unit kerja DUDI"}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                Jumlah Murid Ditempatkan
              </td>
              <td className="border border-slate-900 px-2.5 py-1 tabular-nums">
                {placements.length > 0 ? `${placements.length} murid` : "—"}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                Guru Pembimbing PKL
              </td>
              <td className="border border-slate-900 px-2.5 py-1">
                {teacher.name}
                {teacher.nip ? ` (NIP. ${teacher.nip})` : ""}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                Instruktur Dunia Kerja
              </td>
              <td className="border border-slate-900 px-2.5 py-1">
                {dudi.instructorName}
                {dudi.instructorContact ? ` (${dudi.instructorContact})` : ""}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 bg-slate-50 px-2.5 py-1 font-bold">
                Skema Penilaian &amp; KKM
              </td>
              <td className="border border-slate-900 px-2.5 py-1">
                Skor Biner 0/1 · KKM <strong>{config.minPassingScore}</strong> ·{" "}
                {isWeighted && totalWeight > 0
                  ? `Pembobotan (Hal. 222): DUDI ${Math.round(
                      (instWeight / totalWeight) * 100
                    )}% (${Number(instWeight.toFixed(2))}) : Guru ${Math.round(
                      (teachWeight / totalWeight) * 100
                    )}% (${Number(teachWeight.toFixed(2))})`
                  : "Rerata Sederhana (semua TP berbobot sama)"}
              </td>
            </tr>
          </tbody>
        </table>

        {selectedPlacement && (
          <p className="text-[8.6pt] mb-2">
            <strong>Murid Terpilih:</strong> {selectedPlacement.student.name}{" "}
            (NIS {selectedPlacement.student.nis} · Kelas{" "}
            {selectedPlacement.student.className} · Periode{" "}
            {formatDateId(selectedPlacement.startDate)} s.d.{" "}
            {formatDateId(selectedPlacement.endDate)})
          </p>
        )}

        {/* Tabel Ringkasan TP & Lembar Observasi (Hal. 49 & 98-99) */}
        <p className="text-[9pt] font-bold mb-1">
          A. Daftar Tujuan Pembelajaran (Total {allObjectives.length} TP:{" "}
          {instructorObjectives.length} TP DUDI + {teacherObjectives.length} TP Guru)
        </p>
        <table className="print-table w-full border-collapse text-[8.4pt] mb-2">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-900 px-1.5 py-1.5 text-center w-8">
                No.
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-left w-[38%]">
                Tujuan Pembelajaran
              </th>
              <th className="border border-slate-900 px-1.5 py-1.5 text-center w-20">
                Penilai
              </th>
              <th className="border border-slate-900 px-1.5 py-1.5 text-center w-14">
                Indikator
              </th>
              {isWeighted && (
                <th className="border border-slate-900 px-1.5 py-1.5 text-center w-14">
                  Bobot
                </th>
              )}
              <th className="border border-slate-900 px-1.5 py-1.5 text-center w-20">
                Ketercapaian
                <br />
                <span className="font-normal text-[7pt]">(Ya / Tidak)</span>
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-left">
                Deskripsi / Catatan
              </th>
            </tr>
          </thead>
          <tbody>
            {allObjectives.map((obj, idx) => {
              const pct =
                totalWeight > 0
                  ? Math.round((obj.weight / totalWeight) * 100)
                  : 0;
              return (
                <tr key={obj.id}>
                  <td className="border border-slate-900 px-1.5 py-2 text-center align-top tabular-nums">
                    {idx + 1}.
                  </td>
                  <td className="border border-slate-900 px-2 py-2 align-top leading-snug">
                    <p className="font-medium">{obj.title}</p>
                    {obj.templateGroup && obj.templateGroup !== "CUSTOM" && (
                      <p className="text-[7pt] font-mono text-slate-600 mt-0.5">
                        [{obj.templateGroup}]
                      </p>
                    )}
                  </td>
                  <td className="border border-slate-900 px-1.5 py-2 text-center align-top text-[7.6pt] font-semibold">
                    {obj.assessorRole === "INSTRUCTOR"
                      ? "Instruktur DUDI"
                      : "Guru Pembimbing"}
                  </td>
                  <td className="border border-slate-900 px-1.5 py-2 text-center align-top font-mono tabular-nums">
                    {obj.indicators.length}
                  </td>
                  {isWeighted && (
                    <td className="border border-slate-900 px-1.5 py-2 text-center align-top font-mono tabular-nums text-[7.8pt]">
                      {obj.weight}
                      <span className="block text-[6.8pt] text-slate-600">
                        ({pct}%)
                      </span>
                    </td>
                  )}
                  <td className="border border-slate-900 px-1.5 py-2 text-center align-top text-[7.8pt] text-slate-600">
                    Ya / Tidak
                  </td>
                  <td className="border border-slate-900 px-2 py-2 align-top text-[7.4pt] text-slate-500 italic">
                    {idx === 0
                      ? "Sudah menguasai ... (Ya), namun perlu ditingkatkan dalam ... (Tidak)."
                      : ""}
                  </td>
                </tr>
              );
            })}
            <tr className="bg-slate-50 font-bold text-[8.2pt]">
              <td
                colSpan={3}
                className="border border-slate-900 px-2 py-1.5 text-right uppercase"
              >
                Total
              </td>
              <td className="border border-slate-900 px-1.5 py-1.5 text-center font-mono tabular-nums">
                {allObjectives.reduce((a, o) => a + o.indicators.length, 0)}
              </td>
              {isWeighted && (
                <td className="border border-slate-900 px-1.5 py-1.5 text-center font-mono tabular-nums">
                  {Number(totalWeight.toFixed(2))} (100%)
                </td>
              )}
              <td
                colSpan={2}
                className="border border-slate-900 px-2 py-1.5 font-normal text-[7.6pt]"
              >
                {instructorObjectives.length} TP DUDI + {teacherObjectives.length} TP Guru
              </td>
            </tr>
          </tbody>
        </table>
        <p className="text-[7.5pt] italic text-slate-600 mb-3">
          *PENTING: Jumlah TP menyesuaikan tugas kerja (<em>job task</em>) yang
          ada di masing-masing dunia kerja (Panduan Mapel PKL SMK Revisi 2026
          Hal. 40, 49 &amp; 98).
        </p>

        {/* Daftar Murid Ditempatkan (opsional) */}
        {showStudentRoster && placements.length > 0 && (
          <div className="avoid-break mb-3">
            <p className="text-[8.8pt] font-bold mb-1">
              B. Daftar Murid Ditempatkan di {dudi.name}
            </p>
            <table className="print-table w-full border-collapse text-[8pt]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-900 px-1.5 py-1 text-center w-8">
                    No.
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-center w-20">
                    NIS
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-left">
                    Nama Murid
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-center w-24">
                    Kelas
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-left">
                    Posisi / Periode
                  </th>
                </tr>
              </thead>
              <tbody>
                {placements.map((pl, idx) => (
                  <tr key={pl.id}>
                    <td className="border border-slate-900 px-1.5 py-1 text-center tabular-nums">
                      {idx + 1}.
                    </td>
                    <td className="border border-slate-900 px-2 py-1 text-center font-mono tabular-nums">
                      {pl.student.nis}
                    </td>
                    <td className="border border-slate-900 px-2 py-1 font-medium">
                      {pl.student.name}
                    </td>
                    <td className="border border-slate-900 px-2 py-1 text-center">
                      {pl.student.className}
                    </td>
                    <td className="border border-slate-900 px-2 py-1 text-[7.6pt]">
                      {pl.jobTitle ? `${pl.jobTitle} · ` : ""}
                      {formatDateId(pl.startDate)} s.d. {formatDateId(pl.endDate)}
                      {pl.rotationOrder > 1 ? ` (R${pl.rotationOrder})` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Kotak Catatan (Hal. 99) */}
        <div className="avoid-break grid grid-cols-1 gap-2 text-[8.4pt] mb-4">
          <div className="border border-slate-900 p-2 min-h-[44px]">
            <p className="font-bold text-[8pt]">Catatan Guru Pembimbing PKL:</p>
          </div>
          <div className="border border-slate-900 p-2 min-h-[44px]">
            <p className="font-bold text-[8pt]">Catatan Instruktur Dunia Kerja:</p>
          </div>
        </div>

        {/* Tanda Tangan Pengesahan (Hal. 99) */}
        <div className="avoid-break mt-4 text-[8.8pt]">
          <p className="text-right mb-3">
            {config.cityName}, {formatDateId(data.printedDateIso)}
          </p>
          <div className="grid grid-cols-2 gap-8 text-center">
            <div>
              <p>Disetujui / Diketahui,</p>
              <p className="font-semibold">Guru Pembimbing PKL</p>
              {showSignatures && teacher.signatureUrl ? (
                <div className="h-14 flex items-center justify-center my-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={teacher.signatureUrl}
                    alt={`TTD ${teacher.name}`}
                    className="max-h-14 max-w-[160px] object-contain"
                  />
                </div>
              ) : (
                <div className="h-14" />
              )}
              <p className="font-bold underline">{teacher.name}</p>
              {teacher.nip && (
                <p className="text-[7.8pt] font-mono">NIP. {teacher.nip}</p>
              )}
            </div>
            <div>
              <p>Disepakati bersama,</p>
              <p className="font-semibold">Instruktur Dunia Kerja</p>
              <p className="text-[7.5pt] text-slate-600">{dudi.name}</p>
              {showSignatures && dudi.instructorSignatureUrl ? (
                <div className="h-12 flex items-center justify-center my-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={dudi.instructorSignatureUrl}
                    alt={`TTD ${dudi.instructorName}`}
                    className="max-h-12 max-w-[160px] object-contain"
                  />
                </div>
              ) : (
                <div className="h-10" />
              )}
              <p className="font-bold underline">{dudi.instructorName}</p>
            </div>
          </div>
          {config.headmasterName && (
            <div className="text-center mt-4">
              <p>Mengetahui,</p>
              <p>Kepala {teacher.schoolName}</p>
              <div className="h-12" />
              <p className="font-bold underline">{config.headmasterName}</p>
              {config.headmasterNip && (
                <p className="text-[7.8pt] font-mono">
                  NIP. {config.headmasterNip}
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    );
  }

  const hasAnyTp =
    mode === "instrument"
      ? instructorObjectives.length > 0
      : allObjectives.length > 0;

  return (
    <div className="min-h-screen bg-app-gradient py-6 px-4 print:bg-white print:p-0">
      {/* Non-printable Toolbar */}
      <div className="no-print max-w-[210mm] mx-auto mb-4 rounded-2xl border border-line card-glass px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/dashboard/rubrics"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Rubric Builder
          </Link>

          <div className="flex flex-wrap items-center gap-1 bg-canvas p-1 rounded-lg border border-line">
            <button
              type="button"
              onClick={() => setMode("instrument")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                mode === "instrument"
                  ? "bg-brand-gradient text-white shadow-2xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Instrumen DUDI ({instructorObjectives.length} TP)
            </button>
            <button
              type="button"
              onClick={() => setMode("matrix")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                mode === "matrix"
                  ? "bg-brand-gradient text-white shadow-2xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Matriks TP / ATP (Hal. 40 &amp; 98)
            </button>
            <button
              type="button"
              onClick={() => setMode("bundle")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                mode === "bundle"
                  ? "bg-brand-gradient text-white shadow-2xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <Files className="w-3.5 h-3.5" />
              Paket Lengkap ({allObjectives.length} TP)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/api/reports/dudi-rubric/${dudi.id}/export-word`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3.5 py-2 text-xs font-bold transition-colors"
            >
              <FileDown className="w-4 h-4" />
              Unduh Word (.doc)
            </a>
            <button
              type="button"
              disabled={!hasAnyTp}
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-sm transition-all disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF
            </button>
          </div>
        </div>

        {/* Sub-options row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line/70 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <label className="font-semibold text-muted" htmlFor="studentPrefill">
              Isi identitas murid:
            </label>
            <select
              id="studentPrefill"
              value={selectedPlacementId}
              onChange={(e) => setSelectedPlacementId(e.target.value)}
              className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-medium text-ink"
            >
              <option value="">Kosong / Template Umum (untuk fotokopi)</option>
              {placements.map((pl) => (
                <option key={pl.id} value={pl.id}>
                  {pl.student.name} ({pl.student.nis} · {pl.student.className})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3">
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
                checked={showSignatures}
                onChange={(e) => setShowSignatures(e.target.checked)}
              />
              TTD Digital
            </label>
            {(mode === "instrument" || mode === "bundle") && (
              <>
                <label className="inline-flex items-center gap-1.5 font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={oneTpPerPage}
                    onChange={(e) => setOneTpPerPage(e.target.checked)}
                  />
                  1 TP per halaman
                </label>
                <label className="inline-flex items-center gap-1.5 font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showNoteCol}
                    onChange={(e) => setShowNoteCol(e.target.checked)}
                  />
                  Kolom catatan
                </label>
              </>
            )}
            {(mode === "matrix" || mode === "bundle") && placements.length > 0 && (
              <label className="inline-flex items-center gap-1.5 font-semibold text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={showStudentRoster}
                  onChange={(e) => setShowStudentRoster(e.target.checked)}
                />
                Daftar murid
              </label>
            )}
          </div>
        </div>
      </div>

      {/* A4 Sheet */}
      {!hasAnyTp ? (
        <div className="max-w-[210mm] mx-auto rounded-2xl border border-line bg-white p-10 text-center space-y-3 shadow-sm">
          <p className="text-sm font-bold text-brand-950">
            DUDI &ldquo;{dudi.name}&rdquo; belum memiliki Tujuan Pembelajaran{" "}
            {mode === "instrument" ? "Instruktur DUDI" : ""}.
          </p>
          <p className="text-xs text-muted max-w-md mx-auto">
            Muat template resmi 4 TP dari Panduan 2026 atau buat TP manual
            terlebih dahulu agar lembar instrumen asesmen dapat dicetak.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link
              href={`/dashboard/rubrics?dudiId=${dudi.id}&openPreset=1`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Muat Template TP untuk {dudi.name}
            </Link>
            {mode === "instrument" && teacherObjectives.length > 0 && (
              <button
                type="button"
                onClick={() => setMode("matrix")}
                className="rounded-xl border border-line bg-white hover:bg-slate-50 px-4 py-2 text-xs font-semibold text-ink"
              >
                Lihat Matriks ({teacherObjectives.length} TP Guru)
              </button>
            )}
          </div>
        </div>
      ) : (
        <article className="print-sheet max-w-[210mm] min-h-[297mm] mx-auto bg-white border border-slate-300 shadow-md px-[14mm] py-[11mm] text-slate-900 text-[10pt] leading-[1.35]">
          {mode === "instrument" &&
            instructorObjectives.map((obj, idx) =>
              renderInstrumentBlock(
                obj,
                idx + 1,
                oneTpPerPage && idx > 0,
                idx === 0 || oneTpPerPage
              )
            )}

          {mode === "matrix" && renderMatrixSection()}

          {mode === "bundle" && (
            <>
              {renderMatrixSection()}
              {instructorObjectives.map((obj, idx) =>
                renderInstrumentBlock(
                  obj,
                  idx + 1,
                  idx === 0 || oneTpPerPage,
                  idx === 0 || oneTpPerPage
                )
              )}
              {teacherObjectives.map((obj, idx) =>
                renderInstrumentBlock(
                  obj,
                  instructorObjectives.length + idx + 1,
                  idx === 0 || oneTpPerPage,
                  idx === 0 || oneTpPerPage
                )
              )}
            </>
          )}
        </article>
      )}
    </div>
  );
}
