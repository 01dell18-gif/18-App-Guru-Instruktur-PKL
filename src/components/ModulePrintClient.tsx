"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileDown, Printer } from "lucide-react";
import { isBrandingDisabled } from "@/lib/branding";
import {
  ModuleDocumentView,
  type ModuleDocumentData,
} from "./ModuleDocumentView";

export interface ModulePrintPayload extends ModuleDocumentData {
  id: string;
}

export function ModulePrintClient({ data }: { data: ModulePrintPayload }) {
  const [useImageKop, setUseImageKop] = useState(
    !isBrandingDisabled(data.letterheadUrl)
  );
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [showAttachments, setShowAttachments] = useState(true);
  const [showRubricTables, setShowRubricTables] = useState(true);
  const [showSignatures, setShowSignatures] = useState(true);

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
          {data.content.objectives.length > 0 && (
            <label className="inline-flex items-center gap-1.5 font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={showRubricTables}
                onChange={(e) => setShowRubricTables(e.target.checked)}
              />
              Lampiran Ceklis Observasi 0/1 ({data.content.objectives.length} TP)
            </label>
          )}
          <label className="inline-flex items-center gap-1.5 font-semibold text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={showSignatures}
              onChange={(e) => setShowSignatures(e.target.checked)}
            />
            Tampilkan TTD Digital
          </label>
        </div>
      </div>

      <ModuleDocumentView
        data={data}
        useImageKop={useImageKop}
        showAttachments={showAttachments}
        showAnswerKey={showAnswerKey}
        showRubricTables={showRubricTables}
        showSignatures={showSignatures}
      />
    </div>
  );
}
