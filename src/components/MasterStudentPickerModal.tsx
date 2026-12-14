"use client";

import { useEffect, useState, useCallback } from "react";
import {
  CheckSquare,
  Database,
  Search,
  Square,
  UserPlus,
  X,
} from "lucide-react";

interface MasterStudentItem {
  id: string;
  nis: string;
  name: string;
  className: string;
  programKeahlian: string;
  concentration: string;
  assignedTeacherId: string | null;
  assignedTeacherName: string | null;
  isAssignedToTarget: boolean;
  alreadyInList: boolean;
}

interface TeacherOption {
  id: string;
  name: string;
  role: "ADMIN" | "TEACHER";
}

export function MasterStudentPickerModal({
  open,
  onClose,
  isAdminScope,
  defaultTeacherId,
  onClaimed,
}: {
  open: boolean;
  onClose: () => void;
  isAdminScope: boolean;
  defaultTeacherId: string;
  onClaimed: (msg: string) => void | Promise<void>;
}) {
  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [students, setStudents] = useState<MasterStudentItem[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [concentrations, setConcentrations] = useState<string[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);

  const [targetTeacherId, setTargetTeacherId] = useState(defaultTeacherId);
  const [q, setQ] = useState("");
  const [className, setClassName] = useState("");
  const [concentration, setConcentration] = useState("");
  const [onlyAssigned, setOnlyAssigned] = useState(false);
  const [portalPin, setPortalPin] = useState("");
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (open) {
      setTargetTeacherId(defaultTeacherId);
      setSelected({});
      setError(null);
    }
  }, [open, defaultTeacherId]);

  const loadMaster = useCallback(async () => {
    if (!open) return;
    setLoading(true);
    setError(null);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (className) sp.set("className", className);
      if (concentration) sp.set("concentration", concentration);
      if (onlyAssigned) sp.set("onlyAssigned", "1");
      if (isAdminScope && targetTeacherId) sp.set("teacherId", targetTeacherId);

      const res = await fetch(`/api/master/students?${sp.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal memuat Database Murid Master.");
        return;
      }
      setStudents(json.students ?? []);
      setClasses(json.filterOptions?.classes ?? []);
      setConcentrations(json.filterOptions?.concentrations ?? []);
      if (json.teacherOptions) {
        setTeachers(json.teacherOptions);
        if (
          isAdminScope &&
          json.targetTeacherId &&
          !json.teacherOptions.some((t: TeacherOption) => t.id === targetTeacherId)
        ) {
          setTargetTeacherId(json.targetTeacherId);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [open, q, className, concentration, onlyAssigned, isAdminScope, targetTeacherId]);

  useEffect(() => {
    loadMaster();
  }, [loadMaster]);

  if (!open) return null;

  const pickable = students.filter((s) => !s.alreadyInList);
  const chosenIds = pickable.filter((s) => selected[s.id]).map((s) => s.id);
  const allPickableSelected =
    pickable.length > 0 && pickable.every((s) => selected[s.id]);

  function toggleAll() {
    if (allPickableSelected) {
      setSelected({});
    } else {
      const next: Record<string, boolean> = {};
      for (const s of pickable) next[s.id] = true;
      setSelected(next);
    }
  }

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    if (chosenIds.length === 0) {
      setError("Pilih minimal 1 murid yang belum ada di daftar Anda.");
      return;
    }
    if (portalPin.trim() && !/^\d{6}$/.test(portalPin.trim())) {
      setError("PIN Portal awal harus tepat 6 digit angka (atau kosongkan).");
      return;
    }
    setClaiming(true);
    setError(null);
    try {
      const res = await fetch("/api/master/students/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          masterStudentIds: chosenIds,
          ...(portalPin.trim() ? { portalPin: portalPin.trim() } : {}),
          ...(isAdminScope && targetTeacherId ? { teacherId: targetTeacherId } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal mengambil murid dari Database.");
        return;
      }
      await onClaimed(json.message ?? "Murid ditambahkan dari Database.");
      onClose();
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-line max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="h-1.5 w-full bg-accent-strip shrink-0" />
        <div className="px-6 py-4 border-b border-line flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="p-2 rounded-xl bg-sky-50 border border-sky-200 text-brand-700 shrink-0">
              <Database className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-brand-950">
                Ambil Data Murid dari Database Sekolah
              </h2>
              <p className="text-[11px] text-muted mt-0.5">
                Pilih murid yang diplot Admin untuk Anda atau murid terbuka tanpa harus mengetik biodata ulang.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleClaim} className="flex-1 flex flex-col min-h-0">
          <div className="p-4 sm:px-6 border-b border-line bg-canvas/40 space-y-2.5 shrink-0">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {error}
              </div>
            )}

            {isAdminScope && teachers.length > 0 && (
              <div>
                <label className="block text-[11px] font-bold text-brand-950 mb-1">
                  Guru Pembimbing Penerima
                </label>
                <select
                  value={targetTeacherId}
                  onChange={(e) => {
                    setTargetTeacherId(e.target.value);
                    setSelected({});
                  }}
                  className="w-full rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-semibold"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Cari nama / NIS..."
                  className="w-full rounded-xl bg-white pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="rounded-xl bg-white px-3 py-1.5 text-xs"
              >
                <option value="">Semua Kelas</option>
                {classes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={concentration}
                onChange={(e) => setConcentration(e.target.value)}
                className="rounded-xl bg-white px-3 py-1.5 text-xs"
              >
                <option value="">Semua Konsentrasi</option>
                {concentrations.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="inline-flex items-center gap-1.5 font-semibold text-brand-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyAssigned}
                  onChange={(e) => setOnlyAssigned(e.target.checked)}
                />
                Hanya tampilkan murid yang diplot Admin untuk saya
              </label>
              <button
                type="button"
                onClick={toggleAll}
                disabled={pickable.length === 0}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 hover:underline disabled:opacity-50"
              >
                {allPickableSelected ? (
                  <CheckSquare className="w-3.5 h-3.5" />
                ) : (
                  <Square className="w-3.5 h-3.5" />
                )}
                Pilih Semua yang Tersedia ({pickable.length})
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:px-6 space-y-2">
            {loading ? (
              <p className="text-center text-xs text-muted py-8">
                Memuat daftar Database Murid...
              </p>
            ) : students.length === 0 ? (
              <p className="text-center text-xs text-muted italic py-8">
                Tidak ada murid di Database Master yang tersedia sesuai filter ini.
              </p>
            ) : (
              students.map((s) => (
                <label
                  key={s.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-xs transition-colors ${
                    s.alreadyInList
                      ? "bg-slate-50 border-line opacity-65 cursor-not-allowed"
                      : selected[s.id]
                        ? "bg-sky-50/80 border-sky-400 cursor-pointer"
                        : "bg-white border-line hover:bg-sky-50/40 cursor-pointer"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      disabled={s.alreadyInList}
                      checked={Boolean(selected[s.id])}
                      onChange={(e) =>
                        setSelected((prev) => ({ ...prev, [s.id]: e.target.checked }))
                      }
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-brand-950 truncate">{s.name}</p>
                      <p className="text-[11px] text-muted font-mono">
                        NIS {s.nis} · {s.className} ·{" "}
                        <span className="font-sans">{s.concentration}</span>
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 flex flex-wrap items-center gap-1.5">
                    {s.isAssignedToTarget ? (
                      <span className="rounded-full bg-emerald-100 border border-emerald-300 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                        Diplot untuk Anda
                      </span>
                    ) : s.assignedTeacherName ? (
                      <span className="rounded-full bg-slate-100 border border-line px-2 py-0.5 text-[10px] font-semibold text-ink">
                        Plot: {s.assignedTeacherName}
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                        Terbuka
                      </span>
                    )}
                    {s.alreadyInList && (
                      <span className="rounded-full bg-sky-100 border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-sky-900">
                        Sudah di Daftar
                      </span>
                    )}
                  </div>
                </label>
              ))
            )}
          </div>

          <div className="p-4 sm:px-6 border-t border-line bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-semibold text-ink">
                PIN Portal Awal (Opsional):
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={portalPin}
                onChange={(e) =>
                  setPortalPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Acak / 123456"
                className="w-28 rounded-lg border border-line px-2.5 py-1 text-xs font-mono tracking-wider"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-line px-4 py-2 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={claiming || chosenIds.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-55"
              >
                <UserPlus className="w-3.5 h-3.5" />
                {claiming
                  ? "Menambahkan..."
                  : `Tambahkan ${chosenIds.length} Murid`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
