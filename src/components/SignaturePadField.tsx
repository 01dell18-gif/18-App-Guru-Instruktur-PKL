"use client";

import { useRef, useState } from "react";
import { Check, Eraser, PenTool, Trash2, Upload } from "lucide-react";

const MAX_SIGNATURE_BYTES = 1_000_000; // 1 MB
const ALLOWED_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

export interface SignaturePadFieldProps {
  label: string;
  signerName?: string;
  value: string | null;
  onChange: (nextUrl: string | null) => void;
  helperText?: string;
}

/**
 * Komponen Tanda Tangan Digital fleksibel (bisa diganti/dihapus kapan saja):
 * - Mode 1: Gambar langsung pada canvas (mouse & sentuh) -> PNG latar transparan
 * - Mode 2: Upload gambar TTD (PNG/JPG/WebP, SVG ditolak demi keamanan)
 */
export function SignaturePadField({
  label,
  signerName,
  value,
  onChange,
  helperText,
}: SignaturePadFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const drawingRef = useRef(false);
  const hasStrokeRef = useRef(false);

  const [mode, setMode] = useState<"draw" | "upload">("draw");
  const [hasStroke, setHasStroke] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [appliedFlash, setAppliedFlash] = useState(false);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    drawingRef.current = true;
    hasStrokeRef.current = true;
    setHasStroke(true);
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  }

  function onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasStrokeRef.current = false;
    setHasStroke(false);
  }

  function applyCanvasSignature() {
    const canvas = canvasRef.current;
    if (!canvas || !hasStrokeRef.current) return;
    const pngDataUrl = canvas.toDataURL("image/png");
    onChange(pngDataUrl);
    setUploadError(null);
    setAppliedFlash(true);
    setTimeout(() => setAppliedFlash(false), 1800);
  }

  function handleFilePick(file: File | undefined) {
    setUploadError(null);
    if (!file) return;
    if (!ALLOWED_MIME.has(file.type.toLowerCase())) {
      setUploadError(
        `Format "${file.name}" tidak didukung. Gunakan PNG/JPG/WebP (SVG ditolak).`
      );
      return;
    }
    if (file.size > MAX_SIGNATURE_BYTES) {
      setUploadError(
        `Ukuran file melebihi batas 1 MB (${(file.size / 1024).toFixed(0)} KB).`
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange(reader.result);
        setAppliedFlash(true);
        setTimeout(() => setAppliedFlash(false), 1800);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="rounded-xl border border-line bg-soft-gradient p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-brand-950 flex items-center gap-1.5">
            <PenTool className="w-3.5 h-3.5 text-brand-700" />
            {label}
          </p>
          {helperText && (
            <p className="text-[11px] text-muted mt-0.5">{helperText}</p>
          )}
        </div>
        <div className="inline-flex rounded-lg border border-line bg-white p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setMode("draw")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition-all ${
              mode === "draw"
                ? "bg-brand-gradient text-white"
                : "text-muted hover:text-ink"
            }`}
          >
            <PenTool className="w-3 h-3" />
            Gambar
          </button>
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition-all ${
              mode === "upload"
                ? "bg-brand-gradient text-white"
                : "text-muted hover:text-ink"
            }`}
          >
            <Upload className="w-3 h-3" />
            Upload Gambar
          </button>
        </div>
      </div>

      {mode === "draw" ? (
        <div className="space-y-2">
          <div className="rounded-xl border-2 border-dashed border-sky-300 bg-white overflow-hidden">
            <canvas
              ref={canvasRef}
              width={480}
              height={150}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="w-full h-32 touch-none cursor-crosshair block"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10.5px] text-muted">
              Coret tanda tangan di kotak putih lalu klik{" "}
              <strong>Terapkan TTD</strong>.
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={clearCanvas}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-ink"
              >
                <Eraser className="w-3 h-3" />
                Bersihkan
              </button>
              <button
                type="button"
                disabled={!hasStroke}
                onClick={applyCanvasSignature}
                className="inline-flex items-center gap-1 rounded-lg bg-brand-gradient text-white px-3 py-1 text-[11px] font-bold disabled:opacity-50"
              >
                <Check className="w-3 h-3" />
                {appliedFlash ? "Diterapkan!" : "Terapkan TTD"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-sky-300 bg-white p-4 text-center space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              handleFilePick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <p className="text-[11px] text-muted">
            Unggah scan / foto tanda tangan berlatar putih atau PNG transparan
            (maks. 1 MB).
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3 py-1.5 text-xs font-bold"
          >
            <Upload className="w-3.5 h-3.5" />
            Pilih File Tanda Tangan
          </button>
        </div>
      )}

      {uploadError && (
        <p className="text-[11px] text-red-700 font-medium">{uploadError}</p>
      )}

      {/* Active signature preview */}
      <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
            Tanda Tangan Aktif
          </p>
          {value ? (
            <div className="mt-1 inline-flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value}
                alt={`TTD ${signerName ?? ""}`}
                className="h-12 max-w-[180px] object-contain"
              />
              {signerName && (
                <span className="text-[10.5px] font-semibold text-ink border-t border-slate-400 pt-0.5 px-2">
                  {signerName}
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs italic text-muted mt-0.5">
              Belum ada tanda tangan (kolom TTD cetak tampil kosong).
            </p>
          )}
        </div>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 px-2.5 py-1 text-[11px] font-semibold shrink-0"
          >
            <Trash2 className="w-3 h-3" />
            Hapus TTD
          </button>
        )}
      </div>
    </div>
  );
}
