"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CreditCard,
  FileDown,
  Globe,
  Printer,
  QrCode,
  Table2,
} from "lucide-react";
import type { AdminPortalDirectoryPayload } from "@/lib/admin-portals";
import { BRANDING_DISABLED_VALUE, isBrandingDisabled } from "@/lib/branding";
import { formatDateId } from "@/lib/format";
import { buildFullPortalUrl, resolveEffectiveOrigin } from "@/lib/portal-url";
import { generateQrDataUrl } from "@/lib/qr";
import { PrintLetterhead } from "./BrandImages";

type PrintMode = "table" | "cards";
type PrintScope = "ALL" | "STUDENTS" | "DUDIS";

export function AdminPortalsPrintClient({
  payload,
  initialMode = "table",
  initialScope = "ALL",
  originBase = "",
  backHref = "/dashboard/admin/portals",
  wordApiBase = "/api/admin/portals/export-word",
}: {
  payload: AdminPortalDirectoryPayload;
  initialMode?: PrintMode;
  initialScope?: PrintScope;
  originBase?: string;
  backHref?: string;
  wordApiBase?: string;
}) {
  const [mode, setMode] = useState<PrintMode>(initialMode);
  const [scope, setScope] = useState<PrintScope>(initialScope);
  const [useImageKop, setUseImageKop] = useState(
    !isBrandingDisabled(payload.school.letterheadUrl)
  );
  const [showQr, setShowQr] = useState(true);
  const [dudiQrMap, setDudiQrMap] = useState<Record<string, string>>({});
  const [muridQr, setMuridQr] = useState("");
  const [qrLoading, setQrLoading] = useState(false);
  const [browserOrigin, setBrowserOrigin] = useState(originBase);
  const [customDomain, setCustomDomain] = useState(
    payload.school.portalBaseUrl || ""
  );

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setBrowserOrigin(window.location.origin);
    }
  }, []);

  const effectiveOrigin = resolveEffectiveOrigin(
    customDomain || payload.school.portalBaseUrl,
    browserOrigin || originBase
  );

  const { school, filters, filterOptions, students, dudis } = payload;
  const showStudents = scope === "ALL" || scope === "STUDENTS";
  const showDudis = scope === "ALL" || scope === "DUDIS";

  const printedDateLabel = formatDateId(payload.generatedAt);
  const muridFullUrl = buildFullPortalUrl(effectiveOrigin, "/murid");

  useEffect(() => {
    if (!showQr) {
      setQrLoading(false);
      return;
    }

    let cancelled = false;
    setQrLoading(true);

    void (async () => {
      const [nextMuridQr, dudiEntries] = await Promise.all([
        generateQrDataUrl(muridFullUrl, 220),
        Promise.all(
          dudis.map(async (d) => {
            const fullUrl = buildFullPortalUrl(effectiveOrigin, d.portalPath);
            const dataUrl = await generateQrDataUrl(fullUrl, 240);
            return [d.id, dataUrl] as const;
          })
        ),
      ]);

      if (cancelled) return;
      setMuridQr(nextMuridQr);
      setDudiQrMap(Object.fromEntries(dudiEntries));
      setQrLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [effectiveOrigin, muridFullUrl, dudis, showQr]);

  const activeFilterParts: string[] = [];
  if (filters.teacherId) {
    const t = filterOptions.teachers.find((x) => x.id === filters.teacherId);
    activeFilterParts.push(`Guru: ${t?.name ?? filters.teacherId}`);
  }
  if (filters.className) activeFilterParts.push(`Kelas: ${filters.className}`);
  if (filters.concentration)
    activeFilterParts.push(`Konsentrasi: ${filters.concentration}`);
  if (filters.dudiId) {
    const d = filterOptions.dudis.find((x) => x.id === filters.dudiId);
    activeFilterParts.push(`DUDI: ${d?.name ?? filters.dudiId}`);
  }
  if (filters.status && filters.status !== "ALL")
    activeFilterParts.push(`Status: ${filters.status}`);
  if (filters.q) activeFilterParts.push(`Kata kunci: "${filters.q}"`);

  const filterSummary =
    activeFilterParts.length > 0
      ? activeFilterParts.join(" · ")
      : "Semua Data Aktif";

  const wordParams = new URLSearchParams();
  if (filters.teacherId) wordParams.set("teacherId", filters.teacherId);
  if (filters.className) wordParams.set("className", filters.className);
  if (filters.concentration) wordParams.set("concentration", filters.concentration);
  if (filters.dudiId) wordParams.set("dudiId", filters.dudiId);
  if (filters.status && filters.status !== "ALL")
    wordParams.set("status", filters.status);
  if (filters.q) wordParams.set("q", filters.q);
  wordParams.set("scope", scope);
  wordParams.set("mode", mode);
  wordParams.set("qr", showQr ? "1" : "0");
  if (effectiveOrigin) wordParams.set("origin", effectiveOrigin);

  return (
    <div className="min-h-screen bg-slate-100 pb-12 print:bg-white print:pb-0">
      <style>{`@media print { @page { size: ${mode === "table" ? "A4 landscape" : "A4 portrait"}; margin: 11mm 12mm; } }`}</style>
      <div className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-line px-4 sm:px-6 py-3 mb-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-brand-950"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Direktori Portal Murid &amp; DUDI
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <label
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink bg-canvas border border-line rounded-xl px-2.5 py-1"
              title="Kosongkan untuk otomatis mengikuti domain browser saat ini"
            >
              <Globe className="w-3.5 h-3.5 text-brand-700 shrink-0" />
              <span className="hidden md:inline text-muted">Domain:</span>
              <input
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                placeholder={browserOrigin || "Otomatis"}
                className="w-40 sm:w-48 bg-white rounded-lg px-2 py-0.5 text-[11px] font-mono border border-line"
              />
            </label>
            <div className="flex items-center gap-1 rounded-xl border border-line bg-canvas p-1">
              {[
                { id: "ALL" as const, label: "Semua" },
                { id: "STUDENTS" as const, label: `Murid (${students.length})` },
                { id: "DUDIS" as const, label: `DUDI (${dudis.length})` },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setScope(s.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                    scope === s.id
                      ? "bg-brand-900 text-white"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-line bg-canvas p-1">
              <button
                type="button"
                onClick={() => setMode("table")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  mode === "table"
                    ? "bg-emerald-700 text-white"
                    : "text-muted hover:text-ink"
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                Tabel Rekap
              </button>
              <button
                type="button"
                onClick={() => setMode("cards")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  mode === "cards"
                    ? "bg-emerald-700 text-white"
                    : "text-muted hover:text-ink"
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                Kartu Potong
              </button>
            </div>

            {!isBrandingDisabled(school.letterheadUrl) && (
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink bg-canvas border border-line rounded-lg px-2.5 py-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useImageKop}
                  onChange={(e) => setUseImageKop(e.target.checked)}
                  className="rounded"
                />
                Kop Gambar
              </label>
            )}

            <label
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink bg-canvas border border-line rounded-lg px-2.5 py-1.5 cursor-pointer select-none"
              title="Sertakan QR Code otomatis pada Magic Link DUDI & Kartu Portal"
            >
              <input
                type="checkbox"
                checked={showQr}
                onChange={(e) => setShowQr(e.target.checked)}
                className="rounded"
              />
              <QrCode className="w-3.5 h-3.5 text-brand-700" />
              QR Code
            </label>

            <a
              href={`${wordApiBase}?${wordParams.toString()}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3.5 py-2 text-xs font-bold transition-colors"
            >
              <FileDown className="w-4 h-4" />
              Unduh Word (.doc)
            </a>

            <button
              type="button"
              disabled={showQr && qrLoading}
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-sm disabled:opacity-60"
            >
              <Printer className="w-4 h-4" />
              {showQr && qrLoading ? "Menyiapkan QR..." : "Cetak / Simpan PDF"}
            </button>
          </div>
        </div>
      </div>

      {/* Landscape/Portrait Adaptive Sheet */}
      <article
        className={`print-sheet ${
          mode === "table" ? "max-w-[297mm]" : "max-w-[210mm]"
        } min-h-[210mm] mx-auto bg-white border border-slate-300 shadow-md px-[12mm] py-[10mm] text-slate-900 text-[9.5pt] leading-[1.35]`}
      >
        <PrintLetterhead
          letterheadUrl={
            useImageKop ? school.letterheadUrl : BRANDING_DISABLED_VALUE
          }
          schoolName={school.name}
          schoolAddress={school.address}
          title={
            mode === "cards"
              ? "Kartu Akses Akun Portal Murid & Mitra DUDI"
              : "Daftar Akun & Kredensial Portal Murid dan Mitra DUDI"
          }
          subtitle={`Tahun Ajaran ${school.academicYear} · Filter: ${filterSummary}`}
        />

        {mode === "table" ? (
          <div className="space-y-6">
            {showStudents && (
              <section>
                  <h2 className="text-[10pt] font-bold uppercase bg-slate-100 border-l-4 border-slate-900 px-2.5 py-1 mb-2">
                  A. Akun Portal Murid ({students.length} Murid) — Akses: {muridFullUrl}
                </h2>
                <table className="print-table w-full border-collapse text-[8.2pt]">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="border border-slate-900 px-1.5 py-1 w-8 text-center">
                        No
                      </th>
                      <th className="border border-slate-900 px-2 py-1 w-20 text-left">
                        NIS
                      </th>
                      <th className="border border-slate-900 px-2 py-1 text-left">
                        Nama Murid &amp; Konsentrasi
                      </th>
                      <th className="border border-slate-900 px-2 py-1 w-20 text-center">
                        Kelas
                      </th>
                      <th className="border border-slate-900 px-2 py-1 w-36 text-left">
                        Guru Pembimbing
                      </th>
                      <th className="border border-slate-900 px-2 py-1 w-44 text-left">
                        Penempatan DUDI
                      </th>
                      <th className="border border-slate-900 px-2 py-1 w-20 text-center">
                        PIN Portal
                      </th>
                      <th className="border border-slate-900 px-2 py-1 w-28 text-center">
                        Aktivitas
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="border border-slate-900 px-2 py-3 text-center italic text-slate-500"
                        >
                          Tidak ada data akun Portal Murid sesuai filter.
                        </td>
                      </tr>
                    ) : (
                      students.map((s, idx) => (
                        <tr key={s.id}>
                          <td className="border border-slate-900 px-1.5 py-1 text-center">
                            {idx + 1}.
                          </td>
                          <td className="border border-slate-900 px-2 py-1 font-mono font-semibold">
                            {s.nis}
                          </td>
                          <td className="border border-slate-900 px-2 py-1">
                            <strong>{s.name}</strong>
                            <br />
                            <span className="text-[7.5pt] text-slate-600">
                              {s.concentration}
                            </span>
                          </td>
                          <td className="border border-slate-900 px-2 py-1 text-center">
                            {s.className}
                          </td>
                          <td className="border border-slate-900 px-2 py-1">
                            {s.teacherName}
                          </td>
                          <td className="border border-slate-900 px-2 py-1">
                            {s.rotationSummary}
                          </td>
                          <td className="border border-slate-900 px-2 py-1 text-center font-mono font-bold tracking-wider">
                            {s.portalPin || "—"}
                          </td>
                          <td className="border border-slate-900 px-2 py-1 text-center">
                            {s.submissionCount} Tugas · {s.logbookCount} Jurnal
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </section>
            )}

            {showDudis && (
              <section className={showStudents ? "pt-2" : ""}>
                <h2 className="text-[10pt] font-bold uppercase bg-slate-100 border-l-4 border-slate-900 px-2.5 py-1 mb-2">
                  B. Akun Portal Mitra DUDI ({dudis.length} Mitra) — Magic Link + PIN 6-Digit
                </h2>
                <table className="print-table w-full border-collapse text-[8.2pt]">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="border border-slate-900 px-1.5 py-1 w-8 text-center">
                        No
                      </th>
                      <th className="border border-slate-900 px-2 py-1 text-left">
                        Nama Mitra DUDI &amp; Konsentrasi
                      </th>
                      <th className="border border-slate-900 px-2 py-1 w-36 text-left">
                        Instruktur &amp; Kontak
                      </th>
                      <th className="border border-slate-900 px-2 py-1 w-36 text-left">
                        Guru Pembimbing
                      </th>
                      <th className="border border-slate-900 px-2 py-1 w-48 text-left">
                        Magic Link Portal
                      </th>
                      {showQr && (
                        <th className="border border-slate-900 px-1.5 py-1 w-[22mm] text-center">
                          QR Akses
                        </th>
                      )}
                      <th className="border border-slate-900 px-2 py-1 w-20 text-center">
                        PIN
                      </th>
                      <th className="border border-slate-900 px-2 py-1 w-16 text-center">
                        Murid
                      </th>
                      <th className="border border-slate-900 px-2 py-1 w-24 text-center">
                        Rubrik &amp; Nilai
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {dudis.length === 0 ? (
                      <tr>
                        <td
                          colSpan={showQr ? 9 : 8}
                          className="border border-slate-900 px-2 py-3 text-center italic text-slate-500"
                        >
                          Tidak ada data akun Portal Mitra DUDI sesuai filter.
                        </td>
                      </tr>
                    ) : (
                      dudis.map((d, idx) => (
                        <tr key={d.id}>
                          <td className="border border-slate-900 px-1.5 py-1 text-center">
                            {idx + 1}.
                          </td>
                          <td className="border border-slate-900 px-2 py-1">
                            <strong>{d.name}</strong>
                            <br />
                            <span className="text-[7.5pt] text-slate-600">
                              {d.concentration}
                            </span>
                          </td>
                          <td className="border border-slate-900 px-2 py-1">
                            {d.instructorName}
                            {d.instructorContact && (
                              <>
                                <br />
                                <span className="text-[7.5pt] text-slate-600">
                                  {d.instructorContact}
                                </span>
                              </>
                            )}
                          </td>
                          <td className="border border-slate-900 px-2 py-1">
                            {d.teacherName}
                          </td>
                          <td className="border border-slate-900 px-2 py-1 font-mono text-[7.4pt] break-all">
                            {buildFullPortalUrl(effectiveOrigin, d.portalPath)}
                          </td>
                          {showQr && (
                            <td className="border border-slate-900 p-1 text-center align-middle">
                              {dudiQrMap[d.id] ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={dudiQrMap[d.id]}
                                  alt={`QR ${d.name}`}
                                  className="w-[17mm] h-[17mm] mx-auto block border border-slate-300 bg-white p-[0.5mm]"
                                  style={{ imageRendering: "pixelated" }}
                                />
                              ) : (
                                <span className="text-[7pt] text-slate-400">...</span>
                              )}
                            </td>
                          )}
                          <td className="border border-slate-900 px-2 py-1 text-center font-mono font-bold tracking-wider">
                            {d.accessPin || "—"}
                          </td>
                          <td className="border border-slate-900 px-2 py-1 text-center">
                            {d.studentCount}
                          </td>
                          <td className="border border-slate-900 px-2 py-1 text-center">
                            {d.objectiveCount} TP · {d.assessmentCount} Nilai
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </section>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {showStudents && (
              <section>
                <h2 className="text-[10pt] font-bold uppercase bg-slate-100 border-l-4 border-slate-900 px-2.5 py-1 mb-3">
                  Kartu Akses Portal Murid ({students.length} Kartu — Gunting Sesuai Garis Putus)
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {students.map((s) => (
                    <div
                      key={s.id}
                      className="avoid-break border-2 border-dashed border-slate-700 p-3 space-y-1 text-[8.5pt]"
                    >
                      <div className="flex items-center justify-between border-b border-slate-300 pb-1">
                        <strong className="text-[9pt] uppercase">
                          KARTU PORTAL MURID PKL
                        </strong>
                        <span className="font-mono text-[7.5pt]">
                          {s.className}
                        </span>
                      </div>
                      <p>
                        <strong>Nama:</strong> {s.name}
                      </p>
                      <p>
                        <strong>Konsentrasi:</strong> {s.concentration}
                      </p>
                      <p>
                        <strong>DUDI:</strong> {s.rotationSummary}
                      </p>
                      <p>
                        <strong>Pembimbing:</strong> {s.teacherName}
                      </p>
                      <div className="bg-slate-100 border border-slate-400 px-2.5 py-1.5 mt-1 flex items-center justify-between gap-2.5">
                        <div className="min-w-0 flex-1 font-mono text-[7.8pt] space-y-0.5">
                          <p className="break-all">
                            URL: <strong>{muridFullUrl}</strong>
                          </p>
                          <p className="flex flex-wrap justify-between gap-2">
                            <span>NIS: <strong>{s.nis}</strong></span>
                            <span>PIN: <strong>{s.portalPin || "—"}</strong></span>
                          </p>
                        </div>
                        {showQr && muridQr && (
                          <div className="shrink-0 flex flex-col items-center bg-white border border-slate-300 p-1">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={muridQr}
                              alt="QR Portal Murid"
                              className="w-[17mm] h-[17mm] block"
                              style={{ imageRendering: "pixelated" }}
                            />
                            <span className="text-[5.8pt] font-sans font-semibold text-slate-600 mt-0.5 leading-none">
                              Scan Portal
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {showDudis && (
              <section>
                <h2 className="text-[10pt] font-bold uppercase bg-slate-100 border-l-4 border-slate-900 px-2.5 py-1 mb-3">
                  Kartu Akses Portal Instruktur DUDI ({dudis.length} Mitra)
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {dudis.map((d) => (
                    <div
                      key={d.id}
                      className="avoid-break border-2 border-dashed border-slate-700 p-3 space-y-1 text-[8.5pt]"
                    >
                      <div className="flex items-center justify-between border-b border-slate-300 pb-1">
                        <strong className="text-[9pt] uppercase">
                          KARTU PORTAL INSTRUKTUR DUDI
                        </strong>
                        <span className="text-[7.5pt]">{d.studentCount} Murid</span>
                      </div>
                      <p>
                        <strong>Mitra DUDI:</strong> {d.name}
                      </p>
                      <p>
                        <strong>Instruktur:</strong> {d.instructorName}
                      </p>
                      <p>
                        <strong>Guru Pembimbing:</strong> {d.teacherName}
                      </p>
                      <div className="bg-slate-100 border border-slate-400 px-2.5 py-1.5 mt-1 flex items-center justify-between gap-2.5">
                        <div className="min-w-0 flex-1 font-mono text-[7.6pt] space-y-0.5">
                          <p className="text-[7pt] text-slate-600 font-sans font-semibold">
                            Magic Link Portal DUDI:
                          </p>
                          <p className="break-all font-bold leading-snug">
                            {buildFullPortalUrl(effectiveOrigin, d.portalPath)}
                          </p>
                          <p>
                            PIN Akses 6-Digit:{" "}
                            <strong className="text-[8.5pt] tracking-wider">
                              {d.accessPin || "—"}
                            </strong>
                          </p>
                        </div>
                        {showQr && dudiQrMap[d.id] && (
                          <div className="shrink-0 flex flex-col items-center bg-white border border-slate-300 p-1">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={dudiQrMap[d.id]}
                              alt={`QR Magic Link ${d.name}`}
                              className="w-[21mm] h-[21mm] block"
                              style={{ imageRendering: "pixelated" }}
                            />
                            <span className="text-[6pt] font-sans font-semibold text-slate-600 mt-0.5 leading-none">
                              Scan Magic Link
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        <footer className="avoid-break mt-8 flex justify-end text-[9pt]">
          <div className="text-center min-w-[230px]">
            <p>
              {school.cityName}, {printedDateLabel}
            </p>
            <p>Mengetahui,</p>
            <p>Kepala {school.name} / Koordinator PKL</p>
            <div className="h-14" />
            <p className="font-bold underline">
              {school.headmasterName || "................................................"}
            </p>
            {school.headmasterNip && (
              <p className="text-[8pt]">NIP. {school.headmasterNip}</p>
            )}
          </div>
        </footer>
      </article>
    </div>
  );
}
