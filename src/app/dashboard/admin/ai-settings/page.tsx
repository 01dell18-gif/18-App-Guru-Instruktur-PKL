"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  Save,
  ShieldCheck,
  Terminal,
  Trash2,
  Zap,
} from "lucide-react";

interface GeminiModelOption {
  id: string;
  displayName: string;
  description?: string;
}

interface ConsoleEntry {
  time: string;
  level: "INFO" | "OK" | "ERR";
  text: string;
}

function nowTimeLabel() {
  return new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatDateTimeId(iso: string | null): string {
  if (!iso) return "Belum pernah";
  try {
    return new Date(iso).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function AdminAiSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [passwordConfigured, setPasswordConfigured] = useState(true);

  // Unlock gate state
  const [gatePassword, setGatePassword] = useState("");
  const [gateConfirm, setGateConfirm] = useState("");
  const [showGatePw, setShowGatePw] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  // Settings state
  const [hasKey, setHasKey] = useState(false);
  const [source, setSource] = useState<"DATABASE" | "ENV" | "NONE">("NONE");
  const [maskedKey, setMaskedKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [isEditingKey, setIsEditingKey] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [revealing, setRevealing] = useState(false);

  const [model, setModel] = useState("gemini-3-flash-preview");
  const [models, setModels] = useState<GeminiModelOption[]>([]);
  const [modelsDiscovered, setModelsDiscovered] = useState(false);
  const [discovering, setDiscovering] = useState(false);

  const [lastTestedAt, setLastTestedAt] = useState<string | null>(null);
  const [lastStatus, setLastStatus] = useState<"OK" | "ERROR" | "UNTESTED">(
    "UNTESTED"
  );
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [logs, setLogs] = useState<ConsoleEntry[]>([]);

  // Rotate gate password state
  const [pwOpen, setPwOpen] = useState(false);
  const [curMenuPw, setCurMenuPw] = useState("");
  const [newMenuPw, setNewMenuPw] = useState("");
  const [confMenuPw, setConfMenuPw] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const loadSettings = useCallback(async (withDiscover = false) => {
    if (withDiscover) setDiscovering(true);
    else setLoading(true);
    try {
      const qs = withDiscover ? "?discover=1" : "";
      const res = await fetch(`/api/admin/ai-settings${qs}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error ?? "Gagal memuat status pengaturan AI.",
        });
        return;
      }
      if (!data.unlocked) {
        setUnlocked(false);
        setPasswordConfigured(Boolean(data.passwordConfigured));
        return;
      }
      setUnlocked(true);
      setHasKey(Boolean(data.hasKey));
      setSource(data.source ?? "NONE");
      setMaskedKey(data.maskedKey ?? "");
      if (!withDiscover) {
        setKeyInput(data.maskedKey ?? "");
        setIsEditingKey(false);
        setRevealed(false);
      }
      setModel(data.model ?? "gemini-3-flash-preview");
      setModels(data.models ?? []);
      setModelsDiscovered(Boolean(data.modelsDiscovered));
      setLastTestedAt(data.lastTestedAt ?? null);
      setLastStatus(data.lastStatus ?? "UNTESTED");
      setLastMessage(data.lastMessage ?? null);
      setLastLatencyMs(data.lastLatencyMs ?? null);
      if (withDiscover) {
        if (data.modelsDiscovered) {
          setLogs((prev) => [
            ...prev,
            {
              time: nowTimeLabel(),
              level: "OK",
              text: `${data.models.length} model teks Gemini kompatibel terdeteksi.`,
            },
          ]);
        } else if (data.discoverError) {
          setLogs((prev) => [
            ...prev,
            {
              time: nowTimeLabel(),
              level: "ERR",
              text: `Gagal memuat daftar model: ${data.discoverError}`,
            },
          ]);
        }
      }
    } finally {
      setLoading(false);
      setDiscovering(false);
    }
  }, []);

  useEffect(() => {
    loadSettings(false);
  }, [loadSettings]);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setGateError(null);
    if (!passwordConfigured && gatePassword !== gateConfirm) {
      setGateError("Konfirmasi password kunci tidak cocok.");
      return;
    }
    setUnlocking(true);
    try {
      const res = await fetch("/api/admin/ai-settings/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: gatePassword,
          setupMode: !passwordConfigured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGateError(data.error ?? "Password salah.");
        return;
      }
      setGatePassword("");
      setGateConfirm("");
      await loadSettings(false);
      // Otomatis deteksi daftar model kompatibel secara ringan setelah terbuka
      loadSettings(true);
    } finally {
      setUnlocking(false);
    }
  }

  async function handleLock() {
    await fetch("/api/admin/ai-settings/unlock", { method: "DELETE" });
    setUnlocked(false);
    setKeyInput("");
    setMaskedKey("");
    setRevealed(false);
    setLogs([]);
    setFeedback(null);
  }

  async function handleToggleReveal() {
    if (revealed) {
      setRevealed(false);
      if (!isEditingKey) setKeyInput(maskedKey);
      return;
    }
    if (isEditingKey) {
      setRevealed(true);
      return;
    }
    setRevealing(true);
    try {
      const res = await fetch("/api/admin/ai-settings?reveal=1", {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.unlocked) {
        setKeyInput(data.rawKey ?? "");
        setRevealed(true);
      }
    } finally {
      setRevealing(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setFeedback(null);
    try {
      const payload: { apiKey?: string; model: string } = { model };
      if (isEditingKey && keyInput.trim() && !keyInput.includes("•")) {
        payload.apiKey = keyInput.trim();
      }
      const res = await fetch("/api/admin/ai-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error ?? "Gagal menyimpan pengaturan API Key AI.",
        });
        return;
      }
      setHasKey(Boolean(data.hasKey));
      setSource(data.source ?? "NONE");
      setMaskedKey(data.maskedKey ?? "");
      setKeyInput(data.maskedKey ?? "");
      setIsEditingKey(false);
      setRevealed(false);
      setLastStatus(data.lastStatus ?? "UNTESTED");
      setLastMessage(data.lastMessage ?? null);
      setFeedback({ type: "ok", text: data.message });
      setLogs((prev) => [
        ...prev,
        {
          time: nowTimeLabel(),
          level: "OK",
          text: `Disimpan ke database (AES-256-GCM). Model aktif: ${data.model}.`,
        },
      ]);
    } finally {
      setSaving(false);
    }
  }

  async function handleClearDbKey() {
    if (
      !window.confirm(
        "Hapus API Key Gemini yang tersimpan di database? Jika GEMINI_API_KEY ada di .env, sistem akan memakai .env; jika tidak, Generator Modul tetap berjalan dalam mode Template Lokal."
      )
    ) {
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/ai-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearKey: true }),
      });
      const data = await res.json();
      if (res.ok) {
        setHasKey(Boolean(data.hasKey));
        setSource(data.source ?? "NONE");
        setMaskedKey(data.maskedKey ?? "");
        setKeyInput(data.maskedKey ?? "");
        setIsEditingKey(false);
        setRevealed(false);
        setLastStatus("UNTESTED");
        setLastLatencyMs(null);
        setFeedback({ type: "ok", text: data.message });
        setLogs((prev) => [
          ...prev,
          { time: nowTimeLabel(), level: "INFO", text: "API key database dihapus." },
        ]);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleTestConnection() {
    setTesting(true);
    setFeedback(null);
    const hasCustomCandidate =
      isEditingKey && keyInput.trim().length > 0 && !keyInput.includes("•");
    setLogs([
      {
        time: nowTimeLabel(),
        level: "INFO",
        text: `Menguji koneksi ke Google Gemini API (model: ${model})...`,
      },
      {
        time: nowTimeLabel(),
        level: "INFO",
        text: hasCustomCandidate
          ? "Sumber uji: input API Key baru (belum disimpan)."
          : `Sumber uji: ${
              source === "DATABASE"
                ? "Kode API Database (terenkripsi)"
                : source === "ENV"
                  ? "GEMINI_API_KEY (.env)"
                  : "Belum ada key"
            }.`,
      },
    ]);
    try {
      const res = await fetch("/api/admin/ai-settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          ...(hasCustomCandidate ? { apiKey: keyInput.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (data.models?.length > 0) {
        setModels(data.models);
        setModelsDiscovered(Boolean(data.modelsDiscovered));
      }
      // Sinkronkan otomatis Model AI Generator agar 100% sesuai dengan Kode API yang diuji
      if (typeof data.model === "string" && data.model.trim()) {
        if (data.ok || data.autoSelectedModel) {
          setModel(data.model.trim());
        } else if (
          data.modelsDiscovered &&
          Array.isArray(data.models) &&
          data.models.length > 0 &&
          !data.models.some((m: GeminiModelOption) => m.id === model)
        ) {
          setModel(data.models[0].id);
        }
      }
      if (data.testedAt) setLastTestedAt(data.testedAt);
      if (typeof data.latencyMs === "number") setLastLatencyMs(data.latencyMs);

      if (res.ok && data.ok) {
        setLastStatus("OK");
        setLastMessage(`Terhubung ke ${data.model} (${data.latencyMs} ms)`);
        setLogs((prev) => [
          ...prev,
          ...(data.modelsDiscovered
            ? [
                {
                  time: nowTimeLabel(),
                  level: "INFO" as const,
                  text: `Deteksi otomatis: ${data.models.length} model teks kompatibel dari Kode API ini.`,
                },
              ]
            : []),
          ...(data.autoSelectedModel
            ? [
                {
                  time: nowTimeLabel(),
                  level: "OK" as const,
                  text:
                    data.autoSelectReason ||
                    `Model otomatis disesuaikan ke ${data.model} agar sesuai Kode API.`,
                },
              ]
            : []),
          ...(data.modelPersisted
            ? [
                {
                  time: nowTimeLabel(),
                  level: "INFO" as const,
                  text: `Model aktif (${data.model}) otomatis diperbarui di database.`,
                },
              ]
            : []),
          {
            time: nowTimeLabel(),
            level: "OK",
            text: `HTTP ${data.statusCode ?? 200} OK · Model: ${data.model} · Latensi ${data.latencyMs} ms.`,
          },
          {
            time: nowTimeLabel(),
            level: "OK",
            text: `Respons AI: "${data.replyPreview}"`,
          },
          ...(hasCustomCandidate
            ? [
                {
                  time: nowTimeLabel(),
                  level: "INFO" as const,
                  text: `Model telah disesuaikan ke ${data.model}. Klik 'Simpan Kode API' untuk menyimpan key & model ini secara permanen.`,
                },
              ]
            : []),
        ]);
      } else {
        setLastStatus("ERROR");
        setLastMessage(data.error ?? "Uji koneksi gagal.");
        setLogs((prev) => [
          ...prev,
          {
            time: nowTimeLabel(),
            level: "ERR",
            text: data.error ?? "Gagal terhubung ke server Google Gemini.",
          },
          {
            time: nowTimeLabel(),
            level: "INFO",
            text: "Tip: pastikan model dipilih masih aktif (mis. gemini-3-flash-preview / gemini-3.5-flash-lite) & API key valid.",
          },
        ]);
      }
    } catch {
      setLastStatus("ERROR");
      setLogs((prev) => [
        ...prev,
        {
          time: nowTimeLabel(),
          level: "ERR",
          text: "Koneksi ke server lokal gagal saat melakukan uji API.",
        },
      ]);
    } finally {
      setTesting(false);
    }
  }

  async function handleChangeMenuPassword(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (newMenuPw !== confMenuPw) {
      setFeedback({
        type: "err",
        text: "Konfirmasi password kunci menu baru tidak cocok.",
      });
      return;
    }
    setSavingPw(true);
    try {
      const res = await fetch("/api/admin/ai-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentMenuPassword: curMenuPw,
          newMenuPassword: newMenuPw,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error ?? "Gagal mengubah password kunci menu.",
        });
        return;
      }
      setCurMenuPw("");
      setNewMenuPw("");
      setConfMenuPw("");
      setPwOpen(false);
      setFeedback({
        type: "ok",
        text: "Password kunci menu API Key AI berhasil diperbarui.",
      });
    } finally {
      setSavingPw(false);
    }
  }

  if (loading) {
    return (
      <div className="h-64 rounded-2xl border border-line bg-white animate-pulse" />
    );
  }

  // PASSWORD GATE (ADMIN-ONLY SECONDARY LOCK)
  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto py-8">
        <div className="rounded-2xl border border-line card-glass overflow-hidden shadow-lg">
          <div className="h-1.5 w-full bg-accent-strip" />
          <div className="p-7 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-brand-gradient text-white flex items-center justify-center shrink-0 shadow-sm">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
                  Khusus Admin · Proteksi Ganda
                </p>
                <h1 className="text-lg font-extrabold text-brand-950 leading-tight">
                  {passwordConfigured
                    ? "Buka Menu API Key AI"
                    : "Tetapkan Password Menu AI"}
                </h1>
              </div>
            </div>

            <p className="text-xs text-muted leading-relaxed">
              {passwordConfigured
                ? "Masukkan password khusus untuk melihat, mengganti, dan menguji Google Gemini API Key. Akses otomatis terkunci kembali setelah 2 jam atau saat keluar sesi."
                : "Instalasi baru terdeteksi. Buat password khusus (minimal 6 karakter) untuk mengunci halaman pengaturan API Key AI."}
            </p>

            {gateError && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{gateError}</span>
              </div>
            )}

            <form onSubmit={handleUnlock} className="space-y-4">
              <div>
                <label
                  htmlFor="aiGatePw"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  {passwordConfigured
                    ? "Password Kunci Menu AI"
                    : "Password Kunci Baru (min. 6 karakter)"}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="aiGatePw"
                    type={showGatePw ? "text" : "password"}
                    required
                    autoFocus
                    minLength={passwordConfigured ? 1 : 6}
                    value={gatePassword}
                    onChange={(e) => setGatePassword(e.target.value)}
                    placeholder="Masukkan password menu..."
                    className="w-full rounded-xl bg-white pl-10 pr-10 py-2.5 text-sm text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => setShowGatePw((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-muted hover:text-brand-950 hover:bg-slate-100 transition-colors"
                    aria-label={
                      showGatePw ? "Sembunyikan password" : "Tampilkan password"
                    }
                    title={
                      showGatePw ? "Sembunyikan password" : "Tampilkan password"
                    }
                  >
                    {showGatePw ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {!passwordConfigured && (
                <div>
                  <label
                    htmlFor="aiGateConfirm"
                    className="block text-xs font-semibold text-ink mb-1.5"
                  >
                    Ulangi Password Kunci
                  </label>
                  <input
                    id="aiGateConfirm"
                    type="password"
                    required
                    minLength={6}
                    value={gateConfirm}
                    onChange={(e) => setGateConfirm(e.target.value)}
                    placeholder="Ulangi password baru..."
                    className="w-full rounded-xl bg-white px-3.5 py-2.5 text-sm text-ink"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={unlocking}
                className="w-full rounded-xl bg-brand-gradient text-white py-2.5 text-sm font-bold shadow-sm transition-all disabled:opacity-60"
              >
                {unlocking
                  ? "Memverifikasi..."
                  : passwordConfigured
                    ? "Buka Pengaturan API Key AI"
                    : "Simpan Password & Buka"}
              </button>
            </form>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-700" />
              <span>API Key dienkripsi AES-256-GCM &amp; tidak ikut ke GitHub</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const statusBadge =
    lastStatus === "OK"
      ? {
          cls: "bg-emerald-50 text-emerald-800 border-emerald-200",
          label: "Status: Terhubung",
        }
      : lastStatus === "ERROR"
        ? {
            cls: "bg-red-50 text-red-800 border-red-200",
            label: "Status: Gagal",
          }
        : {
            cls: "bg-slate-100 text-slate-700 border-slate-200",
            label: "Status: Belum Diuji",
          };

  const sourceLabel =
    source === "DATABASE"
      ? "Kode API Database"
      : source === "ENV"
        ? "File .env (GEMINI_API_KEY)"
        : "Belum disetel";

  const modelOptions = models.some((m) => m.id === model)
    ? models
    : [{ id: model, displayName: model }, ...models];

  return (
    <div className="space-y-6">
      {/* Top Header (selaras referensi screenshot + tema Biru-Hijau-Putih) */}
      <div className="rounded-2xl border border-line card-glass p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-sky-50 border border-sky-200 text-sky-800 px-2.5 py-0.5 text-[11px] font-bold">
              Integrasi AI &amp; Database
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusBadge.cls}`}
            >
              {statusBadge.label}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-brand-950">
            Pengaturan Kode API AI Generator
          </h1>
          <p className="text-xs text-muted max-w-2xl">
            Simpan <strong>Kode API AI (Google Gemini API Key)</strong> dan
            pilihan model AI secara terenkripsi (AES-256-GCM) ke database lokal.
            Klik <strong>Test Koneksi AI</strong> untuk memastikan kode siap
            dipakai pada menu <strong>Generator Modul</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleLock}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white hover:bg-slate-50 text-muted hover:text-ink px-3 py-2.5 text-xs font-semibold transition-colors"
            title="Kunci kembali menu API Key AI"
          >
            <Lock className="w-3.5 h-3.5" />
            Kunci
          </button>
          <button
            type="button"
            disabled={testing || (!hasKey && !keyInput.trim())}
            onClick={handleTestConnection}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-4 py-2.5 text-xs font-bold transition-colors disabled:opacity-50"
          >
            <Zap className={`w-3.5 h-3.5 ${testing ? "animate-pulse" : ""}`} />
            {testing ? "Menguji..." : "Test Koneksi AI"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-4 py-2.5 text-xs font-bold shadow-sm transition-all disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Menyimpan..." : "Simpan Kode API"}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center gap-2 ${
            feedback.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 2-Column Main Area: Config Form + Dark Test Console */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Left White Config Card */}
        <section className="lg:col-span-7 rounded-2xl border border-line card-glass p-6 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="geminiKeyInput"
                  className="text-xs font-bold text-brand-950"
                >
                  Kode API AI (Google Gemini API Key)
                </label>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:text-sky-900 hover:underline"
                >
                  Dapatkan API Key Gratis
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="geminiKeyInput"
                  type={revealed ? "text" : "password"}
                  value={keyInput}
                  onFocus={() => {
                    if (!isEditingKey && !revealed && keyInput.includes("•")) {
                      setKeyInput("");
                      setIsEditingKey(true);
                    }
                  }}
                  onBlur={() => {
                    if (isEditingKey && !keyInput.trim() && hasKey && maskedKey) {
                      setKeyInput(maskedKey);
                      setIsEditingKey(false);
                    }
                  }}
                  onChange={(e) => {
                    setKeyInput(e.target.value);
                    setIsEditingKey(true);
                  }}
                  placeholder="Tempel Google Gemini API Key baru di sini..."
                  className="flex-1 min-w-0 rounded-xl bg-white px-3.5 py-2.5 text-xs font-mono text-ink"
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  type="button"
                  disabled={revealing || (!hasKey && !keyInput)}
                  onClick={handleToggleReveal}
                  className="inline-flex items-center gap-1 rounded-xl border border-line bg-slate-50 hover:bg-slate-100 text-ink px-3 py-2.5 text-xs font-semibold shrink-0 disabled:opacity-50"
                >
                  {revealed ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      Sembunyikan
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      {revealing ? "..." : "Tampilkan"}
                    </>
                  )}
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5">
                <p className="text-[11px] text-muted">
                  * Disimpan terenkripsi di tabel{" "}
                  <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-[10px]">
                    SystemSetting
                  </code>
                  . Jika kosong, otomatis memakai{" "}
                  <code className="font-mono text-[10px]">GEMINI_API_KEY</code>{" "}
                  dari <code className="font-mono text-[10px]">.env</code>.
                </p>
                {source === "DATABASE" && (
                  <button
                    type="button"
                    onClick={handleClearDbKey}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 hover:underline"
                  >
                    <Trash2 className="w-3 h-3" />
                    Hapus Key DB
                  </button>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="geminiModelSelect"
                    className="text-xs font-bold text-brand-950"
                  >
                    Model AI Generator
                  </label>
                  <button
                    type="button"
                    disabled={discovering || !hasKey}
                    onClick={() => loadSettings(true)}
                    className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-brand-800 hover:underline disabled:opacity-40"
                    title="Muat ulang daftar model kompatibel dari server Gemini"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${discovering ? "animate-spin" : ""}`}
                    />
                    Muat Ulang
                  </button>
                </div>
                <select
                  id="geminiModelSelect"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full rounded-xl bg-white px-3 py-2.5 text-xs font-semibold text-ink"
                >
                  {modelOptions.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.displayName} ({m.id})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] mt-1.5 font-medium text-emerald-700">
                  {modelsDiscovered
                    ? `✓ ${models.length} model kompatibel terdeteksi. Aktif: ${model}`
                    : `Daftar standar (${modelOptions.length} model). Aktif: ${model}`}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-950 mb-1.5">
                  Penyedia Layanan AI
                </label>
                <div className="rounded-xl border border-line bg-slate-50 px-3 py-2.5 text-xs font-medium text-muted">
                  Google Gemini API (Generative Language)
                </div>
                <p className="text-[11px] text-muted mt-1.5">
                  Endpoint:{" "}
                  <code className="font-mono text-[10px]">
                    generativelanguage.googleapis.com/v1beta
                  </code>
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-sky-200/80 bg-sky-50/60 px-3.5 py-2.5 text-[11px] text-brand-950">
            <strong>Perlindungan GitHub:</strong> API key tidak pernah ditulis ke
            file kode maupun di-push ke GitHub. Seluruh panggilan AI diproses di
            server sehingga guru &amp; instruktur DUDI tidak pernah melihat kode
            API Anda.
          </div>
        </section>

        {/* Right Dark Console Card */}
        <section className="lg:col-span-5 rounded-2xl bg-[#0b1220] text-slate-100 border border-slate-800 shadow-lg p-5 flex flex-col justify-between min-h-[260px]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-[11px] font-mono font-bold tracking-wider text-sky-300 uppercase">
                Konsol Uji Koneksi (Test API AI)
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {lastLatencyMs !== null ? `${lastLatencyMs} ms` : "-- ms"}
            </span>
          </div>

          <div className="flex-1 py-4 font-mono text-[11.5px] leading-relaxed overflow-y-auto max-h-56 space-y-1.5">
            {logs.length === 0 ? (
              <div className="space-y-2 text-slate-300">
                <p>
                  Klik tombol{" "}
                  <span className="text-sky-300 font-semibold">
                    &ldquo;Test Koneksi AI&rdquo;
                  </span>{" "}
                  di atas untuk menguji apakah Kode API sudah terpasang,
                  terhubung ke server Google Gemini, dan siap digunakan pada{" "}
                  <span className="text-emerald-300">Generator Modul</span>.
                </p>
                {lastMessage && (
                  <p
                    className={`text-[11px] pt-2 border-t border-slate-800/80 ${
                      lastStatus === "OK"
                        ? "text-emerald-400"
                        : lastStatus === "ERROR"
                          ? "text-rose-400"
                          : "text-slate-400"
                    }`}
                  >
                    Catatan terakhir: {lastMessage}
                  </p>
                )}
              </div>
            ) : (
              logs.map((entry, idx) => (
                <p
                  key={idx}
                  className={
                    entry.level === "OK"
                      ? "text-emerald-400"
                      : entry.level === "ERR"
                        ? "text-rose-400"
                        : "text-slate-300"
                  }
                >
                  <span className="text-slate-500 mr-1.5">[{entry.time}]</span>
                  {entry.text}
                </p>
              ))
            )}
          </div>

          <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
            <span className="text-slate-400">
              Terakhir diuji: {formatDateTimeId(lastTestedAt)}
            </span>
            <span
              className={
                source === "NONE" ? "text-amber-400" : "text-emerald-400"
              }
            >
              Sumber: {sourceLabel}
            </span>
          </div>
        </section>
      </div>

      {/* Collapsible Rotate Secondary Menu Password */}
      <section className="rounded-2xl border border-line card-glass p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-brand-700" />
            <div>
              <h2 className="text-xs font-extrabold text-brand-950">
                Ubah Password Kunci Menu API Key AI
              </h2>
              <p className="text-[11px] text-muted">
                Terpisah dari password login Admin; disimpan sebagai hash bcrypt.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPwOpen((v) => !v)}
            className="rounded-lg border border-line bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-ink"
          >
            {pwOpen ? "Tutup" : "Ganti Password Menu"}
          </button>
        </div>

        {pwOpen && (
          <form
            onSubmit={handleChangeMenuPassword}
            className="pt-3 border-t border-line grid sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label className="block text-[11px] font-semibold mb-1">
                Password Menu Saat Ini
              </label>
              <input
                type="password"
                required
                value={curMenuPw}
                onChange={(e) => setCurMenuPw(e.target.value)}
                className="w-full rounded-lg bg-white px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">
                Password Menu Baru (min. 6)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newMenuPw}
                onChange={(e) => setNewMenuPw(e.target.value)}
                className="w-full rounded-lg bg-white px-3 py-2 text-xs"
              />
            </div>
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-[11px] font-semibold mb-1">
                  Ulangi Password Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confMenuPw}
                  onChange={(e) => setConfMenuPw(e.target.value)}
                  className="w-full rounded-lg bg-white px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={savingPw}
                className="rounded-lg bg-brand-gradient text-white px-3.5 py-2 text-xs font-bold shrink-0 disabled:opacity-60"
              >
                {savingPw ? "..." : "Simpan"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
