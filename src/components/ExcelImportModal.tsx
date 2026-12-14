"use client";

import { useState, useRef, useEffect } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";

interface TeacherOption {
  id: string;
  name: string;
  role: "ADMIN" | "TEACHER";
  isActive: boolean;
}

interface ImportReport {
  format: string;
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  placementCreatedCount?: number;
  errorCount: number;
  errors: Array<{ row: number; message: string }>;
  warnings?: Array<{ row: number; message: string }>;
  message: string;
}

interface ExcelImportModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  templateUrl: string;
  importUrl: string;
  duplicateKeyLabel: string; // e.g. "NIS" or "Nama DUDI"
  columnHint: string;
  isAdminScope: boolean;
  teacherOptions: TeacherOption[];
  defaultTeacherId: string;
  allowDefaultStudentPin?: boolean;
  allowUnassignedTeacher?: boolean;
  onSuccess: (summaryMessage: string) => void | Promise<void>;
}

const MAX_BYTES = 5 * 1024 * 1024;

export function ExcelImportModal({
  open,
  onClose,
  title,
  subtitle,
  templateUrl,
  importUrl,
  duplicateKeyLabel,
  columnHint,
  isAdminScope,
  teacherOptions,
  defaultTeacherId,
  allowDefaultStudentPin = false,
  allowUnassignedTeacher = false,
  onSuccess,
}: ExcelImportModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"skip" | "upsert">("skip");
  const [ownerTeacherId, setOwnerTeacherId] = useState(defaultTeacherId);
  const [defaultPortalPin, setDefaultPortalPin] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);

  useEffect(() => {
    if (open) {
      setOwnerTeacherId(defaultTeacherId);
      setDefaultPortalPin("");
    }
  }, [open, defaultTeacherId]);

  if (!open) return null;

  function resetAndClose() {
    setFile(null);
    setError(null);
    setReport(null);
    if (inputRef.current) inputRef.current.value = "";
    onClose();
  }

  function handleFilePick(picked: File | null) {
    setError(null);
    setReport(null);
    if (!picked) {
      setFile(null);
      return;
    }
    if (picked.size === 0) {
      setError("File yang dipilih kosong.");
      setFile(null);
      return;
    }
    if (picked.size > MAX_BYTES) {
      setError("Ukuran file melebihi batas maksimal 5 MB.");
      setFile(null);
      return;
    }
    setFile(picked);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Pilih file Excel (.xlsx) atau CSV terlebih dahulu.");
      return;
    }
    setUploading(true);
    setError(null);
    setReport(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", mode);
      if (isAdminScope && (ownerTeacherId || defaultTeacherId)) {
        fd.append("teacherId", ownerTeacherId || defaultTeacherId);
      }
      if (allowDefaultStudentPin && defaultPortalPin.trim()) {
        if (!/^\d{6}$/.test(defaultPortalPin.trim())) {
          setError("PIN Awal Seragam harus tepat 6 digit angka (atau kosongkan).");
          setUploading(false);
          return;
        }
        fd.append("defaultPortalPin", defaultPortalPin.trim());
      }

      const res = await fetch(importUrl, { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Gagal mengimpor file.");
        return;
      }
      setReport(data as ImportReport);
      await onSuccess(data.message ?? "Impor selesai.");
    } catch {
      setError("Koneksi terputus saat mengunggah file. Coba lagi.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-line max-w-xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="h-1.5 w-full bg-accent-strip shrink-0" />
        <div className="px-6 py-4 border-b border-line flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-100 to-emerald-100 text-brand-900 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-brand-950 leading-tight">
                {title}
              </h2>
              <p className="text-[11px] text-muted mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-slate-100"
            aria-label="Tutup modal impor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4 overflow-y-auto flex-1"
        >
          {/* Step 1: Download template */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-sky-950 space-y-0.5">
              <p className="font-bold">1. Unduh Template Excel Resmi (.xlsx)</p>
              <p className="text-[11px] text-sky-900/80">{columnHint}</p>
            </div>
            <a
              href={templateUrl}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-sky-100 border border-sky-300 text-sky-950 px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-sky-700" />
              Unduh Template
            </a>
          </div>

          {error && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {/* Step 2: File picker */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-brand-950">
              2. Pilih File (.xlsx, .xls HTML/XML, atau .csv) *
            </label>
            <div
              onClick={() => inputRef.current?.click()}
              className="rounded-xl border-2 border-dashed border-[#7ea6b5] hover:border-brand-900 bg-soft-gradient p-5 text-center cursor-pointer transition-colors"
            >
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
                className="hidden"
              />
              <Upload className="w-6 h-6 text-brand-700 mx-auto mb-1.5" />
              {file ? (
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-brand-950 break-all">
                    {file.name}
                  </p>
                  <p className="text-[11px] text-emerald-700 font-medium">
                    {(file.size / 1024).toFixed(1)} KB · Klik untuk mengganti file
                  </p>
                </div>
              ) : (
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-brand-950">
                    Klik untuk memilih file Excel / CSV dari komputer
                  </p>
                  <p className="text-[11px] text-muted">
                    Mendukung <strong>.xlsx</strong>, <strong>.csv</strong> (koma/titik koma), &amp;{" "}
                    <strong>.xls</strong> (ekspor HTML/XML) · Maks. 5 MB / 1.000 baris.
                  </p>
                </div>
              )}
            </div>
            <p className="text-[10.5px] text-muted">
              Catatan: file <code>.xls</code> biner lama (Excel 97–2003) harap{" "}
              <em>Save As</em> dulu ke <strong>.xlsx</strong> demi keamanan.
            </p>
          </div>

          {/* Admin teacher target */}
          {isAdminScope && teacherOptions.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-brand-950 mb-1">
                Guru Pembimbing Default (jika kolom Email Guru kosong)
              </label>
              <select
                value={ownerTeacherId || defaultTeacherId}
                onChange={(e) => setOwnerTeacherId(e.target.value)}
                className="w-full rounded-xl bg-white px-3 py-2 text-xs font-semibold text-brand-950"
              >
                {allowUnassignedTeacher && (
                  <option value="">-- Biarkan Terbuka / Belum Diplot --</option>
                )}
                {teacherOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                    {t.role === "ADMIN" ? " (Admin)" : ""}
                    {!t.isActive ? " — Nonaktif" : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Optional Uniform Initial Student Portal PIN */}
          {allowDefaultStudentPin && (
            <div className="rounded-xl border border-line bg-canvas/50 p-3 space-y-1.5">
              <label className="block text-xs font-bold text-brand-950">
                PIN Portal Awal Seragam (6-Digit, Opsional)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={defaultPortalPin}
                onChange={(e) =>
                  setDefaultPortalPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Kosongkan = acak per murid, atau ketik mis. 123456"
                className="w-full rounded-xl bg-white px-3 py-2 text-xs font-mono tracking-widest"
              />
              <p className="text-[11px] text-muted">
                Dipakai bila kolom PIN di Excel kosong agar semua murid hasil impor memakai PIN awal yang sama (murid bisa menggantinya sendiri nanti).
              </p>
            </div>
          )}

          {/* Step 3: Duplicate mode */}
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-brand-950">
              3. Jika {duplicateKeyLabel} sudah ada di database:
            </p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <label
                className={`rounded-xl border p-3 cursor-pointer text-xs transition-colors ${
                  mode === "skip"
                    ? "border-brand-800 bg-brand-50"
                    : "border-line bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-brand-950">
                  <input
                    type="radio"
                    name="importMode"
                    checked={mode === "skip"}
                    onChange={() => setMode("skip")}
                  />
                  Lewati (Aman)
                </div>
                <p className="text-[11px] text-muted mt-1 pl-5">
                  Data lama tidak diubah; hanya menambah baris baru.
                </p>
              </label>
              <label
                className={`rounded-xl border p-3 cursor-pointer text-xs transition-colors ${
                  mode === "upsert"
                    ? "border-brand-800 bg-brand-50"
                    : "border-line bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-brand-950">
                  <input
                    type="radio"
                    name="importMode"
                    checked={mode === "upsert"}
                    onChange={() => setMode("upsert")}
                  />
                  Perbarui (Upsert)
                </div>
                <p className="text-[11px] text-muted mt-1 pl-5">
                  Timpa data lama jika belum berstatus Final (terkunci).
                </p>
              </label>
            </div>
          </div>

          {/* Step 4: Detailed report */}
          {report && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50/75 p-4 space-y-2.5 text-xs">
              <div className="flex items-start gap-2 text-emerald-950 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{report.message}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] tabular-nums">
                <div className="rounded-lg bg-white border border-emerald-200 px-2.5 py-1.5">
                  <p className="text-muted">Ditambahkan</p>
                  <p className="font-mono font-extrabold text-emerald-800 text-sm">
                    {report.createdCount}
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-sky-200 px-2.5 py-1.5">
                  <p className="text-muted">Diperbarui</p>
                  <p className="font-mono font-extrabold text-sky-800 text-sm">
                    {report.updatedCount}
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-line px-2.5 py-1.5">
                  <p className="text-muted">Dilewati</p>
                  <p className="font-mono font-extrabold text-ink text-sm">
                    {report.skippedCount}
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-red-200 px-2.5 py-1.5">
                  <p className="text-muted">Error</p>
                  <p className="font-mono font-extrabold text-red-700 text-sm">
                    {report.errorCount}
                  </p>
                </div>
              </div>

              {report.warnings && report.warnings.length > 0 && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 space-y-1 max-h-28 overflow-y-auto">
                  <p className="font-bold text-amber-950 flex items-center gap-1 text-[11px]">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Catatan ({report.warnings.length}):
                  </p>
                  {report.warnings.map((w, i) => (
                    <p key={i} className="text-[11px] text-amber-900">
                      • Baris {w.row}: {w.message}
                    </p>
                  ))}
                </div>
              )}

              {report.errors.length > 0 && (
                <div className="rounded-lg border border-red-300 bg-red-50 p-2.5 space-y-1 max-h-32 overflow-y-auto">
                  <p className="font-bold text-red-900 text-[11px]">
                    Baris Gagal ({report.errors.length}):
                  </p>
                  {report.errors.map((err, i) => (
                    <p key={i} className="text-[11px] text-red-800">
                      • Baris {err.row}: {err.message}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-xl border border-line bg-white hover:bg-slate-50 px-4 py-2 text-xs font-semibold text-ink"
            >
              {report ? "Tutup" : "Batal"}
            </button>
            <button
              type="submit"
              disabled={uploading || !file}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-55"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploading ? "Mengimpor Data..." : "Mulai Impor"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
