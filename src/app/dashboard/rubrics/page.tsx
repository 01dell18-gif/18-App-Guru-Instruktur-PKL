"use client";

import { Suspense, useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit3,
  FileDown,
  Layers,
  List,
  ListChecks,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { RoleBadge } from "@/components/StatusBadge";
import { CONCENTRATION_OPTIONS } from "@/lib/concentrations";
import {
  findMatchingDudisForTeacherObjective,
  inferCanonicalConcentrationFromText,
  matchTeacherObjectivesForDudi,
  resolveDudiDisplayConcentration,
} from "@/lib/dudi-matching";

interface IndicatorItem {
  id?: string;
  category: string;
  description: string;
  orderIndex?: number;
}

interface RubricRow {
  id: string;
  teacherId: string;
  dudiId: string | null;
  templateGroup: string | null;
  concentration: string | null;
  title: string;
  description: string | null;
  assessorRole: "INSTRUCTOR" | "TEACHER";
  defaultFollowUp: string | null;
  weight: number;
  orderIndex: number;
  teacher?: { id: string; name: string };
  dudi: { id: string; name: string; concentration: string; teacherId?: string } | null;
  indicators: Array<{
    id: string;
    category: string | null;
    description: string;
    orderIndex: number;
  }>;
  _count: { assessments: number };
}

interface DudiOption {
  id: string;
  teacherId: string;
  name: string;
  concentration: string;
  instructorName: string;
  teacher?: { id: string; name: string };
  studentConcentrations?: string[];
}

interface TeacherOption {
  id: string;
  name: string;
  role: "ADMIN" | "TEACHER";
  isActive: boolean;
}

type PresetCategory =
  | "DKV"
  | "TKJ"
  | "FARMASI"
  | "BANK"
  | "AK"
  | "BD"
  | "MP"
  | "TSM";

const CATEGORY_TABS: Array<{ key: "ALL" | PresetCategory; label: string }> = [
  { key: "ALL", label: "Semua" },
  { key: "DKV", label: "DKV" },
  { key: "TKJ", label: "TKJ" },
  { key: "FARMASI", label: "Farmasi" },
  { key: "BANK", label: "Perbankan" },
  { key: "AK", label: "Akuntansi" },
  { key: "BD", label: "Bisnis Digital" },
  { key: "MP", label: "Man. Perkantoran" },
  { key: "TSM", label: "TSM" },
];

const LEGACY_GENERAL_PRESET_IDS = new Set(["FARMASI_2026", "TSM_2026"]);

function normConc(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(
      /^layanan penunjang farmasi klinis dan komunitas$/,
      "layanan penunjang kefarmasian klinis dan komunitas"
    );
}

interface PresetObjectiveSummary {
  code: string;
  title: string;
  description: string;
  assessorRole: "INSTRUCTOR" | "TEACHER";
  weight: number;
  sourcePage: string;
  isVerbatim: boolean;
  indicatorCount: number;
  indicators: Array<{
    category: string | null;
    description: string;
  }>;
}

interface PresetSummary {
  id: string;
  category: PresetCategory;
  shortTitle: string;
  dudiSector: string;
  pageRef: string;
  label: string;
  programKeahlian: string;
  concentration: string;
  sourceNote: string;
  objectives: PresetObjectiveSummary[];
}

const DEFAULT_PRESET_ID = "DKV_FOTO_VIDEO_2026";

function matchesPresetQuery(p: PresetSummary, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  const hay = [
    p.category,
    p.shortTitle,
    p.dudiSector,
    p.concentration,
    p.programKeahlian,
    p.label,
    ...p.objectives.map((o) => o.title),
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(normalizedQuery);
}

/**
 * Cocokkan jurusan DUDI/murid (`concentration`) terlebih dahulu agar DUDI lintas-sektor
 * (mis. murid MP di Hotel atau TKJ di RS) tidak salah dialihkan ke jurusan lain;
 * lalu pilih bidang DUDI spesifik memakai word-boundary regex agar tidak salah tangkap
 * substring (mis. "Planet Komputer" vs "net", "Smart Agency" vs "mart", "Kapal" vs "kap").
 */
function inferPresetIdForDudi(
  dudi: DudiOption | undefined,
  presets: PresetSummary[],
  fallbackConcentration?: string | null
): string {
  const has = (id: string) => presets.some((p) => p.id === id);
  const pick = (id: string) => (has(id) ? id : null);

  const conc = normConc(dudi?.concentration || fallbackConcentration);
  const name = (dudi?.name ?? "").toLowerCase();

  if (conc || name) {
    const pickByBankName = (s: string) => {
      if (/\b(bpr|bprs)\b/.test(s)) return pick("BANK_BPR_2026");
      if (/\b(koperasi|ksp|kspps|bmt|lkm|lpd)\b/.test(s)) {
        return pick("BANK_LKM_KSP_2026");
      }
      return pick("BANK_UMUM_2026");
    };

    const pickByAkName = (s: string) => {
      if (/\b(kap|kja|kkp|pajak|audit|konsultan|akuntan publik)\b/.test(s)) {
        return pick("AK_KAP_KJA_2026");
      }
      if (
        /\b(dinas|pemda|pemkab|pemkot|bumd|blud|koperasi|ksp|lpd|bank|bpkad|inspektorat)\b/.test(
          s
        )
      ) {
        return pick("AK_KEUANGAN_PEMDA_2026");
      }
      return pick("AK_PERUSAHAAN_2026");
    };

    const pickByBdName = (s: string) => {
      if (
        /\b(ecommerce|e-commerce|marketplace|shopee|tokopedia|tiktok|lazada|enabler|live)\b/.test(
          s
        )
      ) {
        return pick("BD_ECOMMERCE_2026");
      }
      if (
        /\b(ritel|retail|toko|mart|minimarket|supermarket|swalayan|store|fulfillment|omnichannel)\b/.test(
          s
        )
      ) {
        return pick("BD_OMNICHANNEL_2026");
      }
      return pick("BD_AGENSI_2026");
    };

    const pickByFarName = (s: string) => {
      if (/\b(rumah sakit|rsud|rsu|rs|ifrs|hospital)\b/.test(s)) {
        return pick("FAR_IFRS_2026");
      }
      if (/\b(puskesmas|klinik|pbf|herbal|jamu|simplisia)\b/.test(s)) {
        return pick("FAR_PUSKESMAS_PBF_2026");
      }
      return pick("FAR_APOTEK_2026");
    };

    const pickByMpName = (s: string) => {
      if (
        /\b(dinas|pemda|pemkab|pemkot|kecamatan|kelurahan|desa|bupati|ptsp|kementerian|badan|sekretariat daerah|setda)\b/.test(
          s
        )
      ) {
        return pick("MP_PEMERINTAH_2026");
      }
      if (
        /\b(notaris|ppat|hotel|resort|bank|rumah sakit|rsud|rsu|klinik|logistik)\b/.test(
          s
        )
      ) {
        return pick("MP_BACKOFFICE_2026");
      }
      return pick("MP_KORPORASI_2026");
    };

    const pickByTkjName = (s: string) => {
      if (
        /\b(isp|telkom|telkomsel|fiber|ftth|biznet|indihome|iconnet|icon\+|lintasarta|myrepublic|net)\b/.test(
          s
        )
      ) {
        return pick("TKJ_ISP_2026");
      }
      if (
        /\b(integrator|data center|cctv|surveillance|kontraktor|infrastruktur)\b/.test(
          s
        )
      ) {
        return pick("TKJ_INTEGRATOR_2026");
      }
      return pick("TKJ_IT_SUPPORT_2026");
    };

    const pickByTsmName = (s: string) => {
      if (/\b(ev|listrik|electric|perakitan|konversi|volta|alva|gesits|polytron)\b/.test(s)) {
        return pick("TSM_EV_PERAKITAN_2026");
      }
      if (
        /\b(ahass|dealer|resmi|honda|yamaha|suzuki|kawasaki|vespa|piaggio|3s)\b/.test(
          s
        )
      ) {
        return pick("TSM_BENGKEL_RESMI_2026");
      }
      return pick("TSM_BENGKEL_UMUM_2026");
    };

    const pickByDkvName = (s: string) => {
      if (/\b(cetak|percetakan|print|printing|kemasan|offset|sablon)\b/.test(s)) {
        return pick("DKV_PERCETAKAN_2026");
      }
      if (/\b(hotel|resort|villa|hospitality)\b/.test(s)) {
        return pick("DKV_PERHOTELAN_2026");
      }
      if (/\b(agensi|agency|brand|branding|creative|kreatif)\b/.test(s)) {
        return pick("DKV_AGENSI_2026");
      }
      return pick("DKV_FOTO_VIDEO_2026");
    };

    // 1) Utamakan konsentrasi keahlian DUDI/murid bila terisi
    if (conc.includes("perbankan") || /\bbank\b/.test(conc)) {
      return pickByBankName(name) ?? DEFAULT_PRESET_ID;
    }
    if (conc.includes("akuntansi")) {
      return pickByAkName(name) ?? DEFAULT_PRESET_ID;
    }
    if (conc.includes("bisnis digital") || conc.includes("pemasaran digital")) {
      return pickByBdName(name) ?? DEFAULT_PRESET_ID;
    }
    if (conc.includes("farmasi")) {
      return pickByFarName(name) ?? DEFAULT_PRESET_ID;
    }
    if (conc.includes("perkantoran") || /\b(otkp|mplb)\b/.test(conc)) {
      return pickByMpName(name) ?? DEFAULT_PRESET_ID;
    }
    if (conc.includes("komputer dan jaringan") || /\b(tkj|tjkt)\b/.test(conc)) {
      return pickByTkjName(name) ?? DEFAULT_PRESET_ID;
    }
    if (conc.includes("sepeda motor") || /\b(tsm|tbsm|otomotif)\b/.test(conc)) {
      return pickByTsmName(name) ?? DEFAULT_PRESET_ID;
    }
    if (conc.includes("desain komunikasi visual") || /\bdkv\b/.test(conc)) {
      return pickByDkvName(name) ?? DEFAULT_PRESET_ID;
    }

    // 2) Fallback ke nama DUDI jika konsentrasi kosong / non-standar
    if (/\b(apotek|farmasi|puskesmas|klinik|pbf|ifrs)\b/.test(name)) {
      return pickByFarName(name) ?? DEFAULT_PRESET_ID;
    }
    if (/\b(bengkel|ahass|motor|yamaha|honda|suzuki|kawasaki)\b/.test(name)) {
      return pickByTsmName(name) ?? DEFAULT_PRESET_ID;
    }
    if (/\b(bpr|bprs|bank|koperasi|ksp|kspps|bmt|lpd|lkm)\b/.test(name)) {
      return pickByBankName(name) ?? DEFAULT_PRESET_ID;
    }
    if (/\b(kap|kja|kkp|akuntan|pajak)\b/.test(name)) {
      return pickByAkName(name) ?? DEFAULT_PRESET_ID;
    }
    if (/\b(isp|telkom|fiber|ftth|cctv|data center|komputer|jaringan)\b/.test(name)) {
      return pickByTkjName(name) ?? DEFAULT_PRESET_ID;
    }
    if (/\b(dinas|kecamatan|kelurahan|pemda|pemkab|notaris|ppat|kantor)\b/.test(name)) {
      return pickByMpName(name) ?? DEFAULT_PRESET_ID;
    }
    if (/\b(e-commerce|ecommerce|marketplace|digital marketing|enabler)\b/.test(name)) {
      return pickByBdName(name) ?? DEFAULT_PRESET_ID;
    }
    if (
      /\b(cetak|percetakan|print|printing|offset|hotel|resort|foto|photo|video|studio|agensi|agency|desain)\b/.test(
        name
      )
    ) {
      return pickByDkvName(name) ?? DEFAULT_PRESET_ID;
    }
  }
  return has(DEFAULT_PRESET_ID) ? DEFAULT_PRESET_ID : (presets[0]?.id ?? "");
}

function categoryBadgeClass(category: PresetCategory, active: boolean): string {
  if (active) return "bg-brand-gradient text-white border-transparent";
  switch (category) {
    case "DKV":
      return "bg-sky-50 text-sky-900 border-sky-200";
    case "TKJ":
      return "bg-cyan-50 text-cyan-900 border-cyan-200";
    case "FARMASI":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "BANK":
      return "bg-teal-50 text-teal-900 border-teal-200";
    case "AK":
      return "bg-indigo-50 text-indigo-900 border-indigo-200";
    case "BD":
      return "bg-violet-50 text-violet-900 border-violet-200";
    case "MP":
      return "bg-slate-100 text-slate-800 border-slate-300";
    case "TSM":
      return "bg-amber-50 text-amber-800 border-amber-200";
  }
}

function RubricsContent() {
  const searchParams = useSearchParams();
  const didInitFromUrl = useRef(false);

  const [rubrics, setRubrics] = useState<RubricRow[]>([]);
  const [dudis, setDudis] = useState<DudiOption[]>([]);
  const [presets, setPresets] = useState<PresetSummary[]>([]);
  const [isAdminScope, setIsAdminScope] = useState(false);
  const [viewerId, setViewerId] = useState("");
  const [teacherOptions, setTeacherOptions] = useState<TeacherOption[]>([]);
  const [teacherAggregationModes, setTeacherAggregationModes] = useState<
    Record<string, "AVERAGE" | "WEIGHTED">
  >({});
  const [teacherFilter, setTeacherFilter] = useState("ALL");
  const [dudiFilter, setDudiFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"by_dudi" | "list">("by_dudi");
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<"ALL" | "INSTRUCTOR" | "TEACHER">("ALL");
  const [rubricSearch, setRubricSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [openDudiIds, setOpenDudiIds] = useState<Record<string, boolean>>({});
  const [syncingDudiId, setSyncingDudiId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  // Create / Edit modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingOwnerTeacherId, setEditingOwnerTeacherId] = useState<string | null>(
    null
  );
  const [editingAssessmentCount, setEditingAssessmentCount] = useState(0);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    assessorRole: "INSTRUCTOR" as "INSTRUCTOR" | "TEACHER",
    dudiId: "",
    teacherId: "",
    concentration: "",
    weight: 1,
    defaultFollowUp: "",
    indicators: [{ category: "", description: "" }] as IndicatorItem[],
  });

  // Preset modal state
  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printDudiId, setPrintDudiId] = useState("");
  const [printDudiSearch, setPrintDudiSearch] = useState("");
  const [printMode, setPrintMode] = useState<"instrument" | "matrix" | "bundle">(
    "instrument"
  );
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | PresetCategory>("ALL");
  const [presetSearch, setPresetSearch] = useState("");
  const [selectedPresetId, setSelectedPresetId] = useState<string>(DEFAULT_PRESET_ID);
  const [presetDudiId, setPresetDudiId] = useState("");
  const [presetTeacherId, setPresetTeacherId] = useState("");
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [expandedPresetCode, setExpandedPresetCode] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [loadingPreset, setLoadingPreset] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/rubrics", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setRubrics(data.rubrics ?? []);
        setDudis(data.dudiPartners ?? []);
        setPresets(data.presets ?? []);
        setIsAdminScope(Boolean(data.isAdminScope));
        setViewerId(data.viewerId ?? "");
        setTeacherOptions(data.teacherOptions ?? []);
        setTeacherAggregationModes(data.teacherAggregationModes ?? {});
        if (data.dudiPartners?.length > 0) {
          setPresetDudiId((prev) => prev || data.dudiPartners[0].id);
        }
        if (data.isAdminScope && data.teacherOptions?.length > 0) {
          const fallbackT =
            data.teacherOptions.find(
              (t: TeacherOption) => t.role === "TEACHER" && t.isActive
            )?.id ?? data.viewerId ?? "";
          setPresetTeacherId((prev) => prev || fallbackT);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleSyncPresetIndicators(dudiId?: string) {
    setSyncingDudiId(dudiId ?? "ALL");
    setFeedback(null);
    try {
      const res = await fetch("/api/rubrics/sync-preset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dudiId ? { dudiId } : {}),
      });
      const body = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          msg: body.error ?? "Gagal memperbarui indikator preset.",
        });
        return;
      }
      setFeedback({
        type: "ok",
        msg: body.message ?? "Indikator preset berhasil disinkronkan.",
      });
      await loadData();
    } finally {
      setSyncingDudiId(null);
    }
  }

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (loading || presets.length === 0 || didInitFromUrl.current) return;
    didInitFromUrl.current = true;

    const urlDudiId = searchParams.get("dudiId");
    const urlOpenPreset = searchParams.get("openPreset");
    const urlPresetId = searchParams.get("preset");
    const urlConcentration = searchParams.get("concentration");

    const matchedDudi = urlDudiId ? dudis.find((d) => d.id === urlDudiId) : undefined;
    if (matchedDudi) {
      setPresetDudiId(matchedDudi.id);
    }

    if (urlOpenPreset === "1" || urlOpenPreset === "true") {
      const explicitPreset = urlPresetId
        ? presets.find((p) => p.id === urlPresetId)
        : undefined;
      const targetId =
        explicitPreset?.id ??
        inferPresetIdForDudi(matchedDudi, presets, urlConcentration);
      const targetPreset = presets.find((p) => p.id === targetId) ?? presets[0];
      if (targetPreset) {
        setCategoryFilter(
          matchedDudi || explicitPreset || urlConcentration
            ? targetPreset.category
            : "ALL"
        );
        setPresetSearch("");
        setSelectedPresetId(targetPreset.id);
        setSelectedCodes(targetPreset.objectives.map((o) => o.code));
        setExpandedPresetCode(null);
        setModalError(null);
        setPresetModalOpen(true);
      }
    }
  }, [loading, presets, dudis, searchParams]);

  function openPresetModal(
    presetIdOrOpts?:
      | string
      | { dudiId?: string; concentration?: string; presetId?: string }
  ) {
    const opts =
      typeof presetIdOrOpts === "string"
        ? { presetId: presetIdOrOpts }
        : (presetIdOrOpts ?? {});
    const targetDudi = opts.dudiId
      ? dudis.find((d) => d.id === opts.dudiId)
      : undefined;
    if (targetDudi) {
      setPresetDudiId(targetDudi.id);
    }
    const inferredId =
      opts.presetId && presets.some((x) => x.id === opts.presetId)
        ? opts.presetId
        : targetDudi || opts.concentration
          ? inferPresetIdForDudi(targetDudi, presets, opts.concentration)
          : presets.some((x) => x.id === DEFAULT_PRESET_ID)
            ? DEFAULT_PRESET_ID
            : (presets[0]?.id ?? "");
    const p = presets.find((x) => x.id === inferredId) ?? presets[0];
    setCategoryFilter(targetDudi || opts.concentration ? (p?.category ?? "ALL") : "ALL");
    setPresetSearch("");
    setSelectedPresetId(p?.id ?? "");
    setSelectedCodes(p ? p.objectives.map((o) => o.code) : []);
    setExpandedPresetCode(null);
    setModalError(null);
    setPresetModalOpen(true);
  }

  function switchPreset(presetId: string) {
    setSelectedPresetId(presetId);
    const p = presets.find((x) => x.id === presetId);
    setSelectedCodes(p ? p.objectives.map((o) => o.code) : []);
    setExpandedPresetCode(null);
    setModalError(null);
  }

  function switchCategoryFilter(nextCategory: "ALL" | PresetCategory) {
    setCategoryFilter(nextCategory);
    const q = presetSearch.trim().toLowerCase();
    const visible = presets.filter(
      (p) =>
        (nextCategory === "ALL" || p.category === nextCategory) &&
        matchesPresetQuery(p, q)
    );
    if (visible.length > 0 && !visible.some((p) => p.id === selectedPresetId)) {
      switchPreset(visible[0].id);
    }
  }

  function handlePresetSearchChange(nextQuery: string) {
    setPresetSearch(nextQuery);
    const q = nextQuery.trim().toLowerCase();
    const visible = presets.filter(
      (p) =>
        (categoryFilter === "ALL" || p.category === categoryFilter) &&
        matchesPresetQuery(p, q)
    );
    if (visible.length > 0 && !visible.some((p) => p.id === selectedPresetId)) {
      switchPreset(visible[0].id);
    }
  }

  function openCreateModal() {
    setEditingId(null);
    setEditingOwnerTeacherId(null);
    setEditingAssessmentCount(0);
    setEditorError(null);
    const defaultTeacher =
      isAdminScope && teacherFilter !== "ALL"
        ? teacherFilter
        : isAdminScope
          ? teacherOptions.find((t) => t.role === "TEACHER" && t.isActive)?.id ??
            viewerId
          : viewerId;
    setForm({
      title: "",
      description: "",
      assessorRole: "INSTRUCTOR",
      dudiId: dudis[0]?.id ?? "",
      teacherId: defaultTeacher,
      concentration: "",
      weight: 1,
      defaultFollowUp: "",
      indicators: [{ category: "", description: "" }],
    });
    setEditorOpen(true);
  }

  function openEditModal(r: RubricRow) {
    setEditingId(r.id);
    setEditingOwnerTeacherId(r.teacherId);
    setEditingAssessmentCount(r._count.assessments);
    setEditorError(null);
    setForm({
      title: r.title,
      description: r.description ?? "",
      assessorRole: r.assessorRole,
      dudiId: r.dudiId ?? "",
      teacherId: r.teacherId,
      concentration: r.concentration ?? "",
      weight: r.weight,
      defaultFollowUp: r.defaultFollowUp ?? "",
      indicators:
        r.indicators.length > 0
          ? r.indicators.map((ind) => ({
              id: ind.id,
              category: ind.category ?? "",
              description: ind.description,
            }))
          : [{ category: "", description: "" }],
    });
    setEditorOpen(true);
  }

  function moveIndicator(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= form.indicators.length) return;
    const next = [...form.indicators];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    setForm({ ...form, indicators: next });
  }

  async function handleSaveRubric(e: React.FormEvent) {
    e.preventDefault();
    const cleanedIndicators = form.indicators
      .map((i) => ({
        id: i.id,
        category: i.category.trim() || null,
        description: i.description.trim(),
      }))
      .filter((i) => i.description.length > 0);

    if (cleanedIndicators.length === 0) {
      setEditorError("Minimal harus ada 1 indikator valid.");
      return;
    }

    setSaving(true);
    setEditorError(null);
    setFeedback(null);
    try {
      const url = editingId ? `/api/rubrics/${editingId}` : "/api/rubrics";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          description: form.description || null,
          assessorRole: form.assessorRole,
          dudiId: form.assessorRole === "INSTRUCTOR" ? form.dudiId || null : null,
          ...(!editingId &&
          isAdminScope &&
          form.assessorRole === "TEACHER" &&
          form.teacherId
            ? { teacherId: form.teacherId }
            : {}),
          concentration: form.concentration || null,
          weight: Number(form.weight) || 1,
          defaultFollowUp: form.defaultFollowUp || null,
          indicators: cleanedIndicators,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditorError(data.error ?? "Gagal menyimpan rubrik.");
        return;
      }
      setEditorOpen(false);
      setFeedback({
        type: "ok",
        msg: editingId
          ? `TP "${data.rubric.title}" berhasil diperbarui.`
          : `TP "${data.rubric.title}" berhasil dibuat.`,
      });
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(r: RubricRow) {
    if (
      !window.confirm(
        `Hapus TP "${r.title}"? ${
          r._count.assessments > 0
            ? `PERHATIAN: ${r._count.assessments} data penilaian terkait akan ikut terhapus.`
            : ""
        }`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/rubrics/${r.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setFeedback({
        type: "err",
        msg: data.error ?? `Gagal menghapus TP "${r.title}".`,
      });
      return;
    }
    setFeedback({ type: "ok", msg: `TP "${r.title}" dihapus.` });
    await loadData();
  }

  async function handleLoadPreset() {
    const activePreset = presets.find((p) => p.id === selectedPresetId);
    if (!activePreset) return;
    const chosenObjs = activePreset.objectives.filter((o) =>
      selectedCodes.includes(o.code)
    );
    const hasInstructor = chosenObjs.some((o) => o.assessorRole === "INSTRUCTOR");
    const hasTeacher = chosenObjs.some((o) => o.assessorRole === "TEACHER");

    if (chosenObjs.length === 0) {
      setModalError("Pilih minimal 1 TP dari template.");
      return;
    }
    if (hasInstructor && !presetDudiId) {
      setModalError("Pilih DUDI mitra tujuan untuk memuat TP Instruktur DUDI.");
      return;
    }

    setLoadingPreset(true);
    setModalError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/rubrics/load-preset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          presetId: selectedPresetId,
          dudiId: hasInstructor ? presetDudiId : null,
          ...(!hasInstructor && isAdminScope && presetTeacherId
            ? { teacherId: presetTeacherId }
            : {}),
          includeInstructorTps: hasInstructor,
          includeTeacherTps: hasTeacher,
          selectedCodes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error ?? "Gagal memuat template.");
        return;
      }
      setPresetModalOpen(false);
      setFeedback({ type: "ok", msg: data.message });
      await loadData();
    } finally {
      setLoadingPreset(false);
    }
  }

  const teacherScopedRubrics = rubrics.filter((r) =>
    isAdminScope && teacherFilter !== "ALL" ? r.teacherId === teacherFilter : true
  );
  const teacherScopedDudis = dudis.filter((d) =>
    isAdminScope && teacherFilter !== "ALL" ? d.teacherId === teacherFilter : true
  );

  // Peta konsentrasi murid yang ditempatkan pada setiap DUDI (untuk pencocokan TP Guru akurat)
  const dudiStudentConcsMap = new Map<string, string[]>(
    dudis.map((d) => [d.id, d.studentConcentrations ?? []])
  );

  function getRubricsForDudi(d: DudiOption): {
    instructorTps: RubricRow[];
    teacherTps: RubricRow[];
  } {
    const instructorTps = rubrics.filter(
      (r) => r.assessorRole === "INSTRUCTOR" && r.dudiId === d.id
    );
    const teacherTps = matchTeacherObjectivesForDudi(
      d,
      instructorTps,
      d.studentConcentrations ?? [],
      rubrics
    );
    return { instructorTps, teacherTps };
  }

  function getLinkedDudisForTeacherTp(r: RubricRow): DudiOption[] {
    return findMatchingDudisForTeacherObjective(
      r,
      dudis,
      rubrics,
      dudiStudentConcsMap
    );
  }

  const effectiveDudiFilter =
    dudiFilter !== "ALL" && teacherScopedDudis.some((d) => d.id === dudiFilter)
      ? dudiFilter
      : "ALL";

  const selectedFilterDudi =
    effectiveDudiFilter !== "ALL"
      ? teacherScopedDudis.find((d) => d.id === effectiveDudiFilter) ?? null
      : null;

  const selectedDudiAllowedIds = selectedFilterDudi
    ? (() => {
        const pair = getRubricsForDudi(selectedFilterDudi);
        return new Set([
          ...pair.instructorTps.map((x) => x.id),
          ...pair.teacherTps.map((x) => x.id),
        ]);
      })()
    : null;

  const normRubricSearch = rubricSearch.trim().toLowerCase();
  const filtered = teacherScopedRubrics.filter((r) => {
    if (roleFilter !== "ALL" && r.assessorRole !== roleFilter) return false;
    if (selectedDudiAllowedIds && !selectedDudiAllowedIds.has(r.id)) return false;
    if (!normRubricSearch) return true;
    const linkedDudiNames =
      r.assessorRole === "TEACHER"
        ? getLinkedDudisForTeacherTp(r)
            .map((d) => `${d.name} ${d.concentration}`)
            .join(" ")
        : "";
    const hay = [
      r.title,
      r.concentration ?? "",
      r.templateGroup ?? "",
      r.dudi?.name ?? "",
      r.dudi?.concentration ?? "",
      r.teacher?.name ?? "",
      linkedDudiNames,
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(normRubricSearch);
  });
  const normalizedSearch = presetSearch.trim().toLowerCase();
  const allSearchMatches = presets.filter((p) =>
    matchesPresetQuery(p, normalizedSearch)
  );
  const visiblePresets = allSearchMatches.filter((p) =>
    categoryFilter === "ALL" ? true : p.category === categoryFilter
  );
  const currentPreset =
    presets.find((p) => p.id === selectedPresetId) ?? visiblePresets[0] ?? null;
  const selectedHasInstructor = currentPreset
    ? currentPreset.objectives.some(
        (o) => selectedCodes.includes(o.code) && o.assessorRole === "INSTRUCTOR"
      )
    : false;
  const selectedHasTeacher = currentPreset
    ? currentPreset.objectives.some(
        (o) => selectedCodes.includes(o.code) && o.assessorRole === "TEACHER"
      )
    : false;
  const targetDudiObj = selectedHasInstructor
    ? dudis.find((d) => d.id === presetDudiId)
    : undefined;
  const effectiveOwnerTeacherId = selectedHasInstructor
    ? (targetDudiObj?.teacherId ?? viewerId)
    : isAdminScope && presetTeacherId
      ? presetTeacherId
      : viewerId;
  const effectiveAggregationMode =
    teacherAggregationModes[effectiveOwnerTeacherId] ?? "AVERAGE";
  const dudiConcentrationMismatch = Boolean(
    currentPreset &&
      targetDudiObj &&
      targetDudiObj.concentration.trim() !== "" &&
      normConc(targetDudiObj.concentration) !==
        normConc(currentPreset.concentration) &&
      normConc(
        inferCanonicalConcentrationFromText(targetDudiObj.concentration)
      ) !== normConc(currentPreset.concentration)
  );
  const existingDifferentTeacherTpsCount =
    currentPreset && selectedHasTeacher && effectiveOwnerTeacherId
      ? (() => {
          const presetTeacherTitles = new Set(
            currentPreset.objectives
              .filter((o) => o.assessorRole === "TEACHER")
              .map((o) => o.title.trim().toLowerCase())
          );
          const targetConc = normConc(currentPreset.concentration);
          return rubrics.filter(
            (r) =>
              r.teacherId === effectiveOwnerTeacherId &&
              r.assessorRole === "TEACHER" &&
              r.dudiId === null &&
              normConc(r.concentration) === targetConc &&
              !presetTeacherTitles.has(r.title.trim().toLowerCase())
          ).length;
        })()
      : 0;
  const settingsHref =
    isAdminScope && effectiveOwnerTeacherId && effectiveOwnerTeacherId !== viewerId
      ? `/dashboard/settings?teacherId=${encodeURIComponent(effectiveOwnerTeacherId)}`
      : "/dashboard/settings";
  const editorEligibleDudis =
    editingId && editingOwnerTeacherId
      ? dudis.filter((d) => d.teacherId === editingOwnerTeacherId)
      : dudis;
  const currentInstructorWeight = currentPreset
    ? currentPreset.objectives
        .filter((o) => o.assessorRole === "INSTRUCTOR")
        .reduce((acc, o) => acc + o.weight, 0)
    : 0;
  const currentTeacherWeight = currentPreset
    ? currentPreset.objectives
        .filter((o) => o.assessorRole === "TEACHER")
        .reduce((acc, o) => acc + o.weight, 0)
    : 0;
  const currentTotalWeight = currentInstructorWeight + currentTeacherWeight;

  const normPrintDudiQuery = printDudiSearch.trim().toLowerCase();
  const visiblePrintDudis = teacherScopedDudis.filter((d) => {
    if (!normPrintDudiQuery) return true;
    const hay = [
      d.name,
      d.instructorName,
      d.concentration,
      d.teacher?.name ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(normPrintDudiQuery);
  });
  const selectedPrintDudi =
    visiblePrintDudis.find((d) => d.id === printDudiId) ??
    visiblePrintDudis[0] ??
    null;

  function openPrintDudiModal(initialDudiId?: string) {
    setPrintDudiSearch("");
    setPrintMode("instrument");
    const preferred =
      initialDudiId && teacherScopedDudis.some((d) => d.id === initialDudiId)
        ? initialDudiId
        : teacherScopedDudis[0]?.id ?? "";
    setPrintDudiId(preferred);
    setPrintModalOpen(true);
  }

  function countDudiRubrics(d: DudiOption) {
    const { instructorTps, teacherTps } = getRubricsForDudi(d);
    return {
      instCount: instructorTps.length,
      teachCount: teacherTps.length,
    };
  }

  // Kumpulan DUDI yang tampil pada mode "Per Mitra DUDI"
  const groupedDudiSections = teacherScopedDudis
    .filter((d) =>
      effectiveDudiFilter === "ALL" ? true : d.id === effectiveDudiFilter
    )
    .map((d) => {
      const { instructorTps, teacherTps } = getRubricsForDudi(d);
      const display = resolveDudiDisplayConcentration(
        d,
        instructorTps,
        d.studentConcentrations ?? []
      );
      const matchSearch = (r: RubricRow) => {
        if (!normRubricSearch) return true;
        const hay = [
          d.name,
          d.instructorName,
          d.concentration,
          display.concentration,
          r.title,
          r.concentration ?? "",
          r.templateGroup ?? "",
          r.teacher?.name ?? "",
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(normRubricSearch);
      };
      const visibleInstructorTps =
        roleFilter === "TEACHER" ? [] : instructorTps.filter(matchSearch);
      const visibleTeacherTps =
        roleFilter === "INSTRUCTOR" ? [] : teacherTps.filter(matchSearch);
      const dudiNameMatchesSearch =
        !normRubricSearch ||
        `${d.name} ${d.instructorName} ${d.concentration} ${display.concentration}`
          .toLowerCase()
          .includes(normRubricSearch);

      return {
        dudi: d,
        displayConcentration: display.concentration,
        sectorLabel: display.sectorLabel,
        allInstCount: instructorTps.length,
        allTeachCount: teacherTps.length,
        instructorTps: visibleInstructorTps,
        teacherTps: visibleTeacherTps,
        keep:
          visibleInstructorTps.length > 0 ||
          visibleTeacherTps.length > 0 ||
          (dudiNameMatchesSearch && roleFilter === "ALL"),
      };
    })
    .filter((sec) => sec.keep);

  // TP Guru yang belum terhubung ke DUDI mana pun (agar tetap terlihat di mode Per Mitra DUDI)
  const linkedTeacherTpIdSet = new Set<string>();
  for (const d of teacherScopedDudis) {
    const { teacherTps } = getRubricsForDudi(d);
    for (const t of teacherTps) linkedTeacherTpIdSet.add(t.id);
  }
  const unlinkedTeacherTps =
    effectiveDudiFilter === "ALL" && roleFilter !== "INSTRUCTOR"
      ? filtered.filter(
          (r) => r.assessorRole === "TEACHER" && !linkedTeacherTpIdSet.has(r.id)
        )
      : [];

  function renderRubricRowCard(
    r: RubricRow,
    opts?: { keyPrefix?: string; contextDudiId?: string }
  ) {
    const expandKey = opts?.keyPrefix ? `${opts.keyPrefix}:${r.id}` : r.id;
    const isOpen = expandedId === expandKey;
    const linkedDudis =
      r.assessorRole === "TEACHER" ? getLinkedDudisForTeacherTp(r) : [];
    const isSharedAcrossMultipleDudis =
      r.assessorRole === "TEACHER" && !r.dudiId && linkedDudis.length > 1;

    return (
      <div
        key={expandKey}
        className="rounded-xl border border-line bg-white overflow-hidden hover:border-brand-700/40 transition-colors"
      >
        <div className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setExpandedId(isOpen ? null : expandKey)}
            className="flex items-start gap-2.5 text-left min-w-0 flex-1"
          >
            {isOpen ? (
              <ChevronDown className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
            ) : (
              <ChevronRight className="w-4 h-4 text-muted shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <RoleBadge role={r.assessorRole} />
                {r.dudi && !opts?.contextDudiId && (
                  <span className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-ink">
                    {r.dudi.name}
                  </span>
                )}
                {r.assessorRole === "TEACHER" && opts?.contextDudiId && (
                  <span
                    className={`rounded px-2 py-0.5 text-[10.5px] font-semibold border ${
                      r.dudiId === opts.contextDudiId
                        ? "bg-sky-50 border-sky-200 text-sky-900"
                        : "bg-emerald-50 border-emerald-200 text-emerald-900"
                    }`}
                  >
                    {r.dudiId === opts.contextDudiId
                      ? "Khusus DUDI ini"
                      : linkedDudis.length > 1
                        ? `Berlaku bersama ${linkedDudis.length} DUDI (${r.concentration || "Umum"})`
                        : `Berlaku u/ DUDI ini (${r.concentration || "Umum"})`}
                  </span>
                )}
                {r.assessorRole === "TEACHER" && !opts?.contextDudiId && (
                  <>
                    {linkedDudis.length > 0 ? (
                      linkedDudis.map((d) => (
                        <span
                          key={d.id}
                          className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-900"
                          title={`TP Guru Pembimbing ini aktif untuk mitra ${d.name}`}
                        >
                          <Building2 className="w-2.5 h-2.5 text-emerald-700" />
                          {d.name}
                        </span>
                      ))
                    ) : (
                      <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10.5px] text-amber-900 font-medium">
                        {r.concentration || "Umum"} · Belum ada DUDI cocok
                      </span>
                    )}
                  </>
                )}
                {r.templateGroup &&
                  r.templateGroup !== "CUSTOM" &&
                  !isSharedAcrossMultipleDudis && (
                    <span className="rounded bg-brand-50 border border-brand-200 text-brand-900 px-1.5 py-0.5 text-[10px] font-mono font-semibold">
                      {r.templateGroup}
                    </span>
                  )}
                {isAdminScope && r.teacher && !opts?.contextDudiId && (
                  <span className="inline-flex items-center gap-1 rounded bg-white border border-line text-muted px-2 py-0.5 text-[10px] font-medium">
                    <UserCheck className="w-2.5 h-2.5 text-brand-700" />
                    {r.teacher.name}
                  </span>
                )}
              </div>
              <h3 className="text-sm font-bold text-brand-950 leading-snug">
                {r.title}
              </h3>
              <p className="text-xs text-muted tabular-nums">
                <strong className="text-ink">
                  {r.indicators.length} indikator
                </strong>{" "}
                · Bobot:{" "}
                <strong className="font-mono text-ink">{r.weight}</strong> ·{" "}
                {r._count.assessments} rekaman penilaian
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0 pl-6 sm:pl-0">
            <button
              type="button"
              onClick={() => openEditModal(r)}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-ink"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit / Bobot
            </button>
            <button
              type="button"
              onClick={() => handleDelete(r)}
              className="rounded-lg border border-line bg-white hover:bg-red-50 hover:border-red-300 text-muted hover:text-red-700 p-1.5"
              title="Hapus TP"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {isOpen && (
          <div className="border-t border-line bg-canvas px-5 py-4 space-y-3">
            {r.description && (
              <p className="text-xs text-muted italic">{r.description}</p>
            )}
            <div className="rounded-lg border border-line bg-white divide-y divide-line">
              {r.indicators.map((ind, i) => (
                <div
                  key={ind.id}
                  className="px-3.5 py-2.5 flex items-start gap-3 text-xs"
                >
                  <span className="font-mono font-bold text-muted w-6 shrink-0 tabular-nums">
                    {i + 1}.
                  </span>
                  <div className="min-w-0">
                    {ind.category && (
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-brand-800 bg-brand-50 px-1.5 py-0.5 rounded mr-2">
                        {ind.category}
                      </span>
                    )}
                    <span className="text-ink">{ind.description}</span>
                  </div>
                </div>
              ))}
            </div>
            {r.defaultFollowUp && (
              <p className="text-[11px] text-muted">
                <strong>Tindak lanjut default (&lt; KKM):</strong>{" "}
                {r.defaultFollowUp}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Blue -> Teal -> Green Hero Header */}
      <div className="rounded-2xl bg-hero-banner p-6 text-white shadow-md flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-100/90">
            {isAdminScope
              ? "Mode Admin · Seluruh Rubrik TP Sekolah"
              : "Instrumen Observasi Biner 0 / 1"}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Rubric Builder Dinamis (Skor Biner 0 / 1)
          </h1>
          <p className="text-xs text-emerald-50/90 max-w-2xl">
            Susun Tujuan Pembelajaran (TP), indikator observasi, dan bobot nilai
            untuk jurusan apa pun, atau muat template resmi 4 TP (2 DUDI + 2 Guru)
            per bidang DUDI untuk 8 jurusan dari Panduan 2026.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {teacherScopedRubrics.some(
            (r) =>
              Boolean(r.templateGroup) &&
              r._count.assessments === 0 &&
              ((r.assessorRole === "INSTRUCTOR" && r.indicators.length < 12) ||
                (r.assessorRole === "TEACHER" && r.indicators.length < 8))
          ) && (
            <button
              type="button"
              disabled={syncingDudiId !== null}
              onClick={() => handleSyncPresetIndicators()}
              title="Upgrade semua TP preset (yang masih 0 nilai) ke standar 12 DUDI / 8 Guru indikator"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-950 px-3.5 py-2.5 text-xs font-bold shadow-sm transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className="w-4 h-4" />
              {syncingDudiId === "ALL"
                ? "Meng-upgrade..."
                : "Upgrade Semua 12/8 (0 Nilai)"}
            </button>
          )}
          <button
            type="button"
            onClick={() => openPresetModal()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-sky-50 text-brand-950 px-3.5 py-2.5 text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-brand-700" />
            Muat Template dari Panduan 2026
          </button>
          <button
            type="button"
            onClick={() => openPrintDudiModal()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/35 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2.5 text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Cetak TP per DUDI
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 hover:bg-white/25 text-white px-4 py-2.5 text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Buat TP Baru
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs font-medium flex items-center justify-between ${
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

      {/* Filter Tabs, View Mode (Per DUDI / Daftar), DUDI Filter & Admin Teacher Filter */}
      <div className="flex flex-col gap-3 border-b border-line pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "ALL", label: `Semua TP (${teacherScopedRubrics.length})` },
                {
                  key: "INSTRUCTOR",
                  label: `TP Instruktur DUDI (${
                    teacherScopedRubrics.filter((r) => r.assessorRole === "INSTRUCTOR")
                      .length
                  })`,
                },
                {
                  key: "TEACHER",
                  label: `TP Guru Pembimbing (${
                    teacherScopedRubrics.filter((r) => r.assessorRole === "TEACHER")
                      .length
                  })`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setRoleFilter(tab.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  roleFilter === tab.key
                    ? "bg-brand-gradient text-white shadow-2xs"
                    : "text-muted hover:bg-white hover:text-brand-950"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {teacherScopedDudis.length > 0 && (
            <div
              className="inline-flex items-center rounded-xl border border-line bg-white p-1 shadow-2xs"
              role="group"
              aria-label="Mode tampilan daftar TP"
            >
              <button
                type="button"
                onClick={() => setViewMode("by_dudi")}
                aria-pressed={viewMode === "by_dudi"}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                  viewMode === "by_dudi"
                    ? "bg-brand-gradient text-white shadow-2xs"
                    : "text-muted hover:text-brand-950 hover:bg-sky-50/70"
                }`}
                title="Kelompokkan TP DUDI & TP Guru berdasarkan masing-masing mitra DUDI"
              >
                <Layers className="w-3.5 h-3.5" />
                Per Mitra DUDI
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                  viewMode === "list"
                    ? "bg-brand-gradient text-white shadow-2xs"
                    : "text-muted hover:text-brand-950 hover:bg-sky-50/70"
                }`}
                title="Tampilkan semua TP dalam satu daftar datar dengan badge DUDI"
              >
                <List className="w-3.5 h-3.5" />
                Daftar Semua
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={rubricSearch}
              onChange={(e) => setRubricSearch(e.target.value)}
              placeholder="Cari TP, DUDI, jurusan, kode..."
              className="w-full rounded-xl bg-white/95 pl-8 pr-7 py-1.5 text-xs text-ink placeholder:text-muted focus:outline-none"
              aria-label="Cari daftar Tujuan Pembelajaran"
            />
            {rubricSearch && (
              <button
                type="button"
                onClick={() => setRubricSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                aria-label="Bersihkan pencarian TP"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {teacherScopedDudis.length > 0 && (
            <select
              value={effectiveDudiFilter}
              onChange={(e) => setDudiFilter(e.target.value)}
              className="rounded-xl border border-line bg-white/95 px-3 py-1.5 text-xs font-semibold text-brand-950 shadow-2xs"
              aria-label="Filter TP berdasarkan Mitra DUDI"
            >
              <option value="ALL">
                Semua Mitra DUDI ({teacherScopedDudis.length} DUDI)
              </option>
              {teacherScopedDudis.map((d) => {
                const cnt = countDudiRubrics(d);
                return (
                  <option key={d.id} value={d.id}>
                    {d.name} ({cnt.instCount} DUDI + {cnt.teachCount} Guru)
                  </option>
                );
              })}
            </select>
          )}
          {viewMode === "by_dudi" && groupedDudiSections.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next: Record<string, boolean> = {};
                    const shouldOpen = !groupedDudiSections.every((s) =>
                      openDudiIds[s.dudi.id] !== undefined
                        ? openDudiIds[s.dudi.id]
                        : groupedDudiSections.length === 1 ||
                          Boolean(normRubricSearch) ||
                          effectiveDudiFilter !== "ALL"
                    );
                    for (const s of groupedDudiSections) {
                      next[s.dudi.id] = shouldOpen;
                    }
                    setOpenDudiIds(next);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-line bg-white hover:bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-brand-950"
                >
                  <ChevronDown className="w-3.5 h-3.5 text-brand-700" />
                  {groupedDudiSections.every((s) =>
                    openDudiIds[s.dudi.id] !== undefined
                      ? openDudiIds[s.dudi.id]
                      : groupedDudiSections.length === 1 ||
                        Boolean(normRubricSearch) ||
                        effectiveDudiFilter !== "ALL"
                  )
                    ? "Tutup Semua"
                    : "Buka Semua"}
                </button>
              </div>
            )}
          {isAdminScope && teacherOptions.length > 0 && (
            <select
              value={teacherFilter}
              onChange={(e) => setTeacherFilter(e.target.value)}
              className="rounded-xl border border-line bg-white/95 px-3 py-1.5 text-xs font-semibold text-brand-950 shadow-2xs"
              aria-label="Filter TP berdasarkan Guru Pembimbing"
            >
              <option value="ALL">Semua Guru ({rubrics.length} TP)</option>
              {teacherOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {t.role === "ADMIN" ? " (Admin)" : ""} —{" "}
                  {rubrics.filter((r) => r.teacherId === t.id).length} TP
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-white border border-line rounded-xl" />
          ))}
        </div>
      ) : viewMode === "by_dudi" && teacherScopedDudis.length > 0 ? (
        groupedDudiSections.length === 0 && unlinkedTeacherTps.length === 0 ? (
          <div className="rounded-xl border border-line bg-white p-10 text-center text-sm text-muted">
            Tidak ada Tujuan Pembelajaran yang cocok dengan filter atau pencarian.
          </div>
        ) : (
          <div className="space-y-3.5">
            {groupedDudiSections.map((sec) => {
              const totalActive = sec.allInstCount + sec.allTeachCount;
              const accordionOpen =
                openDudiIds[sec.dudi.id] !== undefined
                  ? openDudiIds[sec.dudi.id]
                  : groupedDudiSections.length === 1 ||
                    Boolean(normRubricSearch) ||
                    effectiveDudiFilter !== "ALL";
              const totalIndCount =
                sec.instructorTps.reduce((a, r) => a + r.indicators.length, 0) +
                sec.teacherTps.reduce((a, r) => a + r.indicators.length, 0);
              const needsPresetUpgrade =
                sec.instructorTps.some(
                  (r) =>
                    Boolean(r.templateGroup) &&
                    r._count.assessments === 0 &&
                    r.indicators.length < 12
                ) ||
                sec.teacherTps.some(
                  (r) =>
                    Boolean(r.templateGroup) &&
                    r._count.assessments === 0 &&
                    r.indicators.length < 8
                );
              const hasLockedScoreTps =
                sec.instructorTps.some(
                  (r) =>
                    Boolean(r.templateGroup) &&
                    r._count.assessments > 0 &&
                    r.indicators.length < 12
                ) ||
                sec.teacherTps.some(
                  (r) =>
                    Boolean(r.templateGroup) &&
                    r._count.assessments > 0 &&
                    r.indicators.length < 8
                );

              return (
                <section
                  key={sec.dudi.id}
                  className="rounded-2xl border border-line card-glass overflow-hidden shadow-2xs"
                >
                  {/* Accordion Header Mitra DUDI */}
                  <div className="bg-soft-gradient border-b border-line px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenDudiIds((prev) => ({
                          ...prev,
                          [sec.dudi.id]: !accordionOpen,
                        }))
                      }
                      aria-expanded={accordionOpen}
                      className="min-w-0 flex-1 text-left flex items-start gap-2.5 group"
                    >
                      <span className="mt-0.5 p-1 rounded-lg bg-white/80 border border-line text-brand-700 group-hover:bg-sky-50 shrink-0">
                        {accordionOpen ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Building2 className="w-4 h-4 text-brand-700 shrink-0" />
                          <h2 className="text-sm sm:text-base font-extrabold text-brand-950">
                            {sec.dudi.name}
                          </h2>
                          <span className="rounded-full bg-sky-100 text-sky-900 border border-sky-200 px-2 py-0.5 text-[10.5px] font-bold">
                            {sec.allInstCount} TP DUDI
                          </span>
                          <span className="rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200 px-2 py-0.5 text-[10.5px] font-bold">
                            {sec.allTeachCount} TP Guru
                          </span>
                          <span className="rounded-full bg-white text-brand-950 border border-line px-2 py-0.5 text-[10.5px] font-mono font-bold">
                            Total {totalActive} TP · {totalIndCount} Indikator
                          </span>
                          {hasLockedScoreTps && (
                            <span
                              className="rounded-full bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 text-[10px] font-semibold"
                              title="Sebagian TP lama telah memiliki nilai murid sehingga jumlah indikator lamanya tetap dijaga demi integritas skor"
                            >
                              Indikator Tetap (Ada Nilai)
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted">
                          Konsentrasi:{" "}
                          <strong className="text-ink">
                            {sec.displayConcentration || "Belum diatur"}
                          </strong>
                          {sec.sectorLabel ? (
                            <span> · Bidang: {sec.sectorLabel}</span>
                          ) : null}{" "}
                          · Instruktur: {sec.dudi.instructorName}
                          {isAdminScope && sec.dudi.teacher ? (
                            <span> · Guru: {sec.dudi.teacher.name}</span>
                          ) : null}
                        </p>
                      </div>
                    </button>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-8 lg:pl-0">
                      {needsPresetUpgrade && (
                        <button
                          type="button"
                          disabled={syncingDudiId !== null}
                          onClick={() => handleSyncPresetIndicators(sec.dudi.id)}
                          title="Perbarui TP preset (yang belum dinilai) ke standar 12/8 indikator"
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-60"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          {syncingDudiId === sec.dudi.id
                            ? "Memperbarui..."
                            : "Upgrade 12/8"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openPrintDudiModal(sec.dudi.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-sky-50 text-brand-950 px-2.5 py-1.5 text-[11px] font-bold"
                      >
                        <Printer className="w-3.5 h-3.5 text-brand-700" />
                        Cetak TP
                      </button>
                      <a
                        href={`/api/reports/dudi-rubric/${sec.dudi.id}/export-word`}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-2.5 py-1.5 text-[11px] font-bold"
                        title="Unduh instrumen TP per DUDI ke Word (.doc)"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        .doc
                      </a>
                      <Link
                        href={`/dashboard/modules?dudiId=${sec.dudi.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-2.5 py-1.5 text-[11px] font-bold"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Buat Modul
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          openPresetModal({
                            dudiId: sec.dudi.id,
                            concentration: sec.displayConcentration || sec.dudi.concentration,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 px-2.5 py-1.5 text-[11px] font-bold"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Template
                      </button>
                    </div>
                  </div>

                  {accordionOpen && (
                  <div className="p-4 space-y-4">
                    {/* Sub-bagian 1: TP Instruktur DUDI */}
                    {roleFilter !== "TEACHER" && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-900 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-sky-600" />
                          TP Instruktur DUDI — {sec.dudi.name} ({sec.instructorTps.length})
                        </p>
                        {sec.instructorTps.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/60 px-3.5 py-2.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                            <span>
                              Belum ada TP Instruktur DUDI untuk {sec.dudi.name}.
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                openPresetModal({
                                  dudiId: sec.dudi.id,
                                  concentration:
                                    sec.displayConcentration || sec.dudi.concentration,
                                })
                              }
                              className="rounded-lg bg-amber-900 text-white px-2.5 py-1 text-[11px] font-bold"
                            >
                              Muat Template 4 TP
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {sec.instructorTps.map((r) =>
                              renderRubricRowCard(r, {
                                keyPrefix: `dudi-${sec.dudi.id}`,
                                contextDudiId: sec.dudi.id,
                              })
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Sub-bagian 2: TP Guru Pembimbing yang berlaku untuk DUDI ini */}
                    {roleFilter !== "INSTRUCTOR" && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-600" />
                          TP Guru Pembimbing — Berlaku untuk {sec.dudi.name} ({sec.teacherTps.length})
                        </p>
                        {sec.teacherTps.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/60 px-3.5 py-2.5 text-xs text-amber-900">
                            Belum ada TP Guru Pembimbing yang cocok untuk konsentrasi{" "}
                            <strong>{sec.displayConcentration || sec.dudi.concentration || "DUDI ini"}</strong>.
                            Muat template atau tambahkan TP Guru Pembimbing.
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {sec.teacherTps.map((r) =>
                              renderRubricRowCard(r, {
                                keyPrefix: `dudi-${sec.dudi.id}`,
                                contextDudiId: sec.dudi.id,
                              })
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  )}
                </section>
              );
            })}

            {unlinkedTeacherTps.length > 0 && (
              <section className="rounded-2xl border border-amber-300 bg-amber-50/40 overflow-hidden">
                <div className="px-5 py-3 border-b border-amber-200 flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-amber-950">
                    TP Guru Pembimbing Belum Terhubung ke Mitra DUDI ({unlinkedTeacherTps.length})
                  </p>
                </div>
                <div className="p-4 space-y-2">
                  {unlinkedTeacherTps.map((r) =>
                    renderRubricRowCard(r, { keyPrefix: "unlinked" })
                  )}
                </div>
              </section>
            )}
          </div>
        )
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-line bg-white p-10 text-center text-sm text-muted">
          Belum ada Tujuan Pembelajaran pada kategori ini.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => renderRubricRowCard(r))}
        </div>
      )}

      {/* Modal Load Preset Panduan 2026 */}
      {presetModalOpen && currentPreset && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-100 text-brand-800 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-brand-950 leading-tight">
                    Muat Template TP dari Panduan 2026
                  </h2>
                  <p className="text-[11px] text-muted mt-0.5">
                    Pilih jurusan &amp; bidang DUDI ({presets.length} template: DKV, TKJ, Farmasi, Perbankan, Akuntansi, Bisnis Digital, MP &amp; TSM), pratinjau indikator, lalu muat.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPresetModalOpen(false)}
                className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-slate-100 transition-colors"
                aria-label="Tutup modal template"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              {modalError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 flex items-center justify-between gap-2">
                  <span>{modalError}</span>
                  <button
                    type="button"
                    onClick={() => setModalError(null)}
                    className="text-red-700 hover:text-red-900"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Category Filter Pills + Search */}
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={presetSearch}
                    onChange={(e) => handlePresetSearchChange(e.target.value)}
                    placeholder="Cari jurusan atau bidang DUDI (mis. BPR, Apotek, FTTH, AHASS, E-Commerce, Pemda)..."
                    className="w-full rounded-xl bg-white pl-9 pr-8 py-2 text-xs text-ink placeholder:text-muted focus:outline-none"
                    aria-label="Cari template TP"
                  />
                  {presetSearch && (
                    <button
                      type="button"
                      onClick={() => handlePresetSearchChange("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                      aria-label="Bersihkan pencarian template"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {CATEGORY_TABS.map((cat) => {
                    const count =
                      cat.key === "ALL"
                        ? presets.length
                        : presets.filter((p) => p.category === cat.key).length;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => switchCategoryFilter(cat.key)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                          categoryFilter === cat.key
                            ? "bg-brand-gradient text-white border-transparent shadow-2xs"
                            : "bg-white text-muted border-line hover:border-sky-300 hover:text-brand-950"
                        }`}
                      >
                        {cat.label}{" "}
                        <span className="opacity-75 font-mono text-[10px] tabular-nums">
                          ({count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Scrollable Preset Cards */}
              {visiblePresets.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line bg-canvas p-5 text-center space-y-2">
                  <p className="text-xs text-muted">
                    Tidak ada template yang cocok dengan{" "}
                    <strong className="text-ink">&ldquo;{presetSearch}&rdquo;</strong>
                    {categoryFilter !== "ALL"
                      ? ` pada jurusan ${categoryFilter}`
                      : ""}
                    .
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {categoryFilter !== "ALL" && allSearchMatches.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryFilter("ALL");
                          switchPreset(allSearchMatches[0].id);
                        }}
                        className="rounded-lg bg-brand-gradient text-white px-3 py-1 text-[11px] font-semibold"
                      >
                        Lihat {allSearchMatches.length} hasil di semua jurusan
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPresetSearch("");
                        setCategoryFilter("ALL");
                      }}
                      className="rounded-lg border border-line bg-white hover:bg-slate-50 px-3 py-1 text-[11px] font-semibold text-brand-900"
                    >
                      Tampilkan semua {presets.length} template
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-1">
                  {visiblePresets.map((p) => {
                    const active = currentPreset.id === p.id;
                    const instCount = p.objectives.filter(
                      (o) => o.assessorRole === "INSTRUCTOR"
                    ).length;
                    const teachCount = p.objectives.filter(
                      (o) => o.assessorRole === "TEACHER"
                    ).length;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => switchPreset(p.id)}
                        className={`rounded-xl border p-3 text-left transition-all flex flex-col justify-between gap-2 ${
                          active
                            ? "border-brand-900 bg-brand-50/75 ring-1 ring-brand-900/20"
                            : "border-line bg-white hover:border-sky-300 hover:bg-slate-50/70"
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${categoryBadgeClass(
                                p.category,
                                active
                              )}`}
                            >
                              {p.category}
                            </span>
                            <span className="text-[10px] font-mono text-muted truncate">
                              {p.pageRef}
                            </span>
                          </div>
                          <p className="text-xs font-extrabold text-brand-950 leading-snug">
                            {p.shortTitle}
                          </p>
                          <p className="text-[11px] text-muted leading-snug">
                            {p.dudiSector}
                          </p>
                        </div>
                        <p className="text-[10px] font-mono font-semibold text-brand-900 pt-1.5 border-t border-line/70 tabular-nums">
                          {instCount + teachCount} TP ({instCount} DUDI + {teachCount} Guru)
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Source & Dynamic Weight Summary */}
              <div className="rounded-xl bg-canvas border border-line px-3.5 py-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-brand-950">
                    {currentPreset.label}
                  </span>
                  {currentTotalWeight > 0 && (
                    <span className="font-mono text-[10px] text-muted tabular-nums">
                      Proporsi bobot: DUDI{" "}
                      <strong className="text-ink">
                        {Math.round((currentInstructorWeight / currentTotalWeight) * 100)}%
                      </strong>{" "}
                      ({Number(currentInstructorWeight.toFixed(2))}) · Guru{" "}
                      <strong className="text-ink">
                        {Math.round((currentTeacherWeight / currentTotalWeight) * 100)}%
                      </strong>{" "}
                      ({Number(currentTeacherWeight.toFixed(2))})
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-muted leading-relaxed">
                  {currentPreset.sourceNote}
                </p>
                {currentTotalWeight > 0 &&
                  currentPreset.objectives.some((o) => o.weight !== 1) &&
                  (effectiveAggregationMode === "WEIGHTED" ? (
                    <p className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>
                        Mode agregasi guru tujuan sudah aktif di{" "}
                        <strong>Pembobotan (Hal. 222)</strong> — proporsi{" "}
                        <strong>
                          {Math.round((currentInstructorWeight / currentTotalWeight) * 100)}%
                          DUDI :{" "}
                          {Math.round((currentTeacherWeight / currentTotalWeight) * 100)}%
                          Guru
                        </strong>{" "}
                        akan dihitung otomatis pada Nilai Akhir (1 DUDI).
                      </span>
                    </p>
                  ) : (
                    <p className="text-[11px] text-amber-950 bg-amber-50 border border-amber-300 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        Mode agregasi guru tujuan saat ini masih{" "}
                        <strong>Rerata Sederhana</strong> (semua TP dianggap sama rata, mis.{" "}
                        50%:50% untuk 4 TP). Agar bobot{" "}
                        <strong>
                          {Math.round((currentInstructorWeight / currentTotalWeight) * 100)}%
                          DUDI :{" "}
                          {Math.round((currentTeacherWeight / currentTotalWeight) * 100)}%
                          Guru
                        </strong>{" "}
                        berlaku, ubah ke <strong>Pembobotan (Hal. 222)</strong> di{" "}
                        <Link
                          href={settingsHref}
                          onClick={() => setPresetModalOpen(false)}
                          className="font-bold underline text-amber-950"
                        >
                          Pengaturan KKM
                        </Link>
                        .
                      </span>
                    </p>
                  ))}
                {dudiConcentrationMismatch && targetDudiObj && (
                  <p className="text-[11px] text-amber-950 bg-amber-50/90 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Catatan jurusan DUDI:</strong> &ldquo;{targetDudiObj.name}&rdquo;
                      tercatat pada konsentrasi{" "}
                      <strong>{targetDudiObj.concentration}</strong>, sedangkan template ini
                      untuk <strong>{currentPreset.concentration}</strong>. Pastikan DUDI
                      tujuan sudah sesuai.
                    </span>
                  </p>
                )}
                {existingDifferentTeacherTpsCount > 0 && (
                  <p className="text-[11px] text-amber-950 bg-amber-50/90 border border-amber-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Potensi dobel TP Guru:</strong> Guru tujuan sudah memiliki{" "}
                      <strong>{existingDifferentTeacherTpsCount} TP Guru</strong> lain dengan
                      judul berbeda untuk konsentrasi{" "}
                      <strong>{currentPreset.concentration}</strong> (mis. dari template
                      Panduan Umum atau TP manual). Klik{" "}
                      <strong>Hanya TP DUDI</strong> di bawah atau hapus TP Guru lama agar
                      murid tetap memiliki tepat <strong>4 TP (2 DUDI + 2 Guru)</strong>.
                    </span>
                  </p>
                )}
              </div>

              {/* DUDI / Teacher Target */}
              {selectedHasInstructor ? (
                <div>
                  <label className="block text-xs font-semibold text-brand-950 mb-1.5">
                    DUDI Mitra Tujuan (untuk TP Instruktur DUDI)
                  </label>
                  <select
                    value={presetDudiId}
                    onChange={(e) => {
                      setPresetDudiId(e.target.value);
                      setModalError(null);
                    }}
                    className="w-full rounded-xl border border-line bg-white px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-brand-700"
                  >
                    {dudis.length === 0 && (
                      <option value="">(Tambahkan mitra DUDI terlebih dahulu)</option>
                    )}
                    {dudis.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} — {d.instructorName}
                        {d.concentration ? ` (${d.concentration})` : ""}
                        {isAdminScope && d.teacher ? ` · Pembimbing: ${d.teacher.name}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              ) : isAdminScope && teacherOptions.length > 0 ? (
                <div>
                  <label className="block text-xs font-semibold text-brand-950 mb-1.5">
                    Guru Pembimbing Tujuan (untuk TP Guru)
                  </label>
                  <select
                    value={presetTeacherId}
                    onChange={(e) => setPresetTeacherId(e.target.value)}
                    className="w-full rounded-xl border border-line bg-sky-50/40 px-3 py-2 text-xs font-semibold text-brand-950"
                  >
                    {teacherOptions.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                        {t.role === "ADMIN" ? " (Admin)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {/* Objectives Checklist + Quick Select + Indicator Preview */}
              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-brand-950">
                      Pilih TP yang akan dimuat ({selectedCodes.length}/
                      {currentPreset.objectives.length})
                    </p>
                    <p className="text-[11px] text-muted">
                      TP Guru Pembimbing dengan judul sama otomatis dilewati bila sudah dimuat (aman untuk multi-DUDI / TRS).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCodes(currentPreset.objectives.map((o) => o.code))
                      }
                      className="rounded-lg border border-line bg-white hover:bg-slate-50 px-2 py-1 text-[11px] font-semibold text-ink"
                    >
                      Pilih Semua
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCodes(
                          currentPreset.objectives
                            .filter((o) => o.assessorRole === "INSTRUCTOR")
                            .map((o) => o.code)
                        )
                      }
                      className="rounded-lg border border-line bg-white hover:bg-slate-50 px-2 py-1 text-[11px] font-semibold text-ink"
                    >
                      Hanya TP DUDI
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCodes(
                          currentPreset.objectives
                            .filter((o) => o.assessorRole === "TEACHER")
                            .map((o) => o.code)
                        )
                      }
                      className="rounded-lg border border-line bg-white hover:bg-slate-50 px-2 py-1 text-[11px] font-semibold text-ink"
                    >
                      Hanya TP Guru
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedCodes([])}
                      className="rounded-lg border border-line bg-white hover:bg-red-50 hover:text-red-700 px-2 py-1 text-[11px] font-medium text-muted"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>

                {currentPreset.objectives.map((obj) => {
                  const checked = selectedCodes.includes(obj.code);
                  const isPreviewOpen = expandedPresetCode === obj.code;
                  const sourceLabel = obj.isVerbatim
                    ? `Verbatim PDF (${obj.sourcePage})`
                    : LEGACY_GENERAL_PRESET_IDS.has(currentPreset.id)
                      ? `Judul Resmi (${obj.sourcePage})`
                      : `Adaptasi Resmi ATP (${obj.sourcePage})`;
                  return (
                    <div
                      key={obj.code}
                      className={`rounded-xl border transition-colors overflow-hidden ${
                        checked
                          ? "border-brand-700/45 bg-brand-50/40"
                          : "border-line bg-white"
                      }`}
                    >
                      <div className="p-3.5 flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedCodes((prev) =>
                                prev.includes(obj.code) ? prev : [...prev, obj.code]
                              );
                            } else {
                              setSelectedCodes((prev) =>
                                prev.filter((c) => c !== obj.code)
                              );
                            }
                            setModalError(null);
                          }}
                          className="mt-1 rounded border-slate-300 text-brand-900 focus:ring-brand-800 cursor-pointer"
                          aria-label={`Pilih TP ${obj.title}`}
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <RoleBadge role={obj.assessorRole} />
                            <span className="text-[10px] font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded tabular-nums">
                              {obj.indicatorCount} indikator · Bobot {obj.weight}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                                obj.isVerbatim
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                  : "bg-white text-brand-800 border-brand-200"
                              }`}
                            >
                              {sourceLabel}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-brand-950 leading-snug">
                            {obj.title}
                          </p>
                          {obj.description && (
                            <p className="text-[11px] text-muted leading-relaxed">
                              {obj.description}
                            </p>
                          )}
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPresetCode(isPreviewOpen ? null : obj.code)
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-800 hover:text-brand-950 hover:underline"
                            >
                              <ListChecks className="w-3.5 h-3.5" />
                              {isPreviewOpen
                                ? "Sembunyikan indikator"
                                : `Lihat ${obj.indicatorCount} indikator`}
                              {isPreviewOpen ? (
                                <ChevronDown className="w-3 h-3" />
                              ) : (
                                <ChevronRight className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {isPreviewOpen && obj.indicators.length > 0 && (
                        <div className="border-t border-line bg-white px-4 py-3 space-y-1.5">
                          {obj.indicators.map((ind, idx) => (
                            <div
                              key={`${obj.code}-ind-${idx}`}
                              className="flex items-start gap-2.5 text-[11px] leading-relaxed"
                            >
                              <span className="font-mono font-bold text-muted w-5 shrink-0 tabular-nums">
                                {idx + 1}.
                              </span>
                              <div className="min-w-0">
                                {ind.category && (
                                  <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-brand-800 bg-brand-50 border border-brand-100 px-1.5 py-0.5 rounded mr-1.5">
                                    {ind.category}
                                  </span>
                                )}
                                <span className="text-ink">{ind.description}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-line bg-canvas/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[11px] text-muted tabular-nums">
                Terpilih: <strong className="text-ink">{selectedCodes.length} TP</strong>{" "}
                dari <strong className="text-ink">{currentPreset.shortTitle}</strong>
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPresetModalOpen(false)}
                  className="rounded-xl border border-line bg-white hover:bg-slate-50 px-4 py-2 text-xs font-semibold text-ink"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={loadingPreset || selectedCodes.length === 0}
                  onClick={handleLoadPreset}
                  className="rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
                >
                  {loadingPreset
                    ? "Memuat Template..."
                    : `Muat ${selectedCodes.length} TP Terpilih`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Create / Edit Rubric */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-line max-w-3xl w-full max-h-[92vh] flex flex-col shadow-xl">
            <div className="px-6 py-4 border-b border-line flex items-center justify-between">
              <h2 className="text-base font-extrabold text-brand-950">
                {editingId
                  ? "Edit Tujuan Pembelajaran & Indikator"
                  : "Buat Tujuan Pembelajaran (TP) Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1 text-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveRubric}
              className="p-6 space-y-4 overflow-y-auto flex-1"
            >
              {editorError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 flex items-center justify-between gap-2">
                  <span>{editorError}</span>
                  <button type="button" onClick={() => setEditorError(null)}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {editingId && editingAssessmentCount > 0 && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <strong>Catatan:</strong> TP ini sudah memiliki{" "}
                  <strong>{editingAssessmentCount}</strong> rekaman penilaian.
                  Menghapus indikator akan menghitung ulang skor penilaian terkait.
                </div>
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Kewenangan Penilai *
                  </label>
                  <select
                    disabled={Boolean(editingId)}
                    value={form.assessorRole}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        assessorRole: e.target.value as "INSTRUCTOR" | "TEACHER",
                      })
                    }
                    className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold disabled:bg-slate-100"
                  >
                    <option value="INSTRUCTOR">Instruktur DUDI</option>
                    <option value="TEACHER">Guru Pembimbing</option>
                  </select>
                </div>

                {form.assessorRole === "INSTRUCTOR" ? (
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      DUDI Mitra *
                    </label>
                    <select
                      required
                      value={form.dudiId}
                      onChange={(e) =>
                        setForm({ ...form, dudiId: e.target.value })
                      }
                      className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs"
                    >
                      <option value="">-- Pilih DUDI --</option>
                      {editorEligibleDudis.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                          {isAdminScope && d.teacher ? ` (${d.teacher.name})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Konsentrasi (kosong = semua)
                    </label>
                    <input
                      list="rubric-concentration-options"
                      value={form.concentration}
                      onChange={(e) =>
                        setForm({ ...form, concentration: e.target.value })
                      }
                      placeholder="Pilih atau ketik jurusan..."
                      className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs"
                    />
                    <datalist id="rubric-concentration-options">
                      {CONCENTRATION_OPTIONS.map((item) => (
                        <option key={item.concentration} value={item.concentration} />
                      ))}
                    </datalist>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Bobot TP (Hal. 222) *
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    max={100}
                    step="any"
                    required
                    value={form.weight}
                    onChange={(e) =>
                      setForm({ ...form, weight: Number(e.target.value) || 1 })
                    }
                    className="w-full rounded-lg border border-line px-3 py-2 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              {!editingId &&
                isAdminScope &&
                form.assessorRole === "TEACHER" &&
                teacherOptions.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-brand-950 mb-1">
                      Guru Pembimbing Pemilik TP *
                    </label>
                    <select
                      required
                      value={form.teacherId}
                      onChange={(e) =>
                        setForm({ ...form, teacherId: e.target.value })
                      }
                      className="w-full rounded-lg border border-line bg-sky-50/40 px-3 py-2 text-xs font-semibold text-brand-950"
                    >
                      {teacherOptions.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                          {t.role === "ADMIN" ? " (Admin)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Judul Tujuan Pembelajaran *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Contoh: Melakukan perawatan dan perbaikan sistem kelistrikan sepeda motor"
                  className="w-full rounded-lg border border-line px-3 py-2 text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Keterangan / Metode Observasi
                  </label>
                  <input
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    placeholder="Contoh: Asesmen observasi proses / analisis logbook"
                    className="w-full rounded-lg border border-line px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Saran Tindak Lanjut Default (jika &lt; KKM)
                  </label>
                  <input
                    value={form.defaultFollowUp}
                    onChange={(e) =>
                      setForm({ ...form, defaultFollowUp: e.target.value })
                    }
                    placeholder="Wajib mengulang praktik / presentasi..."
                    className="w-full rounded-lg border border-line px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-line">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-ink">
                    Daftar Indikator Ketercapaian (Skor Ya=1 / Tidak=0) *
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        indicators: [
                          ...form.indicators,
                          {
                            category:
                              form.indicators[form.indicators.length - 1]
                                ?.category ?? "",
                            description: "",
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-brand-700/40 bg-brand-50 text-brand-900 px-2.5 py-1 text-[11px] font-semibold"
                  >
                    <Plus className="w-3 h-3" />
                    Tambah Indikator
                  </button>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {form.indicators.map((ind, idx) => (
                    <div
                      key={ind.id ?? `new-${idx}`}
                      className="flex items-start gap-2 rounded-lg border border-line bg-canvas p-2.5"
                    >
                      <span className="font-mono text-xs font-bold text-muted w-6 pt-2 text-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="flex-1 grid sm:grid-cols-12 gap-2">
                        <input
                          value={ind.category}
                          onChange={(e) => {
                            const next = [...form.indicators];
                            next[idx] = { ...next[idx], category: e.target.value };
                            setForm({ ...form, indicators: next });
                          }}
                          placeholder="Kelompok (opsional)"
                          className="sm:col-span-4 rounded-md border border-line bg-white px-2.5 py-1.5 text-xs"
                        />
                        <input
                          required
                          value={ind.description}
                          onChange={(e) => {
                            const next = [...form.indicators];
                            next[idx] = {
                              ...next[idx],
                              description: e.target.value,
                            };
                            setForm({ ...form, indicators: next });
                          }}
                          placeholder="Deskripsi perilaku/tindakan yang diamati..."
                          className="sm:col-span-8 rounded-md border border-line bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div className="flex items-center gap-0.5 pt-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveIndicator(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 text-muted hover:text-ink disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveIndicator(idx, 1)}
                          disabled={idx === form.indicators.length - 1}
                          className="p-1 text-muted hover:text-ink disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (form.indicators.length <= 1) return;
                            setForm({
                              ...form,
                              indicators: form.indicators.filter(
                                (_, i) => i !== idx
                              ),
                            });
                          }}
                          disabled={form.indicators.length <= 1}
                          className="p-1 text-muted hover:text-red-700 disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-line">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-lg border border-line px-4 py-2 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-brand-gradient text-white px-5 py-2 text-xs font-bold shadow-xs disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Tujuan Pembelajaran"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Pilih DUDI untuk Cetak TP PDF (Panduan 2026) */}
      {printModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-line max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-100 text-brand-800 flex items-center justify-center shrink-0">
                  <Printer className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-brand-950 leading-tight">
                    Cetak Tujuan Pembelajaran (TP) per DUDI
                  </h2>
                  <p className="text-[11px] text-muted mt-0.5">
                    Format resmi A4 dengan kop surat sekolah selaras Panduan PKL
                    SMK Revisi 2026 (Hal. 40, 49, 58–63 &amp; 90–99).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPrintModalOpen(false)}
                className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-slate-100"
                aria-label="Tutup modal cetak TP"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {teacherScopedDudis.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line bg-canvas p-6 text-center space-y-2">
                  <p className="text-xs font-semibold text-ink">
                    Belum ada mitra DUDI pada cakupan ini.
                  </p>
                  <p className="text-[11px] text-muted">
                    Tambahkan mitra DUDI terlebih dahulu di menu Mitra DUDI &amp;
                    PIN agar dapat mencetak lembar TP per DUDI.
                  </p>
                  <Link
                    href="/dashboard/dudi"
                    onClick={() => setPrintModalOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-gradient text-white px-3.5 py-1.5 text-xs font-bold mt-1"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Buka Mitra DUDI &amp; PIN
                  </Link>
                </div>
              ) : (
                <>
                  {/* Mode dokumen resmi */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-brand-950">
                      1. Pilih Format Dokumen Resmi (Panduan 2026)
                    </p>
                    <div className="grid sm:grid-cols-3 gap-2">
                      {(
                        [
                          {
                            id: "instrument",
                            title: "Instrumen DUDI (0/1)",
                            desc: "Ceklis observasi per TP DUDI + rumus + kriteria KKM & TTD (Hal. 58–60 / 90–93).",
                          },
                          {
                            id: "matrix",
                            title: "Matriks TP / ATP",
                            desc: "Tabel kesepakatan TP DUDI + Guru, bobot, daftar murid & observasi (Hal. 40 & 98).",
                          },
                          {
                            id: "bundle",
                            title: "Paket Lengkap",
                            desc: "Gabungan Matriks ATP + Instrumen 0/1 DUDI + Instrumen 0/1 Guru siap jilid.",
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPrintMode(opt.id)}
                          className={`rounded-xl border p-3 text-left transition-all ${
                            printMode === opt.id
                              ? "border-brand-900 bg-brand-50/75 ring-1 ring-brand-900/20"
                              : "border-line bg-white hover:border-sky-300"
                          }`}
                        >
                          <p className="text-xs font-extrabold text-brand-950">
                            {opt.title}
                          </p>
                          <p className="text-[10.5px] text-muted mt-0.5 leading-snug">
                            {opt.desc}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Pilih DUDI */}
                  <div className="space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <p className="text-xs font-bold text-brand-950">
                        2. Pilih Mitra DUDI ({visiblePrintDudis.length}/
                        {teacherScopedDudis.length})
                      </p>
                      {teacherScopedDudis.length > 3 && (
                        <div className="relative sm:w-64">
                          <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={printDudiSearch}
                            onChange={(e) => {
                              const nextQ = e.target.value;
                              setPrintDudiSearch(nextQ);
                              const q = nextQ.trim().toLowerCase();
                              const nextVis = teacherScopedDudis.filter((d) =>
                                !q
                                  ? true
                                  : [
                                      d.name,
                                      d.instructorName,
                                      d.concentration,
                                      d.teacher?.name ?? "",
                                    ]
                                      .join(" ")
                                      .toLowerCase()
                                      .includes(q)
                              );
                              if (
                                nextVis.length > 0 &&
                                !nextVis.some((d) => d.id === printDudiId)
                              ) {
                                setPrintDudiId(nextVis[0].id);
                              }
                            }}
                            placeholder="Cari nama DUDI / instruktur..."
                            className="w-full rounded-lg bg-white pl-8 pr-3 py-1 text-xs"
                          />
                        </div>
                      )}
                    </div>

                    {visiblePrintDudis.length === 0 ? (
                      <p className="text-xs text-muted rounded-xl border border-dashed border-line p-4 text-center">
                        Tidak ada DUDI yang cocok dengan pencarian &ldquo;
                        {printDudiSearch}&rdquo;.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {visiblePrintDudis.map((d) => {
                          const active = selectedPrintDudi?.id === d.id;
                          const { instCount, teachCount } = countDudiRubrics(d);
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => setPrintDudiId(d.id)}
                              className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                                active
                                  ? "border-brand-900 bg-brand-50/75 ring-1 ring-brand-900/20"
                                  : "border-line bg-white hover:border-sky-300"
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-brand-950 truncate">
                                  {d.name}
                                </p>
                                <p className="text-[11px] text-muted truncate">
                                  Instruktur: {d.instructorName}
                                  {d.concentration ? ` · ${d.concentration}` : ""}
                                  {isAdminScope && d.teacher
                                    ? ` · Pembimbing: ${d.teacher.name}`
                                    : ""}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px] tabular-nums">
                                <span
                                  className={`rounded-md border px-2 py-0.5 font-bold ${
                                    instCount === 0
                                      ? "bg-amber-50 border-amber-300 text-amber-900"
                                      : "bg-sky-50 border-sky-200 text-sky-900"
                                  }`}
                                >
                                  {instCount} TP DUDI
                                </span>
                                <span className="rounded-md border bg-emerald-50 border-emerald-200 text-emerald-900 px-2 py-0.5 font-bold">
                                  {teachCount} TP Guru
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {selectedPrintDudi &&
                    countDudiRubrics(selectedPrintDudi).instCount === 0 && (
                      <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span>
                          <strong>{selectedPrintDudi.name}</strong> belum punya TP
                          Instruktur DUDI. Muat template terlebih dahulu agar lembar
                          instrumen DUDI tidak kosong.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setPrintModalOpen(false);
                            setPresetDudiId(selectedPrintDudi.id);
                            const inferred = inferPresetIdForDudi(
                              selectedPrintDudi,
                              presets
                            );
                            const target = presets.find((p) => p.id === inferred);
                            if (target) {
                              setCategoryFilter(target.category);
                              setPresetSearch("");
                              setSelectedPresetId(target.id);
                              setSelectedCodes(
                                target.objectives.map((o) => o.code)
                              );
                            }
                            setModalError(null);
                            setPresetModalOpen(true);
                          }}
                          className="shrink-0 rounded-lg bg-amber-900 text-white px-2.5 py-1 text-[11px] font-bold hover:bg-amber-950"
                        >
                          Muat Template TP
                        </button>
                      </div>
                    )}
                </>
              )}
            </div>

            <div className="px-6 py-4 border-t border-line bg-canvas/60 flex items-center justify-between gap-3">
              <p className="text-[11px] text-muted truncate">
                {selectedPrintDudi ? (
                  <>
                    Kop surat dapat diatur di{" "}
                    <Link
                      href="/dashboard/settings"
                      onClick={() => setPrintModalOpen(false)}
                      className="underline font-semibold text-brand-900"
                    >
                      Pengaturan KKM
                    </Link>
                    .
                  </>
                ) : (
                  "Pilih DUDI terlebih dahulu."
                )}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPrintModalOpen(false)}
                  className="rounded-lg border border-line bg-white px-4 py-2 text-xs font-semibold text-ink"
                >
                  Batal
                </button>
                {selectedPrintDudi && (
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`/api/reports/dudi-rubric/${selectedPrintDudi.id}/export-word`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3.5 py-2 text-xs font-bold"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Unduh Word (.doc)
                    </a>
                    <Link
                      href={`/reports/dudi-rubric/${selectedPrintDudi.id}?mode=${printMode}`}
                      onClick={() => setPrintModalOpen(false)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-4 py-2 text-xs font-bold shadow-xs"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Buka &amp; Cetak PDF A4
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RubricsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-12 bg-white border border-line rounded-2xl w-1/2" />
          <div className="h-24 bg-white border border-line rounded-2xl" />
          <div className="h-24 bg-white border border-line rounded-2xl" />
        </div>
      }
    >
      <RubricsContent />
    </Suspense>
  );
}
