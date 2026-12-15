"use client";

import Link from "next/link";
import { useEffect } from "react";
import { X } from "lucide-react";

export interface MobileNavActionItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  onClick?: () => void;
  active?: boolean;
  badge?: number | string;
  badgeTone?: "default" | "danger" | "emerald";
}

interface MobileBottomNavProps {
  items: MobileNavActionItem[];
  ariaLabel?: string;
}

export function MobileBottomNav({
  items,
  ariaLabel = "Navigasi bawah cepat",
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 no-print bg-white border-t border-line safe-bottom"
    >
      <div
        className="grid items-stretch max-w-2xl mx-auto px-1.5 pt-1"
        style={{
          gridTemplateColumns: `repeat(${Math.max(1, items.length)}, minmax(0, 1fr))`,
        }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = Boolean(item.active);
          const badgeVal =
            item.badge !== undefined && item.badge !== null && item.badge !== ""
              ? item.badge
              : null;

          const badgeCls =
            item.badgeTone === "danger"
              ? "bg-red-600 text-white"
              : item.badgeTone === "emerald"
                ? "bg-emerald-600 text-white"
                : isActive
                  ? "bg-brand-950 text-white"
                  : "bg-sky-100 text-sky-900";

          const content = (
            <div
              className={`relative flex flex-col items-center justify-center gap-0.5 w-full min-h-[48px] py-1.5 px-1 morph-pill ${
                isActive
                  ? "bg-sky-50 border border-sky-200 text-brand-950 rounded-2xl morph-pill-active"
                  : "border border-transparent text-muted hover:text-brand-950 rounded-xl"
              }`}
            >
              {/* Indikator garis atas morph */}
              <span
                className={`h-[2.5px] rounded-full transition-all duration-200 ${
                  isActive
                    ? "w-7 bg-brand-gradient opacity-100"
                    : "w-0 bg-transparent opacity-0"
                }`}
              />
              <div className="relative flex items-center justify-center">
                <Icon
                  className={`w-[18px] h-[18px] transition-transform duration-200 ${
                    isActive
                      ? "text-brand-800 scale-110"
                      : "text-muted group-hover:text-brand-800"
                  }`}
                />
                {badgeVal !== null && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold leading-none inline-flex items-center justify-center tabular-nums ${badgeCls}`}
                  >
                    {badgeVal}
                  </span>
                )}
              </div>
              <span
                className={`text-[10.5px] leading-tight truncate max-w-full ${
                  isActive ? "font-extrabold text-brand-950" : "font-semibold"
                }`}
              >
                {item.label}
              </span>
            </div>
          );

          if (item.href) {
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={item.onClick}
                aria-current={isActive ? "page" : undefined}
                className="group flex items-center justify-center px-0.5 py-0.5 morph-btn"
              >
                {content}
              </Link>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-pressed={isActive}
              className="group flex items-center justify-center px-0.5 py-0.5 morph-btn"
            >
              {content}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

interface MobileMorphSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function MobileMorphSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: MobileMorphSheetProps) {
  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="lg:hidden fixed inset-0 z-50 no-print flex items-end justify-center bg-slate-950/35"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-2xl bg-white border-t border-x border-line morph-sheet safe-bottom max-h-[84vh] flex flex-col overflow-hidden">
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-slate-300" />
        </div>
        <div className="px-4 pb-3 pt-1 border-b border-line flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-brand-950 truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[11px] text-muted truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-1 rounded-xl border border-line bg-canvas hover:bg-sky-50 text-ink morph-btn shrink-0"
            aria-label="Tutup panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">{children}</div>
      </div>
    </div>
  );
}
