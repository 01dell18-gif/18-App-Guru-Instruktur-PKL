import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";

interface StatusBadgeProps {
  predicate: string | null | undefined;
  needsFollowUp?: boolean;
  severity?: "emerald" | "teal" | "amber" | "red";
  compact?: boolean;
}

export function StatusBadge({
  predicate,
  needsFollowUp = false,
  severity,
  compact = false,
}: StatusBadgeProps) {
  if (!predicate) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 text-slate-600 font-medium ${
          compact ? "px-1.5 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
      >
        <Clock className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
        Belum Dinilai
      </span>
    );
  }

  if (needsFollowUp || severity === "red") {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-50 text-red-800 font-semibold ${
          compact ? "px-1.5 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
      >
        <AlertTriangle className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
        {predicate}
      </span>
    );
  }

  if (severity === "amber") {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 text-amber-900 font-semibold ${
          compact ? "px-1.5 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
      >
        <CheckCircle2 className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
        {predicate}
      </span>
    );
  }

  if (severity === "teal") {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-teal-300 bg-teal-50 text-teal-900 font-semibold ${
          compact ? "px-1.5 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
      >
        <CheckCircle2 className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
        {predicate}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold ${
        compact ? "px-1.5 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
    >
      <CheckCircle2 className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
      {predicate}
    </span>
  );
}

export function FollowUpAlertBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md bg-red-700 text-white font-semibold tracking-tight ${
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"
      }`}
    >
      <AlertTriangle className="w-3 h-3 shrink-0" />
      Perlu Tindak Lanjut / Pendampingan
    </span>
  );
}

export function RoleBadge({ role }: { role: "INSTRUCTOR" | "TEACHER" }) {
  if (role === "INSTRUCTOR") {
    return (
      <span className="inline-flex items-center rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-900">
        Instruktur DUDI
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
      Guru Pembimbing
    </span>
  );
}
