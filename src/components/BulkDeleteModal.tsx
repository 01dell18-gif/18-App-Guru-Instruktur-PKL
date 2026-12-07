"use client";

import { useState } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";

interface BulkDeleteModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  entityLabel: string; // e.g. "data murid" or "mitra DUDI"
  scopeLabel: string; // e.g. "Seluruh data Anda" or "Guru: Budi Santoso" or "SELURUH SEKOLAH"
  totalCount: number;
  protectedHint: string;
  cascadeWarning: string;
  confirmPhrase: string; // e.g. "HAPUS MURID" or "HAPUS DUDI"
  endpointUrl: string;
  teacherId?: string;
  onDeleted: (message: string) => void | Promise<void>;
}

export function BulkDeleteModal({
  open,
  onClose,
  title,
  entityLabel,
  scopeLabel,
  totalCount,
  protectedHint,
  cascadeWarning,
  confirmPhrase,
  endpointUrl,
  teacherId,
  onDeleted,
}: BulkDeleteModalProps) {
  const [typed, setTyped] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const isMatched = typed.trim() === confirmPhrase;

  function handleClose() {
    setTyped("");
    setError(null);
    onClose();
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!isMatched) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(endpointUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmText: typed.trim(),
          ...(teacherId && teacherId !== "ALL" ? { teacherId } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? `Gagal menghapus ${entityLabel}.`);
        return;
      }
      setTyped("");
      setError(null);
      onClose();
      await onDeleted(data.message ?? `Semua ${entityLabel} berhasil dihapus.`);
    } catch {
      setError("Koneksi ke server terputus.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-red-300 max-w-md w-full overflow-hidden shadow-2xl">
        <div className="h-1.5 w-full bg-red-600" />
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-red-900">
                  {title}
                </h2>
                <p className="text-[11px] text-red-700 font-semibold mt-0.5">
                  Tindakan permanen — tidak dapat dibatalkan!
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-1 rounded-lg text-muted hover:text-ink hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-xl border border-red-200 bg-red-50/80 p-3.5 text-xs text-red-950 space-y-1.5">
            <p>
              Cakupan hapus: <strong>{scopeLabel}</strong> (
              <strong className="font-mono tabular-nums">
                {totalCount} {entityLabel}
              </strong>
              ).
            </p>
            <p className="text-[11px] text-red-800 leading-relaxed">
              {cascadeWarning}
            </p>
            <p className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 font-medium">
              {protectedHint}
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleConfirm} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Ketik{" "}
                <span className="font-mono bg-red-100 text-red-900 px-1.5 py-0.5 rounded">
                  {confirmPhrase}
                </span>{" "}
                untuk mengonfirmasi:
              </label>
              <input
                type="text"
                autoComplete="off"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={confirmPhrase}
                className="w-full rounded-xl px-3 py-2.5 text-sm font-mono font-bold tracking-wide bg-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl border border-line bg-white hover:bg-slate-50 px-4 py-2 text-xs font-semibold text-ink"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!isMatched || submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-45"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {submitting ? "Menghapus..." : "Hapus Semua Sekarang"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
