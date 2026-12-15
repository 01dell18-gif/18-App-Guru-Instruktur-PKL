"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  GraduationCap,
  Info,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Menu,
  MessageSquareText,
  Plus,
  Printer,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  UserCheck,
  X,
} from "lucide-react";
import { RoleGuidePanel } from "@/components/RoleGuidePanel";
import { BrandLogo } from "@/components/BrandImages";
import { SignaturePadField } from "@/components/SignaturePadField";
import {
  MobileBottomNav,
  MobileMorphSheet,
} from "@/components/MobileBottomNav";
import { formatDateId, formatDateShortId, toIsoDateInput } from "@/lib/format";
import { formatScoreDisplay } from "@/lib/scoring";

interface StudentMePayload {
  school: {
    name: string;
    address: string;
    logoUrl: string;
    academicYear: string;
    cityName: string;
  };
  student: {
    id: string;
    nis: string;
    name: string;
    className: string;
    concentration: string;
    programKeahlian: string;
    phone?: string;
    email?: string;
    avatarUrl?: string;
    signatureUrl?: string;
  };
  teacher: {
    name: string;
    nip: string;
  };
  kkm: number;
  roundingMode: "ONE_DECIMAL" | "INTEGER";
  isFinalized: boolean;
  canShowScores: boolean;
  finalScore: number | null;
  finalPredicate: string | null;
  progress: {
    instructorAssessed: number;
    instructorTotal: number;
    teacherAssessed: number;
    teacherTotal: number;
    overallAssessed: number;
    overallTotal: number;
    overallPercent: number;
  };
  placements: Array<{
    id: string;
    dudiId: string;
    dudiName: string;
    dudiAddress: string;
    instructorName: string;
    jobTitle: string;
    startDate: string;
    endDate: string;
    rotationOrder: number;
    status: string;
  }>;
  rows: Array<{
    rowKey: string;
    learningObjectiveId: string;
    title: string;
    assessorRole: "INSTRUCTOR" | "TEACHER";
    dudiName: string | null;
    rotationOrder: number | null;
    indicatorCount: number;
    tasksCount: number;
    averageScore: number | null;
    predicate: string | null;
    finalDescription: string;
  }>;
  attendance: {
    sickDays: number;
    permitDays: number;
    absentDays: number;
    teacherFinalNote: string;
    instructorFinalNote: string;
  };
  modules: Array<{
    id: string;
    title: string;
    dudiName: string;
    concentration: string;
    duration: string;
    updatedAt: string;
    content: {
      posisiKerja?: string;
      kesiapanMurid?: string;
      karakteristikMateri?: string;
      deskripsiPelaksanaan?: string;
      jobSheet?: {
        namaPekerjaan: string;
        estimasiDurasi: string;
        ketentuanK3lh: string[];
        langkahKerja: Array<{ title: string; instruction: string }>;
      };
      asesmenMandiri: Array<{ category?: string; statement: string }>;
      jurnalRefleksi: string[];
      rencanaEnamBulan?: Array<{
        bulanKe: string;
        fokusTahap: string;
        keterkaitanTp?: string;
        kegiatanUtama: string;
        targetBukti?: string;
      }>;
    } | null;
  }>;
  logbooks: Array<{
    id: string;
    activityDate: string;
    title: string;
    description: string;
    reflection: string | null;
  }>;
  submissions: Array<{
    id: string;
    taskType: "JOB_SHEET" | "SELF_ASSESSMENT" | "REFLECTION" | "PORTFOLIO_BUSINESS";
    learningObjectiveId: string | null;
    learningObjectiveTitle: string | null;
    learningObjectiveRole: "INSTRUCTOR" | "TEACHER" | null;
    taskNumber: number;
    title: string;
    workDate: string;
    payload: Record<string, unknown>;
    evidenceUrl: string | null;
    hasAttachment?: boolean;
    attachmentName?: string;
    attachmentMime?: string;
    attachmentPreviewData?: string;
    status: "SUBMITTED" | "REVIEWED";
    reviewerNote: string | null;
    updatedAt: string;
  }>;
  defaultSelfAssessment: Array<{ category?: string; statement: string }>;
  defaultReflectionQuestions: string[];
}

const ALLOWED_EVIDENCE_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

type TaskDeliverableType =
  | "SELF_ASSESSMENT"
  | "JOB_SHEET"
  | "REFLECTION"
  | "PORTFOLIO_BUSINESS";

const TASK_SEQUENCE: Array<{
  id: TaskDeliverableType;
  step: number;
  label: string;
  phase: string;
  badge: string;
}> = [
  {
    id: "SELF_ASSESSMENT",
    step: 1,
    label: "1. Asesmen Mandiri (B/S)",
    phase: "Tahap Memahami",
    badge: "Kerjakan Pertama",
  },
  {
    id: "JOB_SHEET",
    step: 2,
    label: "2. Job Sheet (TP DUDI)",
    phase: "Tahap Mengaplikasi",
    badge: "Praktik Kerja",
  },
  {
    id: "REFLECTION",
    step: 3,
    label: "3. Jurnal Refleksi",
    phase: "Tahap Merefleksi",
    badge: "Evaluasi Berkala",
  },
  {
    id: "PORTFOLIO_BUSINESS",
    step: 4,
    label: "4. Alur Bisnis & Wirausaha (TP 3–4)",
    phase: "Tahap Akhir",
    badge: "Laporan & Portofolio",
  },
];

const TASK_EVIDENCE_GUIDE: Record<
  TaskDeliverableType,
  {
    title: string;
    whatToAttach: string;
    uploadHint: string;
    linkHint: string;
    requiredNote: string;
  }
> = {
  SELF_ASSESSMENT: {
    title: "Bukti Orientasi & Asesmen Mandiri (Tahap Memahami)",
    whatToAttach:
      "Foto dokumentasi orientasi / briefing K3LH & POS bersama Instruktur DUDI, atau scan/foto tata tertib kerja awal (atau tautan folder orientasi).",
    uploadHint:
      "Unggah foto kegiatan orientasi/briefing K3LH atau scan catatan POS awal (JPG/PNG/PDF).",
    linkHint:
      "Tempel tautan Google Drive berisi catatan orientasi/POS awal dari tempat PKL.",
    requiredNote: "Opsional (disarankan sebagai dokumentasi orientasi hari pertama).",
  },
  JOB_SHEET: {
    title: "Bukti Hasil Praktik & Job Sheet (Tahap Mengaplikasi)",
    whatToAttach:
      "Foto proses/hasil karya produk nyata sesuai proyek Job Sheet (desain, perakitan, servis, foto cetak, atau screenshot software), atau tautan file kerja asli (Google Drive/Behance/GitHub). Patuhi aturan kerahasiaan/NDA DUDI.",
    uploadHint:
      "Unggah foto hasil karya/proses kerja atau berkas laporan teknis PDF/Word (foto otomatis masuk halaman Lampiran baru di PDF & Word).",
    linkHint:
      "Tempel tautan Google Drive / portofolio file proyek asli (Final Artwork, video, kode program, atau folder kerja).",
    requiredNote: "Sangat disarankan menyertakan bukti karya untuk verifikasi Guru & DUDI.",
  },
  REFLECTION: {
    title: "Bukti Asistensi / Revisi & Jurnal Refleksi (Tahap Merefleksi)",
    whatToAttach:
      "Foto diskusi review/umpan balik bersama Instruktur DUDI atau Guru Pembimbing, foto catatan revisi pekerjaan, atau dokumen refleksi PDF/Word.",
    uploadHint:
      "Unggah foto kegiatan review/asistensi di DUDI atau foto catatan perbaikan (JPG/PNG/PDF/Word).",
    linkHint:
      "Tempel tautan Google Drive catatan evaluasi berkala atau log revisi hasil diskusi dengan instruktur.",
    requiredNote: "Opsional apabila uraian refleksi pada jawaban sudah lengkap.",
  },
  PORTFOLIO_BUSINESS: {
    title: "Bukti Alur Bisnis, Portofolio & Wirausaha (Tahap Akhir TP 3–4)",
    whatToAttach:
      "Foto/diagram alur kerja (workflow) layanan di DUDI, kolase karya terbaik selama PKL, atau berkas PDF/Word salindia presentasi laporan akhir & rancangan ide usaha mandiri.",
    uploadHint:
      "Unggah foto bagan alur kerja DUDI, kolase portofolio terbaik, atau berkas presentasi PDF/Word.",
    linkHint:
      "Tempel tautan Canva / Google Slides presentasi PKL, katalog portofolio daring, atau folder karya akhir.",
    requiredNote: "Disarankan untuk bahan penilaian TP 3 & TP 4 serta ujian/presentasi akhir PKL.",
  },
};

async function readTaskAttachmentFile(
  file: File
): Promise<{ dataUri: string; name: string; mime: string }> {
  const mime = file.type.toLowerCase();
  const isDocExt = /\.(pdf|doc|docx|png|jpe?g|webp|gif)$/i.test(file.name);
  if (!ALLOWED_EVIDENCE_MIME.has(mime) && !isDocExt) {
    throw new Error(
      "Format tidak didukung. Pilih foto (JPG/PNG/WEBP/GIF), PDF, atau Word (.doc/.docx)."
    );
  }
  if (mime === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
    throw new Error("File SVG tidak diizinkan demi keamanan.");
  }

  // Compress large camera photos cleanly on client canvas
  if (
    mime === "image/jpeg" ||
    mime === "image/jpg" ||
    mime === "image/png" ||
    mime === "image/webp"
  ) {
    const rawUrl = await new Promise<string>((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () =>
        typeof fr.result === "string"
          ? resolve(fr.result)
          : reject(new Error("Gagal membaca gambar."));
      fr.onerror = () => reject(new Error("Gagal membaca file gambar."));
      fr.readAsDataURL(file);
    });

    if (file.size <= 350_000) {
      return { dataUri: rawUrl, name: file.name, mime };
    }

    const compressed = await new Promise<string>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 1280;
        const scale =
          Math.max(img.width, img.height) > maxSide
            ? maxSide / Math.max(img.width, img.height)
            : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => reject(new Error("Gagal memproses foto bukti."));
      img.src = rawUrl;
    });
    return {
      dataUri: compressed,
      name: file.name,
      mime: "image/jpeg",
    };
  }

  if (file.size > 2_000_000) {
    throw new Error("Ukuran file non-gambar maksimal 2 MB.");
  }
  const dataUri = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () =>
      typeof fr.result === "string"
        ? resolve(fr.result)
        : reject(new Error("Gagal membaca berkas."));
    fr.onerror = () => reject(new Error("Gagal membaca berkas."));
    fr.readAsDataURL(file);
  });
  return { dataUri, name: file.name, mime: mime || "application/pdf" };
}

export default function StudentPortalPage() {
  const [checking, setChecking] = useState(true);
  const [me, setMe] = useState<StudentMePayload | null>(null);

  const [nis, setNis] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submittingLogin, setSubmittingLogin] = useState(false);

  const [tab, setTab] = useState<
    "overview" | "scores" | "modules" | "tasks" | "logbook" | "profile"
  >("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [taskSubTab, setTaskSubTab] =
    useState<TaskDeliverableType>("SELF_ASSESSMENT");
  const [evidenceMode, setEvidenceMode] = useState<"upload" | "link">("upload");
  const [savingTask, setSavingTask] = useState(false);
  const [taskFeedback, setTaskFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  const [evidenceAttachment, setEvidenceAttachment] = useState<{
    data: string;
    name: string;
    mime: string;
  }>({ data: "", name: "", mime: "" });
  const [saEvidenceUrl, setSaEvidenceUrl] = useState("");
  const [reflEvidenceUrl, setReflEvidenceUrl] = useState("");
  const [showCurrentProfilePin, setShowCurrentProfilePin] = useState(false);
  const [showNewProfilePin, setShowNewProfilePin] = useState(false);

  const [profileForm, setProfileForm] = useState({
    phone: "",
    email: "",
    avatarUrl: "",
    signatureUrl: "",
    currentPin: "",
    newPin: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  const [jobForm, setJobForm] = useState({
    learningObjectiveId: "",
    taskNumber: 1,
    title: "",
    workDate: toIsoDateInput(new Date()),
    briefSummary: "",
    toolsUsed: "",
    k3lhText: "",
    workStepsResult: "",
    challengesAndSolution: "",
    evidenceUrl: "",
  });

  const [saTitle, setSaTitle] = useState("Asesmen Mandiri Awal / Kesiapan PKL");
  const [saDate, setSaDate] = useState(toIsoDateInput(new Date()));
  const [saItems, setSaItems] = useState<
    Array<{ category?: string; statement: string; answer: "BENAR" | "SALAH" }>
  >([]);

  const [reflTitle, setReflTitle] = useState("Jurnal Refleksi Berkala PKL");
  const [reflDate, setReflDate] = useState(toIsoDateInput(new Date()));
  const [reflAnswers, setReflAnswers] = useState<
    Array<{ question: string; answer: string }>
  >([]);

  const [bizForm, setBizForm] = useState({
    learningObjectiveId: "",
    title: "Observasi Alur Bisnis, SOP & Peluang Wirausaha",
    workDate: toIsoDateInput(new Date()),
    businessFlowObservation: "",
    teamAndSopNotes: "",
    portfolioSummary: "",
    entrepreneurshipIdea: "",
    evidenceUrl: "",
  });

  const [logForm, setLogForm] = useState({
    activityDate: toIsoDateInput(new Date()),
    title: "",
    description: "",
    reflection: "",
  });
  const [savingLog, setSavingLog] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  const loadSession = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/student-portal/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as StudentMePayload;
        setMe(data);
        setProfileForm((prev) => ({
          ...prev,
          phone: data.student.phone ?? "",
          email: data.student.email ?? "",
          avatarUrl: data.student.avatarUrl ?? "",
          signatureUrl: data.student.signatureUrl ?? "",
        }));

        const modSa = data.modules?.[0]?.content?.asesmenMandiri;
        const baseSa =
          modSa && modSa.length > 0 ? modSa : data.defaultSelfAssessment ?? [];
        setSaItems((prev) =>
          prev.length > 0
            ? prev
            : baseSa.map((item) => ({
                category: item.category ?? "",
                statement: item.statement,
                answer: "BENAR",
              }))
        );

        const modRefl = data.modules?.[0]?.content?.jurnalRefleksi;
        const baseRefl =
          modRefl && modRefl.length > 0
            ? modRefl
            : data.defaultReflectionQuestions ?? [];
        setReflAnswers((prev) =>
          prev.length > 0
            ? prev
            : baseRefl.map((q) => ({ question: q, answer: "" }))
        );

        const firstDudiTp = data.rows.find(
          (r) => r.assessorRole === "INSTRUCTOR"
        );
        if (firstDudiTp) {
          setJobForm((prev) =>
            prev.learningObjectiveId
              ? prev
              : { ...prev, learningObjectiveId: firstDudiTp.learningObjectiveId }
          );
        }
        const firstTeacherTp = data.rows.find(
          (r) => r.assessorRole === "TEACHER"
        );
        if (firstTeacherTp) {
          setBizForm((prev) =>
            prev.learningObjectiveId
              ? prev
              : { ...prev, learningObjectiveId: firstTeacherTp.learningObjectiveId }
          );
        }
      } else {
        setMe(null);
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setSubmittingLogin(true);
    try {
      const res = await fetch("/api/student-portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nis: nis.trim(), pin: pin.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error ?? "Gagal masuk Portal Murid.");
        return;
      }
      setPin("");
      await loadSession();
    } finally {
      setSubmittingLogin(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/student-portal/logout", { method: "POST" });
    setMe(null);
    setSaItems([]);
    setReflAnswers([]);
    setEvidenceAttachment({ data: "", name: "", mime: "" });
    setProfileForm({
      phone: "",
      email: "",
      avatarUrl: "",
      signatureUrl: "",
      currentPin: "",
      newPin: "",
    });
  }

  async function handleAddLogbook(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSavingLog(true);
    try {
      const res = await fetch("/api/student-portal/logbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activityDate: logForm.activityDate,
          title: logForm.title,
          description: logForm.description,
          reflection: logForm.reflection,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          msg: data.error ?? "Gagal menambahkan entri jurnal.",
        });
        return;
      }
      setLogForm((prev) => ({
        ...prev,
        title: "",
        description: "",
        reflection: "",
      }));
      setFeedback({
        type: "ok",
        msg: "Jurnal kegiatan harian berhasil disimpan dan langsung terlihat oleh Guru Pembimbing.",
      });
      await loadSession();
    } finally {
      setSavingLog(false);
    }
  }

  async function handleDeleteLogbook(id: string) {
    const res = await fetch(`/api/student-portal/logbook/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadSession();
    }
  }

  async function submitTaskDeliverable(bodyPayload: Record<string, unknown>, successMsg: string, onReset?: () => void) {
    setTaskFeedback(null);
    setSavingTask(true);
    try {
      const res = await fetch("/api/student-portal/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (!res.ok) {
        setTaskFeedback({
          type: "err",
          msg: data.error ?? "Gagal menyimpan tugas.",
        });
        return;
      }
      if (onReset) onReset();
      setEvidenceAttachment({ data: "", name: "", mime: "" });
      setTaskFeedback({ type: "ok", msg: successMsg });
      await loadSession();
    } finally {
      setSavingTask(false);
    }
  }

  async function handleSubmitJobSheet(e: React.FormEvent) {
    e.preventDefault();
    const k3lhList = jobForm.k3lhText
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    await submitTaskDeliverable(
      {
        taskType: "JOB_SHEET",
        learningObjectiveId: jobForm.learningObjectiveId || null,
        taskNumber: jobForm.taskNumber,
        title: jobForm.title,
        workDate: jobForm.workDate,
        evidenceUrl: evidenceMode === "link" ? jobForm.evidenceUrl : "",
        attachmentData: evidenceMode === "upload" ? evidenceAttachment.data : "",
        attachmentName: evidenceMode === "upload" ? evidenceAttachment.name : "",
        payload: {
          briefSummary: jobForm.briefSummary,
          toolsUsed: jobForm.toolsUsed,
          k3lhChecklist: k3lhList,
          workStepsResult: jobForm.workStepsResult,
          challengesAndSolution: jobForm.challengesAndSolution,
        },
      },
      "Lembar Kerja / Job Sheet berhasil dikirim dan tertaut ke TP DUDI.",
      () =>
        setJobForm((prev) => ({
          ...prev,
          title: "",
          briefSummary: "",
          toolsUsed: "",
          k3lhText: "",
          workStepsResult: "",
          challengesAndSolution: "",
          evidenceUrl: "",
        }))
    );
  }

  async function handleSubmitSelfAssessment(e: React.FormEvent) {
    e.preventDefault();
    const moduleTitle =
      me?.modules?.[0]?.title ?? "Asesmen Mandiri PKL";
    await submitTaskDeliverable(
      {
        taskType: "SELF_ASSESSMENT",
        taskNumber: 1,
        title: saTitle,
        workDate: saDate,
        evidenceUrl: evidenceMode === "link" ? saEvidenceUrl : "",
        attachmentData: evidenceMode === "upload" ? evidenceAttachment.data : "",
        attachmentName: evidenceMode === "upload" ? evidenceAttachment.name : "",
        payload: {
          moduleTitle,
          items: saItems,
        },
      },
      "Asesmen Mandiri (Benar/Salah) berhasil dikirim ke Guru Pembimbing.",
      () => setSaEvidenceUrl("")
    );
  }

  async function handleSubmitReflection(e: React.FormEvent) {
    e.preventDefault();
    const moduleTitle =
      me?.modules?.[0]?.title ?? "Jurnal Refleksi PKL";
    await submitTaskDeliverable(
      {
        taskType: "REFLECTION",
        taskNumber: 1,
        title: reflTitle,
        workDate: reflDate,
        evidenceUrl: evidenceMode === "link" ? reflEvidenceUrl : "",
        attachmentData: evidenceMode === "upload" ? evidenceAttachment.data : "",
        attachmentName: evidenceMode === "upload" ? evidenceAttachment.name : "",
        payload: {
          moduleTitle,
          answers: reflAnswers,
        },
      },
      "Jurnal Refleksi Berkala berhasil dikirim.",
      () => {
        setReflAnswers((prev) => prev.map((x) => ({ ...x, answer: "" })));
        setReflEvidenceUrl("");
      }
    );
  }

  async function handleSubmitBizPortfolio(e: React.FormEvent) {
    e.preventDefault();
    await submitTaskDeliverable(
      {
        taskType: "PORTFOLIO_BUSINESS",
        learningObjectiveId: bizForm.learningObjectiveId || null,
        taskNumber: 1,
        title: bizForm.title,
        workDate: bizForm.workDate,
        evidenceUrl: evidenceMode === "link" ? bizForm.evidenceUrl : "",
        attachmentData: evidenceMode === "upload" ? evidenceAttachment.data : "",
        attachmentName: evidenceMode === "upload" ? evidenceAttachment.name : "",
        payload: {
          businessFlowObservation: bizForm.businessFlowObservation,
          teamAndSopNotes: bizForm.teamAndSopNotes,
          portfolioSummary: bizForm.portfolioSummary,
          entrepreneurshipIdea: bizForm.entrepreneurshipIdea,
        },
      },
      "Laporan Observasi Alur Bisnis & Kewirausahaan berhasil dikirim.",
      () =>
        setBizForm((prev) => ({
          ...prev,
          businessFlowObservation: "",
          teamAndSopNotes: "",
          portfolioSummary: "",
          entrepreneurshipIdea: "",
          evidenceUrl: "",
        }))
    );
  }

  async function handleDeleteSubmission(subId: string) {
    const res = await fetch(`/api/student-portal/submissions/${subId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadSession();
    } else {
      const d = await res.json().catch(() => ({}));
      setTaskFeedback({
        type: "err",
        msg: d.error ?? "Gagal menghapus kiriman tugas.",
      });
    }
  }

  async function handleSaveStudentProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileFeedback(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/student-portal/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: profileForm.phone,
          email: profileForm.email,
          avatarUrl: profileForm.avatarUrl || null,
          signatureUrl: profileForm.signatureUrl || null,
          ...(profileForm.newPin.trim()
            ? {
                currentPin: profileForm.currentPin,
                newPin: profileForm.newPin.trim(),
              }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileFeedback({
          type: "err",
          msg: data.error ?? "Gagal menyimpan profil murid.",
        });
        return;
      }
      setProfileForm((prev) => ({
        ...prev,
        currentPin: "",
        newPin: "",
      }));
      setProfileFeedback({
        type: "ok",
        msg: data.message ?? "Profil & TTD elektronik berhasil disimpan.",
      });
      await loadSession();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePickEvidenceFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setTaskFeedback(null);
    try {
      const parsed = await readTaskAttachmentFile(file);
      setEvidenceAttachment({
        data: parsed.dataUri,
        name: parsed.name,
        mime: parsed.mime,
      });
    } catch (err) {
      setTaskFeedback({
        type: "err",
        msg: err instanceof Error ? err.message : "Gagal membaca berkas bukti.",
      });
    }
  }

  async function handlePickStudentAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setProfileFeedback(null);
    try {
      const parsed = await readTaskAttachmentFile(file);
      if (!parsed.mime.startsWith("image/")) {
        setProfileFeedback({
          type: "err",
          msg: "Foto profil harus berupa gambar JPG/PNG/WebP/GIF.",
        });
        return;
      }
      setProfileForm((prev) => ({ ...prev, avatarUrl: parsed.dataUri }));
    } catch (err) {
      setProfileFeedback({
        type: "err",
        msg: err instanceof Error ? err.message : "Gagal memproses foto profil.",
      });
    }
  }

  function switchEvidenceMode(
    nextMode: "upload" | "link",
    clearUrl: () => void
  ) {
    setEvidenceMode(nextMode);
    if (nextMode === "link") {
      setEvidenceAttachment({ data: "", name: "", mime: "" });
    } else {
      clearUrl();
    }
  }

  function renderEvidenceToggleBox(
    taskType: TaskDeliverableType,
    urlValue: string,
    onUrlChange: (val: string) => void
  ) {
    const guide = TASK_EVIDENCE_GUIDE[taskType];
    const isUpload = evidenceMode === "upload";
    return (
      <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-3.5 space-y-3">
        {/* Explanation of what evidence is needed for this task */}
        <div className="rounded-lg border border-sky-200/80 bg-white/90 px-3 py-2.5 space-y-1">
          <p className="text-[11px] font-extrabold text-brand-950 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-sky-700 shrink-0" />
            {guide.title}
          </p>
          <p className="text-[11px] text-ink leading-relaxed">
            <strong>Bukti yang disertakan:</strong> {guide.whatToAttach}
          </p>
          <p className="text-[10.5px] font-semibold text-sky-900">
            Status lampiran: {guide.requiredNote}
          </p>
        </div>

        {/* Toggle Switch: Upload File/Foto vs Tautan URL */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-brand-950">
            Metode Kirim Bukti:
          </span>
          <div className="inline-flex items-center gap-2">
            <div
              className="inline-flex items-center rounded-xl border border-line bg-white p-0.5 shadow-2xs"
              role="group"
              aria-label="Pilih metode lampiran bukti"
            >
              <button
                type="button"
                onClick={() => switchEvidenceMode("upload", () => onUrlChange(""))}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                  isUpload
                    ? "bg-brand-gradient text-white shadow-2xs"
                    : "text-muted hover:text-brand-950"
                }`}
              >
                <Upload className="w-3 h-3" />
                Upload File / Foto
              </button>
              <button
                type="button"
                onClick={() => switchEvidenceMode("link", () => onUrlChange(""))}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                  !isUpload
                    ? "bg-brand-gradient text-white shadow-2xs"
                    : "text-muted hover:text-brand-950"
                }`}
              >
                <Link2 className="w-3 h-3" />
                Tautan URL
              </button>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={!isUpload}
              aria-label="Toggle switch antara Upload File atau Tautan URL"
              onClick={() =>
                switchEvidenceMode(isUpload ? "link" : "upload", () => onUrlChange(""))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                isUpload ? "bg-emerald-600" : "bg-sky-700"
              }`}
              title={
                isUpload
                  ? "Mode aktif: Upload File / Foto (klik untuk pindah ke Tautan URL)"
                  : "Mode aktif: Tautan URL (klik untuk pindah ke Upload File / Foto)"
              }
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  isUpload ? "translate-x-0" : "translate-x-5"
                }`}
              />
            </button>
          </div>
        </div>

        {isUpload ? (
          <div className="space-y-2 rounded-lg border border-dashed border-sky-300 bg-white/80 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-muted">{guide.uploadHint}</span>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 text-[11px] font-bold text-sky-950 cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                Pilih File / Foto
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.doc,.docx"
                  onChange={handlePickEvidenceFile}
                  className="hidden"
                />
              </label>
            </div>
            {evidenceAttachment.data && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[11px]">
                <span className="truncate font-semibold text-emerald-950">
                  {evidenceAttachment.name} (
                  {evidenceAttachment.mime.startsWith("image/")
                    ? "Foto -> otomatis masuk halaman Lampiran baru PDF & Word"
                    : "Dokumen Lampiran"}
                  )
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setEvidenceAttachment({ data: "", name: "", mime: "" })
                  }
                  className="text-red-700 hover:bg-red-50 p-1 rounded shrink-0"
                  title="Hapus berkas"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            <input
              type="url"
              value={urlValue}
              onChange={(e) => onUrlChange(e.target.value)}
              placeholder="https://drive.google.com/... atau tautan portofolio"
              className="w-full rounded-xl px-3 py-2 text-xs bg-white"
            />
            <p className="text-[10.5px] text-muted">{guide.linkHint}</p>
          </div>
        )}
      </div>
    );
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-app-gradient flex items-center justify-center p-6">
        <div className="rounded-2xl border border-line bg-white px-6 py-4 text-xs font-semibold text-muted shadow-sm">
          Memeriksa sesi Portal Murid...
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="min-h-screen bg-dot-subtle flex flex-col justify-center px-4 py-12">
        <div className="max-w-md w-full mx-auto space-y-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Beranda
          </Link>

          <div className="rounded-2xl border border-line card-glass overflow-hidden shadow-lg">
            <div className="h-1.5 w-full bg-accent-strip" />
            <div className="p-7 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-brand-gradient text-white flex items-center justify-center shadow-sm">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-lg font-extrabold text-brand-950 leading-tight">
                    Portal Murid PKL
                  </h1>
                  <p className="text-xs text-muted">
                    Pantau DUDI, Modul Ajar, Jurnal &amp; Capaian PKL
                  </p>
                </div>
              </div>

              {loginError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Nomor Induk Siswa (NIS) *
                  </label>
                  <input
                    required
                    value={nis}
                    onChange={(e) => setNis(e.target.value)}
                    placeholder="Contoh: 13769"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    PIN Akses 6-Digit *
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type={showPin ? "text" : "password"}
                      inputMode="numeric"
                      maxLength={6}
                      pattern="\d{6}"
                      value={pin}
                      onChange={(e) =>
                        setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="6 digit angka"
                      className="w-full rounded-xl pl-10 pr-11 py-2.5 text-sm font-mono tracking-widest"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-muted hover:text-brand-950"
                      aria-label={showPin ? "Sembunyikan PIN" : "Tampilkan PIN"}
                    >
                      {showPin ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingLogin || pin.length !== 6}
                  className="w-full rounded-xl bg-brand-gradient text-white py-2.5 text-sm font-bold shadow-sm disabled:opacity-60"
                >
                  {submittingLogin ? "Memverifikasi..." : "Masuk Portal Murid"}
                </button>
              </form>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-700" />
                <span>Minta PIN 6-digit ke Guru Pembimbing PKL Anda</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-gradient pb-24 lg:pb-12">
      <header className="sticky top-0 z-20 bg-white border-b border-line">
        <div className="h-[3px] w-full bg-accent-strip" />
        <div className="w-full px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {me.student.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={me.student.avatarUrl}
                alt={`Foto ${me.student.name}`}
                className="w-9 h-9 rounded-xl object-cover border border-line shrink-0 bg-white"
              />
            ) : (
              <BrandLogo
                logoUrl={me.school.logoUrl}
                alt={me.school.name}
                sizeClass="w-9 h-9"
                iconClass="w-4 h-4"
              />
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-brand-700 truncate">
                Portal Murid PKL · {me.school.name}
              </p>
              <h1 className="text-base font-extrabold text-brand-950 truncate">
                {me.student.name}{" "}
                <span className="font-mono text-xs font-semibold text-muted">
                  (NIS {me.student.nis} · {me.student.className})
                </span>
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/murid/report"
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50/70 hover:bg-brand-100 px-3 py-2 text-xs font-bold text-brand-900"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cetak PDF Tugas</span>
            </Link>
            <a
              href="/api/student-portal/export-word"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-2 text-xs font-bold text-sky-900"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Unduh .doc</span>
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-ink"
            >
              <LogOut className="w-3.5 h-3.5 text-muted" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="w-full px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 space-y-5">
        <RoleGuidePanel role="STUDENT" compact defaultCollapsed />

        {/* Desktop Navigation Tabs */}
        <div className="hidden lg:flex flex-wrap gap-1.5 bg-white p-1.5 rounded-2xl border border-line w-fit">
          {[
            { id: "overview" as const, label: "1. Ringkasan & DUDI" },
            {
              id: "scores" as const,
              label: `2. Target TP & Nilai (${me.rows.length} TP)`,
            },
            {
              id: "modules" as const,
              label: `3. Modul & Job Sheet (${me.modules.length})`,
            },
            {
              id: "tasks" as const,
              label: `4. Tugas & Lembar Kerja (${me.submissions.length})`,
            },
            {
              id: "logbook" as const,
              label: `5. Jurnal Harian (${me.logbooks.length})`,
            },
            {
              id: "profile" as const,
              label: "6. Profil & TTD",
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold morph-pill ${
                tab === t.id
                  ? "bg-brand-gradient text-white"
                  : "text-muted hover:text-brand-950 hover:bg-sky-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Mobile Quick Active Section Strip */}
        <div className="lg:hidden flex items-center justify-between gap-2 rounded-2xl border border-line bg-white px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
              Menu Aktif Portal Murid
            </p>
            <p className="text-xs font-extrabold text-brand-950 truncate">
              {tab === "overview"
                ? "1. Ringkasan & Penempatan DUDI"
                : tab === "scores"
                  ? `2. Target TP & Nilai (${me.rows.length} TP)`
                  : tab === "modules"
                    ? `3. Modul & Job Sheet (${me.modules.length})`
                    : tab === "tasks"
                      ? `4. Tugas & Lembar Kerja (${me.submissions.length})`
                      : tab === "logbook"
                        ? `5. Jurnal Harian (${me.logbooks.length})`
                        : "6. Profil, PIN & TTD Elektronik"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] font-bold text-sky-900 morph-btn shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Modul / Cetak
          </button>
        </div>

        <div key={tab} className="morph-view">

        {/* TAB 1: OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-2xl border border-line bg-white p-5 space-y-3 shadow-2xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                    Status Capaian PKL
                  </p>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-3xl font-extrabold font-mono text-brand-950 tabular-nums">
                        {me.canShowScores
                          ? formatScoreDisplay(me.finalScore, me.roundingMode)
                          : "—"}
                      </p>
                      <p className="text-xs font-semibold text-muted mt-1">
                        {me.isFinalized
                          ? `Final · ${me.finalPredicate ?? "Selesai"}`
                          : me.canShowScores
                            ? `Nilai Sementara (${me.progress.overallAssessed}/${me.progress.overallTotal} TP)`
                            : "Nilai ditampilkan setelah Rapor difinalisasi Guru"}
                      </p>
                    </div>
                    <span className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-1.5 text-xs font-mono font-bold text-sky-900">
                      KKM {me.kkm}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-line text-xs space-y-1 text-muted">
                    <p>
                      Guru Pembimbing:{" "}
                      <strong className="text-ink">{me.teacher.name}</strong>
                    </p>
                    <p>
                      Konsentrasi:{" "}
                      <strong className="text-ink">
                        {me.student.concentration}
                      </strong>
                    </p>
                    <p>
                      Absensi S / I / A:{" "}
                      <strong className="font-mono text-ink">
                        {me.attendance.sickDays} / {me.attendance.permitDays} /{" "}
                        {me.attendance.absentDays}
                      </strong>{" "}
                      hari
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8 space-y-3">
                <h2 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-brand-700" />
                  Penempatan Dunia Kerja (DUDI)
                </h2>
                {me.placements.length === 0 ? (
                  <div className="rounded-2xl border border-line bg-white p-6 text-xs text-muted">
                    Belum ada penempatan DUDI yang tercatat. Hubungi Guru Pembimbing.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {me.placements.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-2xl border border-line bg-white p-5 space-y-2 shadow-2xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-brand-gradient text-white px-2.5 py-0.5 text-[10px] font-bold">
                            Rotasi {p.rotationOrder}
                          </span>
                          <span className="text-[11px] font-semibold text-emerald-700">
                            {p.status}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-brand-950">
                          {p.dudiName}
                        </h3>
                        {p.dudiAddress && (
                          <p className="text-xs text-muted">{p.dudiAddress}</p>
                        )}
                        <div className="pt-2 border-t border-line text-xs space-y-1 text-muted">
                          <p className="flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-brand-700" />
                            Instruktur:{" "}
                            <strong className="text-ink">{p.instructorName}</strong>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-brand-700" />
                            {formatDateShortId(p.startDate)} –{" "}
                            {formatDateShortId(p.endDate)}
                          </p>
                          {p.jobTitle && (
                            <p>
                              Posisi / Tugas:{" "}
                              <strong className="text-ink">{p.jobTitle}</strong>
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Panduan Urutan Pengerjaan Sesuai Panduan PKL 2026 */}
            <div className="rounded-2xl border border-line bg-white p-5 space-y-3 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 text-brand-700" />
                    Urutan Pengerjaan PKL Sesuai Panduan Resmi SMK 2026
                  </h2>
                  <p className="text-xs text-muted mt-0.5">
                    Ikuti urutan langkah berikut mulai dari persiapan &amp; orientasi hingga laporan akhir PKL.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
                {[
                  {
                    no: "1",
                    title: "Profil & TTD Elektronik",
                    desc: "Lengkapi foto, TTD, & ganti PIN pribadi bila memakai PIN seragam.",
                    done: Boolean(me.student.signatureUrl),
                    action: () => setTab("profile"),
                  },
                  {
                    no: "2",
                    title: "Asesmen Mandiri (B/S)",
                    desc: "Tahap Memahami: kerjakan pertama saat orientasi POS & K3LH DUDI.",
                    done: me.submissions.some((s) => s.taskType === "SELF_ASSESSMENT"),
                    action: () => {
                      setTab("tasks");
                      setTaskSubTab("SELF_ASSESSMENT");
                    },
                  },
                  {
                    no: "3",
                    title: "Job Sheet & Jurnal Harian",
                    desc: "Tahap Mengaplikasi: isi kegiatan harian & Job Sheet berbukti foto/link.",
                    done:
                      me.submissions.some((s) => s.taskType === "JOB_SHEET") ||
                      me.logbooks.length > 0,
                    action: () => {
                      setTab("tasks");
                      setTaskSubTab("JOB_SHEET");
                    },
                  },
                  {
                    no: "4",
                    title: "Jurnal Refleksi Berkala",
                    desc: "Tahap Merefleksi: evaluasi kendala, umpan balik, & peningkatan skil.",
                    done: me.submissions.some((s) => s.taskType === "REFLECTION"),
                    action: () => {
                      setTab("tasks");
                      setTaskSubTab("REFLECTION");
                    },
                  },
                  {
                    no: "5",
                    title: "Alur Bisnis & Cetak PDF",
                    desc: "Tahap Akhir (TP 3–4): observasi bisnis DUDI, wirausaha, & ekspor PDF/.doc.",
                    done: me.submissions.some(
                      (s) => s.taskType === "PORTFOLIO_BUSINESS"
                    ),
                    action: () => {
                      setTab("tasks");
                      setTaskSubTab("PORTFOLIO_BUSINESS");
                    },
                  },
                ].map((step) => (
                  <button
                    key={step.no}
                    type="button"
                    onClick={step.action}
                    className={`text-left rounded-xl border p-3 transition-all hover:border-brand-700/50 ${
                      step.done
                        ? "border-emerald-300 bg-emerald-50/50"
                        : "border-line bg-canvas/40 hover:bg-sky-50/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-mono text-[10px] font-bold rounded-full bg-brand-900 text-white px-2 py-0.5">
                        Langkah {step.no}
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          step.done ? "text-emerald-700" : "text-muted"
                        }`}
                      >
                        {step.done ? "Sudah ✓" : "Belum"}
                      </span>
                    </div>
                    <p className="font-bold text-brand-950">{step.title}</p>
                    <p className="text-[11px] text-muted mt-0.5 leading-snug">
                      {step.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SCORES & TP */}
        {tab === "scores" && (
          <section className="space-y-3">
            {!me.canShowScores && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                Nilai numerik dan deskripsi rapor disembunyikan sementara oleh
                pengaturan sekolah sampai Guru Pembimbing memfinalisasi rapor PKL.
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {me.rows.map((r, idx) => (
                <div
                  key={r.rowKey}
                  className="rounded-2xl border border-line bg-white p-5 space-y-2 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          r.assessorRole === "INSTRUCTOR"
                            ? "bg-sky-100 text-sky-900"
                            : "bg-emerald-100 text-emerald-900"
                        }`}
                      >
                        TP {idx + 1} ·{" "}
                        {r.assessorRole === "INSTRUCTOR"
                          ? `Instruktur ${r.dudiName ?? "DUDI"}`
                          : "Guru Pembimbing"}
                      </span>
                      <h3 className="text-sm font-bold text-brand-950 leading-snug">
                        {r.title}
                      </h3>
                      <p className="text-[11px] text-muted">
                        {r.indicatorCount} indikator · {r.tasksCount} tugas dinilai
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-2xl font-extrabold font-mono text-brand-950 tabular-nums">
                        {me.canShowScores
                          ? formatScoreDisplay(r.averageScore, me.roundingMode)
                          : "—"}
                      </p>
                      {me.canShowScores && r.predicate && (
                        <p className="text-[11px] font-bold text-emerald-800">
                          {r.predicate}
                        </p>
                      )}
                    </div>
                  </div>
                  {me.canShowScores && r.finalDescription && (
                    <p className="text-xs text-ink bg-canvas rounded-xl border border-line p-3 leading-relaxed">
                      {r.finalDescription}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 3: MODULES (READ ONLY WITHOUT KUNCI JAWABAN) */}
        {tab === "modules" && (
          <section className="space-y-4">
            {me.modules.length === 0 ? (
              <div className="rounded-2xl border border-line bg-white p-8 text-center text-xs text-muted">
                Guru Pembimbing belum menerbitkan Modul Ajar PKL untuk penempatan
                DUDI Anda.
              </div>
            ) : (
              me.modules.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-line bg-white p-6 space-y-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                    <div>
                      <p className="text-[11px] font-bold text-brand-700 uppercase">
                        {m.dudiName} · {m.duration}
                      </p>
                      <h2 className="text-base font-extrabold text-brand-950 flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-brand-700" />
                        {m.title}
                      </h2>
                    </div>
                    <span className="text-[11px] text-muted">
                      Diperbarui {formatDateId(m.updatedAt)}
                    </span>
                  </div>

                  {m.content && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                      {m.content.jobSheet && (
                        <div className="rounded-xl border border-line bg-canvas/50 p-4 space-y-2">
                          <p className="font-extrabold text-brand-950 flex items-center gap-1.5">
                            <ClipboardCheck className="w-4 h-4 text-brand-700" />
                            Job Sheet: {m.content.jobSheet.namaPekerjaan}
                          </p>
                          <p className="text-muted">
                            Ketentuan K3LH Wajib:
                          </p>
                          <ul className="list-disc list-inside space-y-1 text-ink">
                            {m.content.jobSheet.ketentuanK3lh.map((k, i) => (
                              <li key={i}>{k}</li>
                            ))}
                          </ul>
                          <p className="text-muted pt-1">Tahapan Kerja:</p>
                          <ol className="list-decimal list-inside space-y-1 text-ink">
                            {m.content.jobSheet.langkahKerja.map((s, i) => (
                              <li key={i}>
                                <strong>{s.title}:</strong> {s.instruction}
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      <div className="space-y-4">
                        <div className="rounded-xl border border-line bg-canvas/50 p-4 space-y-2">
                          <p className="font-extrabold text-brand-950">
                            Latihan Asesmen Mandiri (Benar / Salah)
                          </p>
                          <ol className="list-decimal list-inside space-y-1 text-ink">
                            {m.content.asesmenMandiri.map((q, i) => (
                              <li key={i}>{q.statement}</li>
                            ))}
                          </ol>
                        </div>

                        <div className="rounded-xl border border-line bg-canvas/50 p-4 space-y-2">
                          <p className="font-extrabold text-brand-950">
                            Panduan Pertanyaan Refleksi Murid
                          </p>
                          <ul className="list-disc list-inside space-y-1 text-ink">
                            {m.content.jurnalRefleksi.map((q, i) => (
                              <li key={i}>{q}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>
        )}

        {/* TAB 4: TUGAS & LEMBAR KERJA PANDUAN 2026 */}
        {tab === "tasks" && (
          <section className="space-y-5">
            <div className="rounded-2xl border border-line bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div>
                <h2 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-brand-700" />
                  Tugas &amp; Lembar Kerja Murid Sesuai Panduan PKL 2026
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Urutan sesuai Panduan Resmi 2026: <strong>1. Asesmen Mandiri (Memahami)</strong> →{" "}
                  <strong>2. Job Sheet (Mengaplikasi)</strong> → <strong>3. Jurnal Refleksi (Merefleksi)</strong> →{" "}
                  <strong>4. Alur Bisnis &amp; Wirausaha (TP 3–4)</strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/murid/report"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-white px-3.5 py-2 text-xs font-bold shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak PDF Tugas &amp; Jurnal
                </Link>
                <a
                  href="/api/student-portal/export-word"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3.5 py-2 text-xs font-bold"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Unduh Word (.doc)
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 bg-white/85 p-2 rounded-2xl border border-line">
              {TASK_SEQUENCE.map((st) => {
                const count = me.submissions.filter(
                  (s) => s.taskType === st.id
                ).length;
                const active = taskSubTab === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setTaskSubTab(st.id);
                      setTaskFeedback(null);
                      setEvidenceAttachment({ data: "", name: "", mime: "" });
                    }}
                    className={`text-left px-3 py-2 rounded-xl border transition-all ${
                      active
                        ? "bg-brand-900 text-white border-brand-900 shadow-2xs"
                        : "bg-white text-ink border-line/80 hover:border-brand-700/40 hover:bg-sky-50/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] font-bold mb-0.5">
                      <span className={active ? "text-emerald-300" : "text-brand-700"}>
                        {st.phase}
                      </span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 ${
                          active
                            ? "bg-white/15 text-white"
                            : count > 0
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-slate-100 text-muted"
                        }`}
                      >
                        {count > 0 ? `${count} ✓` : st.badge}
                      </span>
                    </div>
                    <p className="text-xs font-extrabold leading-snug">{st.label}</p>
                  </button>
                );
              })}
            </div>

            {taskSubTab !== "SELF_ASSESSMENT" &&
              !me.submissions.some((s) => s.taskType === "SELF_ASSESSMENT") && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                    Sesuai <strong>Panduan PKL SMK 2026</strong>, disarankan mengerjakan{" "}
                    <strong>1. Asesmen Mandiri (B/S) — Tahap Memahami</strong> terlebih dahulu saat orientasi DUDI sebelum lanjut praktik.
                  </span>
                  <button
                    type="button"
                    onClick={() => setTaskSubTab("SELF_ASSESSMENT")}
                    className="rounded-lg bg-amber-200/80 hover:bg-amber-200 px-2.5 py-1 text-[11px] font-bold text-amber-950"
                  >
                    Buka Tahap 1 →
                  </button>
                </div>
              )}

            {taskFeedback && (
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                  taskFeedback.type === "ok"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-red-50 border-red-200 text-red-900"
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{taskFeedback.msg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 rounded-2xl border border-line bg-white p-5 shadow-2xs">
                {taskSubTab === "JOB_SHEET" && (
                  <form onSubmit={handleSubmitJobSheet} className="space-y-3">
                    <h3 className="text-sm font-extrabold text-brand-950">
                      Buat Lembar Kerja / Job Sheet Peserta Didik
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold mb-1">
                          Keterkaitan TP DUDI / Konsentrasi
                        </label>
                        <select
                          value={jobForm.learningObjectiveId}
                          onChange={(e) =>
                            setJobForm({ ...jobForm, learningObjectiveId: e.target.value })
                          }
                          className="w-full rounded-xl px-3 py-2 text-xs"
                        >
                          <option value="">-- Tugas Umum Penempatan DUDI --</option>
                          {me.rows.map((r) => (
                            <option key={r.rowKey} value={r.learningObjectiveId}>
                              [{r.assessorRole === "INSTRUCTOR" ? `DUDI: ${r.dudiName ?? ""}` : "Guru"}]{" "}
                              {r.title.slice(0, 75)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Tugas Ke-
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={jobForm.taskNumber}
                          onChange={(e) =>
                            setJobForm({
                              ...jobForm,
                              taskNumber: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-full rounded-xl px-3 py-2 text-xs font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold mb-1">
                          Judul Job Sheet / Pekerjaan *
                        </label>
                        <input
                          required
                          minLength={3}
                          maxLength={200}
                          value={jobForm.title}
                          onChange={(e) =>
                            setJobForm({ ...jobForm, title: e.target.value })
                          }
                          placeholder="Contoh: Desain Kemasan Kopi & Proofing Cetak"
                          className="w-full rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Tanggal Kerja *
                        </label>
                        <input
                          type="date"
                          required
                          value={jobForm.workDate}
                          onChange={(e) =>
                            setJobForm({ ...jobForm, workDate: e.target.value })
                          }
                          className="w-full rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Ringkasan Brief / Instruksi Instruktur DUDI *
                      </label>
                      <textarea
                        required
                        minLength={5}
                        rows={2}
                        value={jobForm.briefSummary}
                        onChange={(e) =>
                          setJobForm({ ...jobForm, briefSummary: e.target.value })
                        }
                        placeholder="Jelaskan spesifikasi order, target ukuran/format, atau SOP instruktur..."
                        className="w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Alat, Bahan &amp; Software yang Dipakai
                        </label>
                        <input
                          value={jobForm.toolsUsed}
                          onChange={(e) =>
                            setJobForm({ ...jobForm, toolsUsed: e.target.value })
                          }
                          placeholder="Misal: CorelDRAW, Illustrator, Mesin Offset..."
                          className="w-full rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Penerapan K3LH (pisahkan koma/baris)
                        </label>
                        <input
                          value={jobForm.k3lhText}
                          onChange={(e) =>
                            setJobForm({ ...jobForm, k3lhText: e.target.value })
                          }
                          placeholder="Misal: Masker, Area kerja bersih, Kabel aman"
                          className="w-full rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Langkah Kerja &amp; Hasil Akhir yang Dicapai *
                      </label>
                      <textarea
                        required
                        minLength={10}
                        rows={3}
                        value={jobForm.workStepsResult}
                        onChange={(e) =>
                          setJobForm({ ...jobForm, workStepsResult: e.target.value })
                        }
                        placeholder="Uraikan tahapan pengerjaan dari persiapan, eksekusi, QC, hingga hasil final..."
                        className="w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Kendala &amp; Solusi (Opsional)
                      </label>
                      <input
                        value={jobForm.challengesAndSolution}
                        onChange={(e) =>
                          setJobForm({
                            ...jobForm,
                            challengesAndSolution: e.target.value,
                          })
                        }
                        placeholder="Jika ada revisi/kendala teknis..."
                        className="w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>

                    {renderEvidenceToggleBox("JOB_SHEET", jobForm.evidenceUrl, (val) =>
                      setJobForm({ ...jobForm, evidenceUrl: val })
                    )}

                    <button
                      type="submit"
                      disabled={savingTask}
                      className="w-full rounded-xl bg-brand-gradient text-white py-2.5 text-xs font-bold shadow-sm disabled:opacity-60"
                    >
                      {savingTask ? "Menyimpan..." : "Simpan & Kirim Job Sheet"}
                    </button>
                  </form>
                )}

                {taskSubTab === "SELF_ASSESSMENT" && (
                  <form onSubmit={handleSubmitSelfAssessment} className="space-y-3">
                    <h3 className="text-sm font-extrabold text-brand-950">
                      Asesmen Mandiri Awal / Kesiapan PKL (Benar / Salah)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold mb-1">
                          Judul Asesmen *
                        </label>
                        <input
                          required
                          minLength={3}
                          value={saTitle}
                          onChange={(e) => setSaTitle(e.target.value)}
                          className="w-full rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Tanggal *
                        </label>
                        <input
                          type="date"
                          required
                          value={saDate}
                          onChange={(e) => setSaDate(e.target.value)}
                          className="w-full rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                      {saItems.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-line bg-canvas/50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="text-xs text-ink">
                            <span className="font-bold text-brand-900">
                              {idx + 1}.
                            </span>{" "}
                            {item.category && (
                              <span className="text-[10px] font-bold uppercase text-sky-800 mr-1">
                                [{item.category}]
                              </span>
                            )}
                            {item.statement}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {(["BENAR", "SALAH"] as const).map((ans) => (
                              <button
                                key={ans}
                                type="button"
                                onClick={() =>
                                  setSaItems((prev) =>
                                    prev.map((x, j) =>
                                      j === idx ? { ...x, answer: ans } : x
                                    )
                                  )
                                }
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                  item.answer === ans
                                    ? ans === "BENAR"
                                      ? "bg-emerald-600 text-white border-emerald-600"
                                      : "bg-amber-600 text-white border-amber-600"
                                    : "bg-white text-muted border-line"
                                }`}
                              >
                                {ans === "BENAR" ? "Benar / Siap" : "Belum / Salah"}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {renderEvidenceToggleBox("SELF_ASSESSMENT", saEvidenceUrl, setSaEvidenceUrl)}

                    <button
                      type="submit"
                      disabled={savingTask || saItems.length === 0}
                      className="w-full rounded-xl bg-brand-gradient text-white py-2.5 text-xs font-bold shadow-sm disabled:opacity-60"
                    >
                      {savingTask ? "Mengirim..." : "Kirim Asesmen Mandiri"}
                    </button>
                  </form>
                )}

                {taskSubTab === "REFLECTION" && (
                  <form onSubmit={handleSubmitReflection} className="space-y-3">
                    <h3 className="text-sm font-extrabold text-brand-950">
                      Jurnal Refleksi Berkala Murid (Panduan PKL 2026)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold mb-1">
                          Judul Periode Refleksi *
                        </label>
                        <input
                          required
                          minLength={3}
                          value={reflTitle}
                          onChange={(e) => setReflTitle(e.target.value)}
                          className="w-full rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Tanggal *
                        </label>
                        <input
                          type="date"
                          required
                          value={reflDate}
                          onChange={(e) => setReflDate(e.target.value)}
                          className="w-full rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      {reflAnswers.map((qa, idx) => (
                        <div key={idx}>
                          <label className="block text-xs font-semibold text-brand-950 mb-1">
                            {idx + 1}. {qa.question} *
                          </label>
                          <textarea
                            required
                            minLength={5}
                            rows={2}
                            value={qa.answer}
                            onChange={(e) =>
                              setReflAnswers((prev) =>
                                prev.map((x, j) =>
                                  j === idx ? { ...x, answer: e.target.value } : x
                                )
                              )
                            }
                            placeholder="Tuliskan refleksi jujur sesuai pengalaman Anda di tempat PKL..."
                            className="w-full rounded-xl px-3 py-2 text-xs"
                          />
                        </div>
                      ))}
                    </div>

                    {renderEvidenceToggleBox("REFLECTION", reflEvidenceUrl, setReflEvidenceUrl)}

                    <button
                      type="submit"
                      disabled={savingTask || reflAnswers.length === 0}
                      className="w-full rounded-xl bg-brand-gradient text-white py-2.5 text-xs font-bold shadow-sm disabled:opacity-60"
                    >
                      {savingTask ? "Menyimpan..." : "Simpan Jurnal Refleksi"}
                    </button>
                  </form>
                )}

                {taskSubTab === "PORTFOLIO_BUSINESS" && (
                  <form onSubmit={handleSubmitBizPortfolio} className="space-y-3">
                    <h3 className="text-sm font-extrabold text-brand-950">
                      Observasi Alur Bisnis, SOP &amp; Peluang Wirausaha (TP 3 &amp; TP 4)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold mb-1">
                          Judul Laporan Observasi *
                        </label>
                        <input
                          required
                          minLength={3}
                          value={bizForm.title}
                          onChange={(e) =>
                            setBizForm({ ...bizForm, title: e.target.value })
                          }
                          className="w-full rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Tanggal *
                        </label>
                        <input
                          type="date"
                          required
                          value={bizForm.workDate}
                          onChange={(e) =>
                            setBizForm({ ...bizForm, workDate: e.target.value })
                          }
                          className="w-full rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        1. Alur Bisnis &amp; Proses Kerja Dunia Kerja (TP 4) *
                      </label>
                      <textarea
                        required
                        minLength={10}
                        rows={2}
                        value={bizForm.businessFlowObservation}
                        onChange={(e) =>
                          setBizForm({
                            ...bizForm,
                            businessFlowObservation: e.target.value,
                          })
                        }
                        placeholder="Jelaskan alur mulai dari pesanan pelanggan, pembagian tugas, produksi, QC, hingga serah terima..."
                        className="w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        2. Budaya Kerja, Disiplin Tim &amp; SOP (TP 3)
                      </label>
                      <textarea
                        rows={2}
                        value={bizForm.teamAndSopNotes}
                        onChange={(e) =>
                          setBizForm({
                            ...bizForm,
                            teamAndSopNotes: e.target.value,
                          })
                        }
                        placeholder="Catat etika komunikasi, budaya kerja tim, ketepatan waktu, dan kepatuhan SOP..."
                        className="w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        3. Ringkasan Portofolio / Karya Terbaik Selama PKL *
                      </label>
                      <textarea
                        required
                        minLength={5}
                        rows={2}
                        value={bizForm.portfolioSummary}
                        onChange={(e) =>
                          setBizForm({
                            ...bizForm,
                            portfolioSummary: e.target.value,
                          })
                        }
                        placeholder="Daftar produk/jasa/proyek yang telah dikerjakan selama di DUDI..."
                        className="w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        4. Gagasan Peluang Usaha / Karier Mandiri *
                      </label>
                      <input
                        required
                        minLength={5}
                        value={bizForm.entrepreneurshipIdea}
                        onChange={(e) =>
                          setBizForm({
                            ...bizForm,
                            entrepreneurshipIdea: e.target.value,
                          })
                        }
                        placeholder="Ide usaha atau jasa mandiri yang relevan..."
                        className="w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>

                    {renderEvidenceToggleBox(
                      "PORTFOLIO_BUSINESS",
                      bizForm.evidenceUrl,
                      (val) => setBizForm({ ...bizForm, evidenceUrl: val })
                    )}

                    <button
                      type="submit"
                      disabled={savingTask}
                      className="w-full rounded-xl bg-brand-gradient text-white py-2.5 text-xs font-bold shadow-sm disabled:opacity-60"
                    >
                      {savingTask
                        ? "Mengirim..."
                        : "Simpan Laporan Alur Bisnis & Wirausaha"}
                    </button>
                  </form>
                )}
              </div>

              {/* Submitted Tasks History */}
              <div className="lg:col-span-6 space-y-3">
                <h3 className="text-sm font-extrabold text-brand-950">
                  Riwayat Kiriman Tugas &amp; Lembar Kerja ({me.submissions.length})
                </h3>
                {me.submissions.length === 0 ? (
                  <div className="rounded-2xl border border-line bg-white p-8 text-center text-xs text-muted">
                    Belum ada kiriman tugas. Mulai dari <strong>1. Asesmen Mandiri (B/S)</strong> saat orientasi awal, lalu lanjut ke <strong>2. Job Sheet</strong>, <strong>3. Jurnal Refleksi</strong>, dan <strong>4. Alur Bisnis</strong>.
                  </div>
                ) : (
                  me.submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="rounded-2xl border border-line bg-white p-4 space-y-2 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-sky-900">
                              {sub.taskType === "JOB_SHEET"
                                ? `Job Sheet #${sub.taskNumber}`
                                : sub.taskType === "SELF_ASSESSMENT"
                                  ? "Asesmen Mandiri B/S"
                                  : sub.taskType === "REFLECTION"
                                    ? "Jurnal Refleksi"
                                    : "Alur Bisnis & Wirausaha"}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                                sub.status === "REVIEWED"
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                                  : "bg-slate-50 border-line text-muted"
                              }`}
                            >
                              {sub.status === "REVIEWED"
                                ? "Diperiksa Guru"
                                : "Terkirim"}
                            </span>
                            <span className="font-mono text-[10px] text-muted">
                              {formatDateShortId(sub.workDate)}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-brand-950">
                            {sub.title}
                          </h4>
                          {sub.learningObjectiveTitle && (
                            <p className="text-[11px] text-brand-700 font-medium">
                              TP: {sub.learningObjectiveTitle}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteSubmission(sub.id)}
                          className="p-1.5 rounded-lg text-muted hover:text-red-700 hover:bg-red-50 shrink-0"
                          title="Hapus tugas ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {sub.evidenceUrl && (
                        <a
                          href={sub.evidenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:underline mr-3"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Lihat Tautan Bukti Karya
                        </a>
                      )}

                      {sub.hasAttachment && (
                        <div className="space-y-1.5 pt-1">
                          {sub.attachmentPreviewData &&
                          sub.attachmentMime?.startsWith("image/") ? (
                            <div className="rounded-xl border border-line bg-canvas/40 p-2 space-y-1">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={sub.attachmentPreviewData}
                                alt={sub.attachmentName || sub.title}
                                className="max-h-44 rounded-lg object-contain border border-line bg-white"
                              />
                              <p className="text-[10px] text-muted">
                                Foto lampiran: {sub.attachmentName || "foto"} (otomatis masuk halaman Lampiran PDF/Word)
                              </p>
                            </div>
                          ) : (
                            <a
                              href={`/api/student-portal/submissions/${sub.id}/attachment`}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-900 hover:underline"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                              Unduh Lampiran: {sub.attachmentName || "Berkas Bukti"}
                            </a>
                          )}
                        </div>
                      )}

                      {sub.reviewerNote && (
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] text-emerald-950 flex items-start gap-2">
                          <MessageSquareText className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-700" />
                          <span>
                            <strong>Catatan Guru:</strong> {sub.reviewerNote}
                          </span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 5: LOGBOOK */}
        {tab === "logbook" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleAddLogbook}
              className="lg:col-span-5 rounded-2xl border border-line bg-white p-5 space-y-3.5 shadow-2xs"
            >
              <h2 className="text-sm font-extrabold text-brand-950 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-brand-700" />
                Catat Jurnal Kegiatan Harian PKL
              </h2>
              <p className="text-[11px] text-muted bg-canvas/60 border border-line rounded-xl px-3 py-2 leading-relaxed">
                <strong>Catatan Bukti Foto:</strong> Rekap Jurnal Harian otomatis masuk halaman Lampiran PDF/Word jika sudah terisi. Bila ingin menyertakan foto kegiatan/produk ke halaman Lampiran Foto, unggah pada menu <strong>4. Tugas &amp; Lembar Kerja → 2. Job Sheet (TP DUDI)</strong>.
              </p>
              {feedback && (
                <div
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold flex items-center gap-2 ${
                    feedback.type === "ok"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-red-50 border-red-200 text-red-900"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{feedback.msg}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Tanggal Kegiatan *
                </label>
                <input
                  type="date"
                  required
                  value={logForm.activityDate}
                  onChange={(e) =>
                    setLogForm({ ...logForm, activityDate: e.target.value })
                  }
                  className="w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Judul Aktivitas / Tugas *
                </label>
                <input
                  required
                  minLength={3}
                  maxLength={160}
                  value={logForm.title}
                  onChange={(e) =>
                    setLogForm({ ...logForm, title: e.target.value })
                  }
                  placeholder="Contoh: Pemotretan Katalog Produk & Editing RAW"
                  className="w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Uraian Pekerjaan yang Dilakukan *
                </label>
                <textarea
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={3}
                  value={logForm.description}
                  onChange={(e) =>
                    setLogForm({ ...logForm, description: e.target.value })
                  }
                  placeholder="Jelaskan langkah kerja, alat/aplikasi yang dipakai, dan hasil yang dicapai..."
                  className="w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Refleksi / Kendala &amp; Pembelajaran (Opsional)
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={logForm.reflection}
                  onChange={(e) =>
                    setLogForm({ ...logForm, reflection: e.target.value })
                  }
                  placeholder="Hal baru yang dipelajari atau kendala yang berhasil diselesaikan..."
                  className="w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={savingLog}
                className="w-full rounded-xl bg-brand-gradient text-white py-2.5 text-xs font-bold shadow-sm disabled:opacity-60"
              >
                {savingLog ? "Menyimpan..." : "Simpan Jurnal Harian"}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-brand-950">
                  Riwayat Jurnal Harian Anda ({me.logbooks.length})
                </h2>
                <div className="flex items-center gap-2">
                  <Link
                    href="/murid/report"
                    className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-900"
                  >
                    <Printer className="w-3 h-3" />
                    Cetak PDF
                  </Link>
                  <a
                    href="/api/student-portal/export-word"
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-900"
                  >
                    <FileDown className="w-3 h-3" />
                    Unduh .doc
                  </a>
                </div>
              </div>
              {me.logbooks.length === 0 ? (
                <div className="rounded-2xl border border-line bg-white p-8 text-center text-xs text-muted">
                  Belum ada catatan jurnal. Mulai catat kegiatan PKL harian Anda
                  melalui formulir di samping.
                </div>
              ) : (
                me.logbooks.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-line bg-white p-4 space-y-1.5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-brand-950">
                          {entry.title}
                        </h3>
                        <p className="text-[11px] text-muted">
                          {formatDateShortId(entry.activityDate)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteLogbook(entry.id)}
                        className="p-1.5 rounded-lg text-muted hover:text-red-700 hover:bg-red-50"
                        title="Hapus entri jurnal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-ink leading-relaxed">
                      {entry.description}
                    </p>
                    {entry.reflection && (
                      <p className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5">
                        <strong>Refleksi:</strong> {entry.reflection}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 6: PROFIL & TANDA TANGAN ELEKTRONIK MURID */}
        {tab === "profile" && (
          <form
            onSubmit={handleSaveStudentProfile}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <div className="lg:col-span-6 rounded-2xl border border-line bg-white p-5 space-y-4 shadow-2xs">
              <div className="flex items-center gap-2 pb-2 border-b border-line">
                <User className="w-4 h-4 text-brand-700" />
                <div>
                  <h2 className="text-sm font-extrabold text-brand-950">
                    Profil &amp; Kontak Murid Peserta PKL
                  </h2>
                  <p className="text-[11px] text-muted">
                    Lengkapi foto profil, kontak, dan ubah PIN Portal bila diperlukan.
                  </p>
                </div>
              </div>

              {profileFeedback && (
                <div
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold flex items-center gap-2 ${
                    profileFeedback.type === "ok"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-red-50 border-red-200 text-red-900"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{profileFeedback.msg}</span>
                </div>
              )}

              <div className="flex items-center gap-4">
                {profileForm.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profileForm.avatarUrl}
                    alt={me.student.name}
                    className="w-16 h-16 rounded-2xl object-cover border border-line bg-canvas shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-brand-gradient text-white flex items-center justify-center text-xl font-extrabold shrink-0">
                    {me.student.name.trim().charAt(0).toUpperCase() || "M"}
                  </div>
                )}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 text-xs font-bold text-sky-900 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Foto Profil
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handlePickStudentAvatar}
                        className="hidden"
                      />
                    </label>
                    {profileForm.avatarUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setProfileForm((prev) => ({ ...prev, avatarUrl: "" }))
                        }
                        className="text-xs font-semibold text-red-700 hover:underline"
                      >
                        Hapus Foto
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-muted">
                    Format PNG/JPG/WebP/GIF.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-canvas/50 border border-line rounded-xl p-3">
                <div>
                  <span className="text-muted block">Nama Lengkap (Master)</span>
                  <strong className="text-brand-950">{me.student.name}</strong>
                </div>
                <div>
                  <span className="text-muted block">NIS / Kelas</span>
                  <strong className="text-brand-950 font-mono">
                    {me.student.nis} · {me.student.className}
                  </strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-muted block">Konsentrasi Keahlian</span>
                  <strong className="text-brand-950">
                    {me.student.concentration}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    No. HP / WhatsApp Murid
                  </label>
                  <input
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, phone: e.target.value })
                    }
                    placeholder="08..."
                    className="w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Email Murid (Opsional)
                  </label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, email: e.target.value })
                    }
                    placeholder="murid@contoh.sch.id"
                    className="w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-line space-y-2">
                <div>
                  <p className="text-xs font-bold text-brand-950">
                    Ganti PIN 6-Digit Portal (Opsional)
                  </p>
                  <p className="text-[11px] text-muted">
                    Jika Guru/Admin memberikan PIN awal yang sama untuk semua murid, segera ganti dengan PIN pribadi 6-digit Anda di sini.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      PIN Saat Ini
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentProfilePin ? "text" : "password"}
                        inputMode="numeric"
                        maxLength={6}
                        value={profileForm.currentPin}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            currentPin: e.target.value.replace(/\D/g, "").slice(0, 6),
                          })
                        }
                        placeholder="6 digit lama"
                        className="w-full rounded-xl pl-3 pr-9 py-2 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentProfilePin((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-brand-950"
                        aria-label="Tampilkan atau sembunyikan PIN saat ini"
                      >
                        {showCurrentProfilePin ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      PIN Baru (6-Digit)
                    </label>
                    <div className="relative">
                      <input
                        type={showNewProfilePin ? "text" : "password"}
                        inputMode="numeric"
                        maxLength={6}
                        value={profileForm.newPin}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            newPin: e.target.value.replace(/\D/g, "").slice(0, 6),
                          })
                        }
                        placeholder="6 digit baru"
                        className="w-full rounded-xl pl-3 pr-9 py-2 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewProfilePin((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-brand-950"
                        aria-label="Tampilkan atau sembunyikan PIN baru"
                      >
                        {showNewProfilePin ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-2xl border border-line bg-white p-5 space-y-4 shadow-2xs">
              <SignaturePadField
                label="Tanda Tangan Elektronik Murid Peserta PKL"
                signerName={me.student.name}
                value={profileForm.signatureUrl || null}
                onChange={(nextUrl) =>
                  setProfileForm((prev) => ({
                    ...prev,
                    signatureUrl: nextUrl ?? "",
                  }))
                }
                helperText="TTD elektronik ini otomatis dicantumkan pada dokumen cetak PDF A4 dan unduhan Word (.doc) Portofolio Tugas & Lembar Kerja Murid."
              />

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-gradient text-white py-2.5 text-xs font-bold shadow-sm disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingProfile
                  ? "Menyimpan..."
                  : "Simpan Profil & TTD Elektronik"}
              </button>
            </div>
          </form>
        )}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar — Portal Murid */}
      <MobileBottomNav
        ariaLabel="Navigasi bawah Portal Murid"
        items={[
          {
            id: "overview",
            label: "Ringkas",
            icon: Building2,
            active: tab === "overview",
            onClick: () => {
              setTab("overview");
              window.scrollTo({ top: 0, behavior: "smooth" });
            },
          },
          {
            id: "scores",
            label: "Nilai",
            icon: ClipboardCheck,
            badge: me.rows.length > 0 ? me.rows.length : undefined,
            active: tab === "scores",
            onClick: () => {
              setTab("scores");
              window.scrollTo({ top: 0, behavior: "smooth" });
            },
          },
          {
            id: "tasks",
            label: "Tugas",
            icon: Briefcase,
            badge: me.submissions.length,
            badgeTone: "emerald",
            active: tab === "tasks",
            onClick: () => {
              setTab("tasks");
              window.scrollTo({ top: 0, behavior: "smooth" });
            },
          },
          {
            id: "logbook",
            label: "Jurnal",
            icon: Calendar,
            badge: me.logbooks.length,
            active: tab === "logbook",
            onClick: () => {
              setTab("logbook");
              window.scrollTo({ top: 0, behavior: "smooth" });
            },
          },
          {
            id: "more",
            label: "Lainnya",
            icon: Menu,
            active: mobileMenuOpen || tab === "modules" || tab === "profile",
            onClick: () => setMobileMenuOpen(true),
          },
        ]}
      />

      {/* Mobile Morph Sheet — Modul, Profil, Cetak PDF/Word & Keluar */}
      <MobileMorphSheet
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Menu Lainnya — Portal Murid"
        subtitle={`${me.student.name} (NIS ${me.student.nis})`}
      >
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("modules");
              setMobileMenuOpen(false);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-xs font-bold morph-btn ${
              tab === "modules"
                ? "bg-sky-50 border-sky-300 text-brand-950"
                : "bg-white border-line text-ink"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-brand-700" />
              3. Modul Ajar &amp; Panduan Job Sheet
            </span>
            <span className="rounded-full bg-sky-100 text-sky-900 px-2 py-0.5 text-[10px]">
              {me.modules.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("profile");
              setMobileMenuOpen(false);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-xs font-bold morph-btn ${
              tab === "profile"
                ? "bg-sky-50 border-sky-300 text-brand-950"
                : "bg-white border-line text-ink"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <User className="w-4 h-4 text-brand-700" />
              6. Profil, Ganti PIN &amp; TTD Elektronik
            </span>
          </button>
        </div>

        <div className="pt-2 border-t border-line space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Unduh / Cetak Portofolio Tugas
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/murid/report"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 py-2.5 text-xs font-bold text-brand-950 morph-btn"
            >
              <Printer className="w-4 h-4" />
              Cetak PDF A4
            </Link>
            <a
              href="/api/student-portal/export-word"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 py-2.5 text-xs font-bold text-sky-900 morph-btn"
            >
              <FileDown className="w-4 h-4" />
              Unduh .doc
            </a>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            handleLogout();
          }}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 py-2.5 text-xs font-bold text-red-800 morph-btn"
        >
          <LogOut className="w-4 h-4" />
          Keluar dari Portal Murid
        </button>
      </MobileMorphSheet>
    </div>
  );
}
