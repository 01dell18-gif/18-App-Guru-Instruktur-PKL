"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Plus, Search, UserCheck, Users, X } from "lucide-react";

export interface PickerTeacherOption {
  id: string;
  name: string;
  email: string;
  nip?: string;
  isActive?: boolean;
}

interface SinglePickerProps {
  teachers: PickerTeacherOption[];
  value: string;
  onChange: (teacherId: string) => void;
  emptyLabel?: string;
  placeholder?: string;
}

export function TeacherSingleSearchPicker({
  teachers,
  value,
  onChange,
  emptyLabel = "Terbuka / Belum Diplot",
  placeholder = "Ketik nama atau email Guru Pembimbing...",
}: SinglePickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const selectedTeacher = useMemo(
    () => teachers.find((t) => t.id === value) ?? null,
    [teachers, value]
  );

  const filteredTeachers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter((t) =>
      [t.name, t.email, t.nip ?? ""].join(" ").toLowerCase().includes(q)
    );
  }, [teachers, query]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function pickTeacher(id: string) {
    onChange(id);
    setQuery("");
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="space-y-2">
      {/* Status terpilih saat ini */}
      {selectedTeacher ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-sky-300 bg-sky-50/80 px-3 py-2 text-xs">
          <div className="min-w-0 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-sky-700 shrink-0" />
            <div className="min-w-0">
              <p className="font-bold text-brand-950 truncate">
                {selectedTeacher.name}
                {selectedTeacher.isActive === false ? " (Nonaktif)" : ""}
              </p>
              <p className="text-[10.5px] font-mono text-sky-800 truncate">
                {selectedTeacher.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => pickTeacher("")}
            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200 px-2 py-1 text-[11px] font-semibold text-sky-900 shrink-0"
            title="Lepas plotting guru pembimbing"
          >
            <X className="w-3 h-3" />
            Lepas
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-line bg-canvas/50 px-3 py-2 text-[11px] text-muted">
          Status: <strong className="text-ink">{emptyLabel}</strong>
        </div>
      )}

      {/* Kotak ketik cepat */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-brand-700 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
            } else if (e.key === "Enter" && open) {
              e.preventDefault();
              if (filteredTeachers.length > 0) {
                pickTeacher(filteredTeachers[0].id);
              }
            }
          }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-line bg-white pl-9 pr-16 py-2 text-xs"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setOpen(true);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted hover:text-ink"
            aria-label="Hapus pencarian guru"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10.5px] font-bold text-brand-700 hover:text-brand-950"
          >
            {open ? "Tutup" : "Daftar"}
          </button>
        )}
      </div>

      {/* Daftar hasil inline agar tidak terpotong batas modal */}
      {open && (
        <div className="rounded-xl border border-sky-200 bg-white shadow-sm max-h-48 overflow-y-auto divide-y divide-slate-100">
          <button
            type="button"
            onClick={() => pickTeacher("")}
            className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-sky-50/70 ${
              !value ? "bg-sky-50/80 font-bold text-brand-950" : "text-muted"
            }`}
          >
            <span>-- {emptyLabel} --</span>
            {!value && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
          </button>

          {filteredTeachers.length === 0 ? (
            <div className="px-3 py-3 text-center text-[11px] text-muted">
              Tidak ada Guru Pembimbing yang cocok dengan &quot;{query}&quot;.
            </div>
          ) : (
            filteredTeachers.map((t) => {
              const isSelected = t.id === value;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => pickTeacher(t.id)}
                  className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-sky-50/70 ${
                    isSelected
                      ? "bg-emerald-50/70 font-bold text-brand-950"
                      : "text-ink"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {t.name}
                      {t.isActive === false ? " (Nonaktif)" : ""}
                    </p>
                    <p className="text-[10.5px] font-mono text-muted truncate">
                      {t.email}
                      {t.nip ? ` · NIP ${t.nip}` : ""}
                    </p>
                  </div>
                  {isSelected ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="text-[10.5px] font-bold text-brand-700 shrink-0">
                      Pilih
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

interface MultiPickerProps {
  teachers: PickerTeacherOption[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  placeholder?: string;
  emptyHint?: string;
}

export function TeacherMultiSearchPicker({
  teachers,
  selectedIds,
  onChange,
  placeholder = "Cari nama atau email Guru Pembimbing lalu klik + Tambah...",
  emptyHint = "Jika belum ada guru ditambahkan, DUDI bersifat Terbuka bagi semua Guru Pembimbing.",
}: MultiPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const teacherById = useMemo(
    () => new Map(teachers.map((t) => [t.id, t])),
    [teachers]
  );

  const selectedTeachers = useMemo(
    () =>
      selectedIds
        .map((id) => teacherById.get(id))
        .filter((t): t is PickerTeacherOption => Boolean(t)),
    [selectedIds, teacherById]
  );

  const availableTeachers = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    const q = query.trim().toLowerCase();
    return teachers.filter((t) => {
      if (selectedSet.has(t.id)) return false;
      if (!q) return true;
      return [t.name, t.email, t.nip ?? ""].join(" ").toLowerCase().includes(q);
    });
  }, [teachers, selectedIds, query]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function addTeacher(id: string) {
    if (!selectedIds.includes(id)) {
      onChange([...selectedIds, id]);
    }
    setQuery("");
  }

  function removeTeacher(id: string) {
    onChange(selectedIds.filter((item) => item !== id));
  }

  return (
    <div ref={containerRef} className="space-y-2">
      {/* Daftar chip guru terpilih */}
      <div className="rounded-xl border border-line bg-canvas/50 p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-bold text-brand-950 inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-brand-700" />
            Guru Pembimbing Terpilih ({selectedTeachers.length})
          </span>
          {selectedTeachers.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-[11px] font-semibold text-red-700 hover:underline"
            >
              Kosongkan Semua
            </button>
          )}
        </div>

        {selectedTeachers.length === 0 ? (
          <p className="text-[11px] text-muted">{emptyHint}</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {selectedTeachers.map((t) => (
              <span
                key={t.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 pl-2.5 pr-1.5 py-1 text-xs font-semibold text-brand-950"
              >
                <span className="truncate max-w-[220px]">{t.name}</span>
                <button
                  type="button"
                  onClick={() => removeTeacher(t.id)}
                  className="rounded-md p-0.5 text-sky-800 hover:bg-red-100 hover:text-red-700"
                  aria-label={`Hapus ${t.name}`}
                  title={`Hapus ${t.name}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Input pencarian + tombol tambah */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-brand-700 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
            } else if (e.key === "Enter" && open) {
              e.preventDefault();
              if (availableTeachers.length > 0) {
                addTeacher(availableTeachers[0].id);
              }
            }
          }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-line bg-white pl-9 pr-20 py-2 text-xs"
        />
        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10.5px] font-bold text-brand-700 hover:text-brand-950"
        >
          {open ? "Tutup" : `Pilih (${availableTeachers.length})`}
        </button>
      </div>

      {/* Daftar kandidat guru untuk ditambahkan */}
      {open && (
        <div className="rounded-xl border border-sky-200 bg-white shadow-sm max-h-48 overflow-y-auto divide-y divide-slate-100">
          {teachers.length === 0 ? (
            <div className="px-3 py-3 text-center text-[11px] text-amber-800 bg-amber-50/70">
              Belum ada akun Guru Pembimbing terdaftar.
            </div>
          ) : availableTeachers.length === 0 ? (
            <div className="px-3 py-3 text-center text-[11px] text-muted">
              {query.trim()
                ? `Tidak ada guru tersisa yang cocok dengan "${query}".`
                : "Semua Guru Pembimbing yang tersedia sudah ditambahkan."}
            </div>
          ) : (
            availableTeachers.map((t) => (
              <div
                key={t.id}
                className="px-3 py-2 flex items-center justify-between gap-2 hover:bg-sky-50/60"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink truncate">
                    {t.name}
                    {t.isActive === false ? " (Nonaktif)" : ""}
                  </p>
                  <p className="text-[10.5px] font-mono text-muted truncate">
                    {t.email}
                    {t.nip ? ` · NIP ${t.nip}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addTeacher(t.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-brand-gradient text-white px-2.5 py-1 text-[11px] font-bold shadow-2xs shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  Tambah
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
