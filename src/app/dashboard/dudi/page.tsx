"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  BookOpen,
  Building2,
  Check,
  Copy,
  Database,
  Download,
  Edit3,
  ExternalLink,
  FileDown,
  KeyRound,
  Link2,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import { CONCENTRATION_OPTIONS } from "@/lib/concentrations";
import { buildWhatsAppHref, buildWhatsAppMessage } from "@/lib/format";
import { buildFullPortalUrl, resolveEffectiveOrigin } from "@/lib/portal-url";
import { ExcelImportModal } from "@/components/ExcelImportModal";
import { BulkDeleteModal } from "@/components/BulkDeleteModal";
import { SignaturePadField } from "@/components/SignaturePadField";
import { MasterDudiPickerModal } from "@/components/MasterDudiPickerModal";

interface DudiPartnerRow {
  id: string;
  teacherId: string;
  name: string;
  address: string;
  instructorName: string;
  instructorContact: string;
  concentration: string;
  instructorSignatureUrl: string | null;
  accessToken: string;
  pinCode: string;
  failedPinAttempts: number;
  pinLockedUntil: string | null;
  teacher?: { id: string; name: string; schoolName: string };
  placements: Array<{
    id: string;
    rotationOrder: number;
    student: { id: string; name: string; nis: string; className: string };
  }>;
  _count: {
    placements: number;
    learningObjectives: number;
  };
}

interface TeacherOption {
  id: string;
  name: string;
  role: "ADMIN" | "TEACHER";
  isActive: boolean;
}

export default function DudiPartnersPage() {
  const [partners, setPartners] = useState<DudiPartnerRow[]>([]);
  const [teacher, setTeacher] = useState({ id: "", name: "", schoolName: "" });
  const [isAdminScope, setIsAdminScope] = useState(false);
  const [teacherOptions, setTeacherOptions] = useState<TeacherOption[]>([]);
  const [teacherFilter, setTeacherFilter] = useState("ALL");
  const [portalBaseUrl, setPortalBaseUrl] = useState("");
  const [browserOrigin, setBrowserOrigin] = useState("");
  const [query, setQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<DudiPartnerRow | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    address: "",
    instructorName: "",
    instructorContact: "",
    concentration: "",
    instructorSignatureUrl: "",
    pinCode: "",
    teacherId: "",
  });
  const [saving, setSaving] = useState(false);

  // Import, Master Picker & Bulk Delete modals
  const [importOpen, setImportOpen] = useState(false);
  const [masterPickerOpen, setMasterPickerOpen] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dudi-partners", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setPartners(data.dudiPartners ?? []);
        if (data.teacher) setTeacher(data.teacher);
        setIsAdminScope(Boolean(data.isAdminScope));
        setTeacherOptions(data.teacherOptions ?? []);
        setPortalBaseUrl(data.portalBaseUrl ?? "");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setBrowserOrigin(window.location.origin);
    }
    loadData();
  }, [loadData]);

  function getMagicUrl(token: string) {
    const origin = resolveEffectiveOrigin(portalBaseUrl, browserOrigin);
    return buildFullPortalUrl(origin, `/dudi/${token}`);
  }

  function openCreateModal() {
    setEditingTarget(null);
    setModalError(null);
    const defaultTeacherId =
      isAdminScope && teacherFilter !== "ALL"
        ? teacherFilter
        : isAdminScope
          ? teacherOptions.find((t) => t.role === "TEACHER" && t.isActive)?.id ??
            teacherOptions[0]?.id ??
            ""
          : teacher.id;
    setForm({
      name: "",
      address: "",
      instructorName: "",
      instructorContact: "",
      concentration: "Desain Komunikasi Visual",
      instructorSignatureUrl: "",
      pinCode: "",
      teacherId: defaultTeacherId,
    });
    setModalOpen(true);
  }

  function openEditModal(d: DudiPartnerRow) {
    setEditingTarget(d);
    setModalError(null);
    setForm({
      name: d.name,
      address: d.address ?? "",
      instructorName: d.instructorName,
      instructorContact: d.instructorContact ?? "",
      concentration: d.concentration ?? "",
      instructorSignatureUrl: d.instructorSignatureUrl ?? "",
      pinCode: d.pinCode,
      teacherId: d.teacherId,
    });
    setModalOpen(true);
  }

  async function handleCopy(d: DudiPartnerRow) {
    const text = buildWhatsAppMessage({
      instructorName: d.instructorName,
      dudiName: d.name,
      schoolName: d.teacher?.schoolName || teacher.schoolName,
      teacherName: d.teacher?.name || teacher.name,
      magicUrl: getMagicUrl(d.accessToken),
      pinCode: d.pinCode,
    });
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedId(d.id);
    setTimeout(() => setCopiedId((p) => (p === d.id ? null : p)), 2500);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const cleanedPin = form.pinCode.trim();
    if (cleanedPin && !/^\d{6}$/.test(cleanedPin)) {
      setModalError("PIN harus tepat 6 digit angka (atau kosongkan saat buat baru).");
      return;
    }

    setSaving(true);
    setModalError(null);
    setFeedback(null);
    try {
      const isEdit = Boolean(editingTarget);
      const url = isEdit
        ? `/api/dudi-partners/${editingTarget!.id}`
        : "/api/dudi-partners";
      const method = isEdit ? "PATCH" : "POST";

      const payload = isEdit
        ? {
            name: form.name,
            address: form.address,
            instructorName: form.instructorName,
            instructorContact: form.instructorContact,
            concentration: form.concentration,
            instructorSignatureUrl: form.instructorSignatureUrl.trim() || null,
            // Only send pinCode if actually changed so active DUDI mobile sessions aren't revoked unnecessarily
            ...(cleanedPin && cleanedPin !== editingTarget!.pinCode
              ? { pinCode: cleanedPin }
              : {}),
          }
        : {
            name: form.name,
            address: form.address,
            instructorName: form.instructorName,
            instructorContact: form.instructorContact,
            concentration: form.concentration,
            instructorSignatureUrl: form.instructorSignatureUrl.trim() || null,
            pinCode: cleanedPin || undefined,
            ...(isAdminScope && form.teacherId
              ? { teacherId: form.teacherId }
              : {}),
          };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(
          data.error ??
            (isEdit ? "Gagal memperbarui mitra DUDI." : "Gagal menambah DUDI.")
        );
        return;
      }
      setModalOpen(false);
      setEditingTarget(null);
      const pinWasChanged =
        isEdit && cleanedPin && cleanedPin !== editingTarget!.pinCode;
      setFeedback({
        type: "ok",
        msg: isEdit
          ? `Mitra DUDI "${data.dudiPartner.name}" berhasil diperbarui${
              pinWasChanged
                ? ` (PIN baru: ${data.dudiPartner.pinCode}, sesi instruktur lama dicabut)`
                : ""
            }.`
          : `Mitra DUDI "${data.dudiPartner.name}" ditambahkan dengan PIN ${data.dudiPartner.pinCode}.`,
      });
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleRegenerate(
    d: DudiPartnerRow,
    opts: { regeneratePin?: boolean; regenerateToken?: boolean; unlockOnly?: boolean }
  ) {
    const label = opts.unlockOnly
      ? `Buka kunci akses PIN untuk ${d.name}?`
      : opts.regenerateToken
        ? `Buat ulang Magic Link untuk ${d.name}? Tautan lama tidak akan berlaku lagi.`
        : `Acak ulang PIN 6-digit untuk ${d.name}?`;
    if (!window.confirm(label)) return;

    const res = await fetch(`/api/dudi-partners/${d.id}/regenerate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(opts),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setFeedback({
        type: "err",
        msg: data.error ?? `Gagal memperbarui akses ${d.name}.`,
      });
      return;
    }
    setFeedback({
      type: "ok",
      msg: opts.unlockOnly
        ? `Kunci PIN ${d.name} berhasil dibuka.`
        : `Akses ${d.name} diperbarui (PIN: ${data.dudiPartner.pinCode}).`,
    });
    await loadData();
  }

  async function handleDelete(d: DudiPartnerRow) {
    if (
      !window.confirm(
        `Hapus DUDI "${d.name}"? Penempatan murid dan TP khusus DUDI ini akan ikut terhapus.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/dudi-partners/${d.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setFeedback({
        type: "err",
        msg: data.error ?? `Gagal menghapus mitra DUDI ${d.name}.`,
      });
      return;
    }
    setFeedback({ type: "ok", msg: `Mitra DUDI "${d.name}" dihapus.` });
    await loadData();
  }

  const scopedPartners = partners.filter((d) =>
    isAdminScope && teacherFilter !== "ALL" ? d.teacherId === teacherFilter : true
  );
  const filtered = scopedPartners.filter((d) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      d.name.toLowerCase().includes(q) ||
      d.instructorName.toLowerCase().includes(q) ||
      d.address.toLowerCase().includes(q) ||
      d.concentration.toLowerCase().includes(q) ||
      (d.teacher?.name ?? "").toLowerCase().includes(q)
    );
  });

  const exportQuery =
    isAdminScope && teacherFilter !== "ALL"
      ? `?teacherId=${encodeURIComponent(teacherFilter)}`
      : "";
  const defaultImportTeacherId =
    isAdminScope && teacherFilter !== "ALL"
      ? teacherFilter
      : teacherOptions.find((t) => t.role === "TEACHER" && t.isActive)?.id ??
        teacher.id;
  const bulkScopeLabel = isAdminScope
    ? teacherFilter === "ALL"
      ? "SELURUH SEKOLAH (semua guru)"
      : `Guru: ${teacherOptions.find((t) => t.id === teacherFilter)?.name ?? "Terpilih"}`
    : "Seluruh mitra DUDI Anda";

  return (
    <div className="space-y-6">
      {/* Blue -> Teal -> Green Flat Hero Header */}
      <div className="rounded-2xl bg-hero-banner p-4 sm:p-6 text-white flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100/90">
            {isAdminScope
              ? "Mode Admin · Seluruh Mitra DUDI Sekolah"
              : "Akses Portal Instruktur Tanpa Akun"}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Mitra DUDI, Magic Link &amp; PIN
          </h1>
          <p className="text-xs text-emerald-50/90 max-w-2xl">
            Setiap DUDI mendapat URL akses unik dan PIN 6-digit agar Instruktur
            langsung menilai dari HP tanpa registrasi akun. Mendukung impor/ekspor
            Excel untuk input cepat.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMasterPickerOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200/70 bg-emerald-500/25 hover:bg-emerald-500/35 text-white px-3.5 py-2.5 text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5" />
            Ambil dari Database
          </button>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/35 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Impor Excel
          </button>
          <a
            href={`/api/dudi-partners/export${exportQuery}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/35 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap"
            title="Unduh daftar mitra DUDI & PIN (jaga kerahasiaan file!)"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor .xlsx
          </a>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-sky-50 text-brand-950 px-4 py-2.5 text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-brand-700" />
            Tambah Mitra DUDI
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 shadow-2xs ${
            feedback.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          <span>{feedback.msg}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search, Admin Teacher Filter & Bulk Delete */}
      {(partners.length > 0 || isAdminScope) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-lg">
              <Search className="w-4 h-4 text-brand-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama DUDI, instruktur, alamat, atau bidang..."
                className="w-full rounded-xl bg-white pl-10 pr-3 py-2.5 text-sm shadow-2xs"
              />
            </div>
            {isAdminScope && teacherOptions.length > 0 && (
              <select
                value={teacherFilter}
                onChange={(e) => setTeacherFilter(e.target.value)}
                className="rounded-xl bg-white px-3.5 py-2.5 text-xs font-semibold text-brand-950 shadow-2xs"
                aria-label="Filter DUDI berdasarkan Guru Pembimbing"
              >
                <option value="ALL">
                  Semua Guru Pembimbing ({partners.length} DUDI)
                </option>
                {teacherOptions.map((t) => {
                  const cnt = partners.filter((p) => p.teacherId === t.id).length;
                  return (
                    <option key={t.id} value={t.id}>
                      {t.name} — {cnt} DUDI
                    </option>
                  );
                })}
              </select>
            )}
          </div>
          {scopedPartners.length > 0 && (
            <button
              type="button"
              onClick={() => setBulkDeleteOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-red-800 px-3.5 py-2.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
              title="Hapus seluruh mitra DUDI pada cakupan aktif (dengan konfirmasi 2-langkah)"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Semua ({scopedPartners.length})
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid md:grid-cols-2 gap-4 animate-pulse">
          {[1, 2].map((i) => (
            <div key={i} className="h-56 bg-white/80 border border-line rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-line card-glass p-10 text-center text-sm text-muted">
          {partners.length === 0
            ? "Belum ada mitra DUDI terdaftar. Klik Tambah Mitra DUDI di kanan atas."
            : "Tidak ada mitra DUDI yang cocok dengan pencarian Anda."}
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-5">
          {filtered.map((d) => {
            const magicUrl = getMagicUrl(d.accessToken);
            const waText = buildWhatsAppMessage({
              instructorName: d.instructorName,
              dudiName: d.name,
              schoolName: d.teacher?.schoolName || teacher.schoolName,
              teacherName: d.teacher?.name || teacher.name,
              magicUrl,
              pinCode: d.pinCode,
            });
            const isLocked =
              d.pinLockedUntil &&
              new Date(d.pinLockedUntil).getTime() > Date.now();

            return (
              <div
                key={d.id}
                className="rounded-2xl border border-line card-glass p-5 flex flex-col justify-between gap-4 hover:border-brand-700/40 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-100 via-teal-50 to-emerald-100 border border-teal-200/70 text-brand-900 flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-base font-extrabold text-brand-950 leading-snug">
                          {d.name}
                        </h2>
                        <p className="text-xs text-muted">
                          Instruktur:{" "}
                          <strong className="text-ink">{d.instructorName}</strong>
                          {d.instructorContact ? ` · ${d.instructorContact}` : ""}
                        </p>
                        {d.address && (
                          <p className="text-[11px] text-muted mt-0.5">
                            {d.address}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {d.concentration && (
                            <span className="rounded-md bg-sky-50 border border-sky-200/80 text-sky-900 px-2 py-0.5 text-[10px] font-semibold">
                              {d.concentration}
                            </span>
                          )}
                          {isAdminScope && d.teacher && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-white border border-line text-muted px-2 py-0.5 text-[10px] font-medium">
                              <UserCheck className="w-2.5 h-2.5 text-brand-700" />
                              {d.teacher.name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(d)}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50/80 hover:bg-sky-100 text-sky-900 px-2.5 py-1.5 text-[11px] font-semibold transition-colors"
                        title="Edit data mitra DUDI"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(d)}
                        className="p-1.5 rounded-lg border border-transparent text-muted hover:text-red-700 hover:bg-red-50 hover:border-red-200 transition-colors"
                        title="Hapus mitra DUDI"
                        aria-label={`Hapus ${d.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Token & PIN Box */}
                  <div className="rounded-xl border border-line bg-soft-gradient p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-muted shrink-0">
                        Magic Link:
                      </span>
                      <Link
                        href={`/dudi/${d.accessToken}`}
                        target="_blank"
                        className="font-mono text-[11px] text-brand-900 hover:underline truncate flex items-center gap-1"
                        title={magicUrl}
                      >
                        {magicUrl}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </Link>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-muted">
                        PIN Akses (6-digit):
                      </span>
                      <span className="font-mono text-sm font-extrabold tracking-widest bg-white border border-teal-300 text-brand-950 px-2.5 py-0.5 rounded-lg tabular-nums shadow-2xs">
                        {d.pinCode}
                      </span>
                    </div>
                    {isLocked && (
                      <div className="flex items-center justify-between rounded-lg bg-red-50 border border-red-200 px-2.5 py-1.5 text-[11px] text-red-800">
                        <span>PIN terkunci sementara (5x salah).</span>
                        <button
                          type="button"
                          onClick={() => handleRegenerate(d, { unlockOnly: true })}
                          className="inline-flex items-center gap-1 font-bold underline"
                        >
                          <Unlock className="w-3 h-3" />
                          Buka Kunci
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Students & TP info */}
                  <div className="text-xs space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-muted">
                      <span>
                        TP Khusus Instruktur:{" "}
                        <strong
                          className={`tabular-nums ${
                            d._count.learningObjectives === 0
                              ? "text-amber-800"
                              : "text-emerald-800"
                          }`}
                        >
                          {d._count.learningObjectives} TP
                        </strong>
                      </span>
                      <span>·</span>
                      <span>
                        Murid ditempatkan:{" "}
                        <strong className="text-ink tabular-nums">
                          {d._count.placements} murid
                        </strong>
                      </span>
                      {d._count.learningObjectives === 0 && (
                        <span className="rounded-full bg-amber-50 border border-amber-300 text-amber-900 px-2 py-0.5 text-[10px] font-semibold">
                          Perlu isi TP
                        </span>
                      )}
                      {d.instructorSignatureUrl && (
                        <span className="rounded-full bg-emerald-50 border border-emerald-300 text-emerald-900 px-2 py-0.5 text-[10px] font-semibold">
                          ✓ TTD Instruktur
                        </span>
                      )}
                    </div>
                    {d.placements.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {d.placements.map((p) => (
                          <Link
                            key={p.id}
                            href={`/dashboard/students/${p.student.id}`}
                            className="inline-flex items-center rounded-lg border border-line bg-white hover:bg-sky-50 hover:border-sky-300 px-2 py-0.5 text-[11px] text-ink transition-colors"
                          >
                            {p.student.name} (R{p.rotationOrder})
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line">
                  <button
                    type="button"
                    onClick={() => handleCopy(d)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
                      copiedId === d.id
                        ? "bg-emerald-600 text-white"
                        : "bg-brand-gradient text-white shadow-2xs"
                    }`}
                  >
                    {copiedId === d.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Tersalin!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Salin Link + PIN
                      </>
                    )}
                  </button>
                  <a
                    href={buildWhatsAppHref(d.instructorContact, waText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                  <Link
                    href={`/dashboard/rubrics?dudiId=${d.id}&openPreset=1`}
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      d._count.learningObjectives === 0
                        ? "border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950"
                        : "border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-brand-950"
                    }`}
                    title="Pilih dan muat template TP sesuai bidang DUDI ini"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-brand-700" />
                    Template TP
                  </Link>
                  <Link
                    href={`/reports/dudi-rubric/${d.id}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-line bg-white hover:bg-sky-50 text-brand-950 px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors"
                    title="Cetak instrumen TP resmi A4 (Panduan 2026) untuk DUDI ini"
                  >
                    <Printer className="w-3.5 h-3.5 text-brand-700" />
                    Cetak TP
                  </Link>
                  <a
                    href={`/api/reports/dudi-rubric/${d.id}/export-word`}
                    className="inline-flex items-center gap-1 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors"
                    title="Unduh instrumen TP per DUDI ke Word (.doc)"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    .doc
                  </a>
                  <Link
                    href={`/dashboard/modules?dudiId=${d.id}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-950 px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors"
                    title="Buat modul ajar 6 bulan untuk DUDI ini"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
                    Modul
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      handleRegenerate(d, {
                        regeneratePin: true,
                        regenerateToken: false,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink px-2.5 py-2 text-xs font-medium whitespace-nowrap"
                    title="Acak ulang PIN 6-digit"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-muted" />
                    PIN Baru
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleRegenerate(d, {
                        regeneratePin: false,
                        regenerateToken: true,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink px-2.5 py-2 text-xs font-medium whitespace-nowrap"
                    title="Buat ulang Magic Link (cabut tautan lama)"
                  >
                    <Link2 className="w-3.5 h-3.5 text-muted" />
                    Link Baru
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="h-1.5 w-full bg-accent-strip" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-brand-950">
                    {editingTarget
                      ? "Edit Data Mitra DUDI"
                      : "Tambah Mitra Dunia Kerja (DUDI)"}
                  </h2>
                  <p className="text-[11px] text-muted mt-0.5">
                    {editingTarget
                      ? "Magic Link tetap sama; penempatan murid & TP tidak terpengaruh."
                      : "Magic Link unik akan dibuat otomatis setelah disimpan."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {modalError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 flex items-center justify-between gap-2">
                  <span>{modalError}</span>
                  <button type="button" onClick={() => setModalError(null)}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-3.5">
                {isAdminScope && !editingTarget && (
                  teacherOptions.length > 0 ? (
                    <div>
                      <label className="block text-xs font-semibold text-brand-950 mb-1">
                        Guru Pembimbing Pemilik *
                      </label>
                      <select
                        required
                        value={form.teacherId}
                        onChange={(e) =>
                          setForm({ ...form, teacherId: e.target.value })
                        }
                        className="w-full rounded-xl border border-line bg-sky-50/40 px-3 py-2 text-xs font-semibold text-brand-950"
                      >
                        {teacherOptions.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                            {!t.isActive ? " — Nonaktif" : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                      Belum ada akun <strong>Guru Pembimbing</strong> aktif. Buat akun guru terlebih dahulu di menu{" "}
                      <strong>Kelola Sekolah → Akun Guru &amp; Rekap</strong>.
                    </div>
                  )
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nama Dunia Kerja / DUDI *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Sayonara Photo Studio"
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm focus:outline-none focus:border-brand-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Alamat
                  </label>
                  <input
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    placeholder="Jl. ..."
                    className="w-full rounded-xl border border-line px-3 py-2 text-sm focus:outline-none focus:border-brand-700"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Nama Instruktur DUDI *
                    </label>
                    <input
                      required
                      value={form.instructorName}
                      onChange={(e) =>
                        setForm({ ...form, instructorName: e.target.value })
                      }
                      placeholder="Nama + gelar"
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm focus:outline-none focus:border-brand-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      No. WhatsApp Instruktur
                    </label>
                    <input
                      value={form.instructorContact}
                      onChange={(e) =>
                        setForm({ ...form, instructorContact: e.target.value })
                      }
                      placeholder="0812xxxxxxxx"
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm font-mono focus:outline-none focus:border-brand-700"
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Bidang / Konsentrasi
                    </label>
                    <input
                      list="dudi-concentration-options"
                      value={form.concentration}
                      onChange={(e) =>
                        setForm({ ...form, concentration: e.target.value })
                      }
                      placeholder="Pilih atau ketik jurusan..."
                      className="w-full rounded-xl px-3 py-2 text-sm bg-white"
                    />
                    <datalist id="dudi-concentration-options">
                      {CONCENTRATION_OPTIONS.map((item) => (
                        <option key={item.concentration} value={item.concentration} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      {editingTarget
                        ? "PIN 6-Digit"
                        : "PIN 6-Digit (kosongkan = acak)"}
                    </label>
                    <input
                      value={form.pinCode}
                      maxLength={6}
                      pattern="\d{6}"
                      required={Boolean(editingTarget)}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          pinCode: e.target.value.replace(/\D/g, "").slice(0, 6),
                        })
                      }
                      placeholder={editingTarget ? "6 digit angka" : "Otomatis"}
                      className="w-full rounded-xl border border-line px-3 py-2 text-sm font-mono tracking-widest focus:outline-none focus:border-brand-700"
                    />
                  </div>
                </div>
                <div>
                  <SignaturePadField
                    label="Tanda Tangan Digital Instruktur DUDI (Opsional)"
                    value={form.instructorSignatureUrl}
                    onChange={(val) =>
                      setForm((prev) => ({
                        ...prev,
                        instructorSignatureUrl: val ?? "",
                      }))
                    }
                    helperText="Digunakan otomatis pada kolom tanda tangan Instruktur DUDI di Modul Ajar PKL, Daftar Nilai Akhir, dan Cetak TP per DUDI."
                  />
                </div>
                {editingTarget && (
                  <p className="text-[11px] text-muted bg-canvas border border-line rounded-xl px-3 py-2">
                    Tip: biarkan PIN tetap{" "}
                    <span className="font-mono font-bold text-ink">
                      {editingTarget.pinCode}
                    </span>{" "}
                    jika tidak ingin mencabut sesi HP instruktur yang sedang
                    aktif.
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl border border-line px-4 py-2 text-xs font-semibold hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
                  >
                    {saving
                      ? "Menyimpan..."
                      : editingTarget
                        ? "Simpan Perubahan"
                        : "Simpan & Buat Magic Link"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      <ExcelImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Impor Data Mitra DUDI dari Excel / CSV"
        subtitle="Buat banyak mitra DUDI sekaligus — Magic Link & PIN 6-digit otomatis dibuat."
        templateUrl="/api/dudi-partners/export?template=1"
        importUrl="/api/dudi-partners/import"
        duplicateKeyLabel="Nama DUDI"
        columnHint="Kolom wajib: Nama DUDI, Nama Instruktur. PIN 6-digit opsional (kosong = acak otomatis & terenkripsi)."
        isAdminScope={isAdminScope}
        teacherOptions={teacherOptions}
        defaultTeacherId={defaultImportTeacherId}
        onSuccess={async (msg) => {
          setFeedback({ type: "ok", msg });
          await loadData();
        }}
      />

      <MasterDudiPickerModal
        open={masterPickerOpen}
        onClose={() => setMasterPickerOpen(false)}
        isAdminScope={isAdminScope}
        defaultTeacherId={defaultImportTeacherId}
        onClaimed={async (msg) => {
          setFeedback({ type: "ok", msg });
          await loadData();
        }}
      />

      <BulkDeleteModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        title="Hapus Semua Data Mitra DUDI"
        entityLabel="mitra DUDI"
        scopeLabel={bulkScopeLabel}
        totalCount={scopedPartners.length}
        cascadeWarning="Seluruh Magic Link, PIN, penempatan murid, nilai Instruktur DUDI, dan TP khusus DUDI terkait akan ikut terhapus permanen."
        protectedHint="Perlindungan aktif: DUDI yang memiliki murid dengan rapor berstatus Final (terkunci) akan OTOMATIS dilewati (tidak terhapus)."
        confirmPhrase="HAPUS DUDI"
        endpointUrl="/api/dudi-partners/bulk-delete"
        teacherId={isAdminScope ? teacherFilter : undefined}
        onDeleted={async (msg) => {
          setFeedback({ type: "ok", msg });
          await loadData();
        }}
      />
    </div>
  );
}
