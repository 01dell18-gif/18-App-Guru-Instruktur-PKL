import type {
  ConsolidatedObjectiveRow,
  StudentConsolidation,
} from "./consolidation";
import {
  formatScoreDisplay,
  generateDefaultFollowUp,
  type ScoringConfig,
} from "./scoring";
import {
  fetchCompatibleGeminiModels,
  getEffectiveAiConfig,
  redactSecret,
} from "./ai-config";

/**
 * Generator deskripsi lokal berbasis data konsolidasi Panduan PKL SMK 2026
 * (tanpa memanggil AI eksternal). Menggabungkan skor, predikat, bukti indikator
 * dari autoDescription, serta rekomendasi tindak lanjut apabila < KKM.
 */
export function buildLocalConsolidatedDescription(
  row: ConsolidatedObjectiveRow,
  studentName: string,
  config: ScoringConfig
): string {
  if (row.averageScore === null || !row.evaluation) {
    return `${studentName} belum memiliki rekaman penilaian untuk TP "${row.title}" (${row.assessorRole === "INSTRUCTOR" ? `Instruktur ${row.dudiName ?? "DUDI"}` : "Guru Pembimbing"}). Lengkapi penilaian indikator 0/1 terlebih dahulu.`;
  }

  const scoreStr = formatScoreDisplay(row.averageScore, config.roundingMode);
  const assessorLabel =
    row.assessorRole === "INSTRUCTOR"
      ? `penilaian Instruktur DUDI${row.dudiName ? ` (${row.dudiName})` : ""}`
      : "penilaian Guru Pembimbing PKL";

  const baseEvidence = row.autoDescription?.trim()
    ? row.autoDescription.trim()
    : `${studentName} telah mengikuti pembelajaran pada TP "${row.title}".`;

  const predicateSummary =
    row.evaluation.isCompetent
      ? `Berdasarkan ${assessorLabel} (${row.tasks.length} penugasan), ${studentName} meraih rerata skor ${scoreStr} dengan status ${row.evaluation.predicate} (memenuhi KKM ${config.minPassingScore}).`
      : `Berdasarkan ${assessorLabel} (${row.tasks.length} penugasan), ${studentName} meraih rerata skor ${scoreStr} dengan status ${row.evaluation.predicate} (belum memenuhi KKM ${config.minPassingScore}).`;

  const followUpPart = row.evaluation.needsFollowUp
    ? ` Tindak lanjut: ${
        row.defaultFollowUp?.trim() ||
        generateDefaultFollowUp(
          row.averageScore,
          config,
          row.defaultFollowUp,
          row.assessorRole
        )
      }`
    : "";

  return `${predicateSummary} ${baseEvidence}${followUpPart}`.trim();
}

/**
 * Generator Catatan Akhir Guru Pembimbing secara lokal berbasis konsolidasi TRS,
 * absensi (S/I/A), dan status ketercapaian KKM seluruh TP.
 */
export function buildLocalTeacherFinalNote(c: StudentConsolidation): string {
  const firstName = c.student.name;
  const dudiList =
    c.placements.length > 0
      ? c.placements.map((p) => `${p.dudiName} (R${p.rotationOrder})`).join(", ")
      : "Mitra DUDI";
  const finalScoreStr =
    c.finalScore !== null
      ? formatScoreDisplay(c.finalScore, c.config.roundingMode)
      : "belum lengkap";
  const predLabel = c.finalEvaluation?.predicate ?? "Belum Lengkap";

  const totalAbsent =
    c.attendance.sickDays + c.attendance.permitDays + c.attendance.absentDays;
  const attendanceNote =
    totalAbsent === 0
      ? "Tingkat kehadiran sangat disiplin (nihil ketidakhadiran Sakit/Izin/Tanpa Keterangan)."
      : `Rekap ketidakhadiran selama PKL: Sakit ${c.attendance.sickDays} hari, Izin ${c.attendance.permitDays} hari, Tanpa Keterangan ${c.attendance.absentDays} hari.`;

  if (c.hasBelowPassingTp && c.belowPassingRows.length > 0) {
    const lowTitles = c.belowPassingRows
      .slice(0, 2)
      .map((r) => `"${r.title}"`)
      .join(" dan ");
    return `${firstName} (${c.student.concentration}) telah melaksanakan PKL pada ${dudiList} dengan nilai akhir sementara ${finalScoreStr} (${predLabel}; progres ${c.progress.overallAssessed}/${c.progress.overallTotal} TP). ${attendanceNote} Diperlukan pendampingan lanjutan serta remidial terarah pada ${lowTitles} sebelum penerbitan sertifikat PKL.`;
  }

  return `${firstName} (${c.student.concentration}) telah menyelesaikan seluruh rangkaian PKL pada ${dudiList} dengan capaian nilai akhir ${finalScoreStr} (${predLabel}; progres ${c.progress.overallAssessed}/${c.progress.overallTotal} TP). ${attendanceNote} Ananda siap mempertahankan etos kerja profesional di dunia kerja.`;
}

function parseJsonObjectSafe(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        const sliced = JSON.parse(cleaned.slice(start, end + 1));
        if (sliced && typeof sliced === "object" && !Array.isArray(sliced)) {
          return sliced as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

/**
 * Menghasilkan deskripsi konsolidasi TP (dan opsional Catatan Akhir Guru) menggunakan Gemini API
 * dengan fallback otomatis ke model yang kompatibel dengan Kode API terpasang.
 */
export async function generateDescriptionsWithGemini(params: {
  consolidation: StudentConsolidation;
  targetRowKeys?: string[];
  includeFinalNote?: boolean;
}): Promise<{
  ok: boolean;
  descriptions: Record<string, string>;
  teacherFinalNote?: string;
  modelUsed?: string;
  error?: string;
}> {
  const aiCfg = await getEffectiveAiConfig();
  if (!aiCfg.apiKey) {
    return {
      ok: false,
      descriptions: {},
      error: "Kode API Gemini belum dikonfigurasi oleh Admin pada menu API Key AI.",
    };
  }

  const c = params.consolidation;
  const targetRows = params.targetRowKeys?.length
    ? c.allRows.filter((r) => params.targetRowKeys!.includes(r.rowKey))
    : c.allRows;

  const promptRows = targetRows.map((r) => ({
    rowKey: r.rowKey,
    peranPenilai: r.assessorRole === "INSTRUCTOR" ? "Instruktur DUDI" : "Guru Pembimbing",
    dudi: r.dudiName ?? "-",
    judulTP: r.title,
    rerataSkor:
      r.averageScore !== null
        ? formatScoreDisplay(r.averageScore, c.config.roundingMode)
        : "Belum dinilai",
    predikat: r.evaluation?.predicate ?? "Belum dinilai",
    autoDeskripsiDasar: r.autoDescription,
    saranTindakLanjut: r.defaultFollowUp ?? "",
  }));

  const schemaInstruction = {
    murid: c.student.name,
    kelas: c.student.className,
    konsentrasi: c.student.concentration,
    kkm: c.config.minPassingScore,
    nilaiAkhir:
      c.finalScore !== null
        ? formatScoreDisplay(c.finalScore, c.config.roundingMode)
        : "Belum lengkap",
    predikatAkhir: c.finalEvaluation?.predicate ?? "Belum lengkap",
    absensi: {
      sakit: c.attendance.sickDays,
      izin: c.attendance.permitDays,
      alpha: c.attendance.absentDays,
    },
    daftarTP: promptRows,
  };

  const prompt = [
    "Anda adalah Guru Pembimbing PKL SMK Indonesia yang menulis deskripsi rapor PKL resmi selaras Panduan Mapel PKL SMK 2026.",
    "Tugas: Buat narasi deskripsi rapor yang ringkas (2–3 kalimat per TP, Bahasa Indonesia baku, objektif, menyebut capaian kompetensi berdasarkan data dan saran tindak lanjut bila nilai < KKM).",
    params.includeFinalNote
      ? 'Sertakan pula field "teacherFinalNote" berupa Catatan Akhir Guru Pembimbing (2–3 kalimat merangkum capaian akhir, absensi S/I/A, dan rekomendasi pembinaan).'
      : 'Kosongkan field "teacherFinalNote" jika tidak diminta.',
    'Kembalikan HANYA JSON valid dengan format persis: { "descriptions": { "<rowKey>": "<teks deskripsi>" }, "teacherFinalNote": "<teks catatan akhir opsional>" }.',
    "",
    `DATA MURID:\n${JSON.stringify(schemaInstruction)}`,
  ].join("\n");

  const listRes = await fetchCompatibleGeminiModels(aiCfg.apiKey);
  const discovered = listRes.ok ? listRes.models : [];
  const candidates: string[] = [];
  if (aiCfg.model) candidates.push(aiCfg.model);
  for (const m of discovered) {
    if (candidates.length >= 3) break;
    if (!candidates.includes(m.id)) candidates.push(m.id);
  }
  if (candidates.length === 0) candidates.push("gemini-3-flash-preview");

  let lastError = "Gagal memanggil Google Gemini.";

  for (let i = 0; i < candidates.length; i++) {
    const modelId = candidates[i];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25_000);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelId
      )}:generateContent?key=${encodeURIComponent(aiCfg.apiKey.trim())}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 2048,
            responseMimeType: "application/json",
          },
        }),
        signal: controller.signal,
        cache: "no-store",
      });
      const raw = await res.text();
      if (!res.ok) {
        lastError = redactSecret(`HTTP ${res.status}: ${raw.slice(0, 180)}`, aiCfg.apiKey);
        if (res.status === 401 || res.status === 403) break;
        if (res.status === 404 || res.status === 400) continue;
        break;
      }

      const envelope = JSON.parse(raw) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string; thought?: boolean }> };
        }>;
      };
      const text =
        envelope.candidates?.[0]?.content?.parts
          ?.filter((p) => !p.thought)
          .map((p) => p.text ?? "")
          .join("") ?? "";

      const parsedJson = parseJsonObjectSafe(text);
      if (!parsedJson) {
        lastError = "Format JSON respons Gemini tidak sesuai struktur deskripsi.";
        continue;
      }

      const rawDescs = parsedJson.descriptions;
      const cleanDescs: Record<string, string> = {};
      if (rawDescs && typeof rawDescs === "object" && !Array.isArray(rawDescs)) {
        for (const r of targetRows) {
          const candidateText = (rawDescs as Record<string, unknown>)[r.rowKey];
          if (typeof candidateText === "string" && candidateText.trim().length > 0) {
            cleanDescs[r.rowKey] = candidateText.trim();
          }
        }
      }

      const noteVal =
        typeof parsedJson.teacherFinalNote === "string"
          ? parsedJson.teacherFinalNote.trim()
          : undefined;

      return {
        ok: true,
        descriptions: cleanDescs,
        teacherFinalNote: params.includeFinalNote ? noteVal : undefined,
        modelUsed: modelId,
      };
    } catch (err) {
      lastError = redactSecret(
        err instanceof Error
          ? err.name === "AbortError"
            ? "Timeout menghubungi Gemini API (25 detik)."
            : err.message
          : "Gagal memanggil Gemini API.",
        aiCfg.apiKey
      );
      if (err instanceof Error && err.name === "AbortError" && i + 1 < candidates.length) {
        continue;
      }
      break;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    ok: false,
    descriptions: {},
    error: lastError,
  };
}
